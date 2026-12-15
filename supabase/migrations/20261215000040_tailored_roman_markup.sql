-- Migration 40: Tailored Roman gets its own markup, and the Roman page lets the customer choose Tailored or Standard.
-- Until now every Roman price used the one 'roman' markup. Tailored Roman (SP26 colors, priced by the supplier's tier per style)
-- and Standard Roman (BLH, SLH, YLH, XL colors, priced from the X26 sheet groups) are different products at different costs, so
-- the owner can now set a markup for each:
--   1. pricing_lines 'roman-tailored': a markup-only row (no grids). It starts at today's Roman markup, so no price changes
--      when this runs. The 'roman' row stays the markup for Standard Roman (and for any Roman color without a tier).
--   2. price_single(): a Roman grid with a Tailored tier uses the 'roman-tailored' markup (a per-collection override still wins);
--      markup_source says 'tailored'.
--   3. public_catalog(): each color says roman_type 'standard' or 'tailored', so the Roman page can split the colors.
-- Our cost (what the order sheet sends the supplier) does not change: the markup is applied after cost.
-- Idempotent: safe to re-run.

-- 1. the Tailored Roman markup row, starting at the current Roman markup
insert into public.pricing_lines (id, name, product_line_id, markup, roll_rule, notes)
select 'roman-tailored', 'Roman (Tailored)', 'roman', r.markup, null,
       'Markup only: Tailored Roman colors (SP26 codes, priced by supplier tier). Their grids stay on the roman line.'
  from public.pricing_lines r where r.id = 'roman'
on conflict (id) do nothing;

-- 2. price_single: Tailored Roman uses its own markup
create or replace function public.price_single(p_line text, p_fabric text, p_opts jsonb, p_w numeric, p_h numeric) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  pl public.pricing_lines; pr public.product_lines;
  v_control text; sys text; v_variant text; v_lining text;
  g public.price_grids; sp public.price_grids; lk jsonb; used_special boolean := false;
  ext jsonb; a record; adders jsonb := '[]'::jsonb; add_total numeric := 0; sub_total numeric := 0; missing text[] := '{}';
  amt numeric; sqft numeric; mk numeric; mk_src text; cost numeric; subtotal numeric; exact numeric;
  sheet_rolls numeric[]; our_rolls numeric[]; eff numeric; roll_info jsonb; gfab public.grid_fabrics; v_tier text;
begin
  select * into pl from public.pricing_lines where id = p_line;
  if not found then return jsonb_build_object('status', 'unknown_line'); end if;
  select * into pr from public.product_lines where id = pl.product_line_id;
  if found and pr.price_on_request and pl.id = pl.product_line_id then return jsonb_build_object('status', 'price_on_request'); end if;
  if p_w is null or p_h is null or p_w <= 0 or p_h <= 0 then return jsonb_build_object('status', 'custom_size', 'reason', 'no_size'); end if;

  v_control := p_opts ->> 'control';
  select ov.grid_system into sys
    from public.option_values ov join public.option_groups og on og.id = ov.group_id
   where og.line_id = pl.product_line_id and og.key = 'control' and ov.code = v_control;
  if sys is null and v_control in ('cord','cordless','motor','manual') then sys := v_control; end if;
  if sys is null then return jsonb_build_object('status', 'no_control_mapping', 'control', v_control); end if;
  v_variant := coalesce(nullif(p_opts ->> 'type', ''), 'all');
  v_lining := nullif(p_opts ->> 'lining', '');
  v_tier := nullif(p_opts ->> 'price_tier', '');                 -- a supplier price tier (Tailored Roman), set by price_for_swatch

  -- the standard grid for this collection, system, variant and lining
  select gg.* into g
    from public.price_grids gg
   where gg.line_id = p_line and gg.active and not gg.special and sys = any (gg.systems)
     and (gg.variant = 'all' or gg.variant = v_variant)
     and (gg.lining is null or gg.lining = v_lining)
     and (gg.scope = 'line' or exists (select 1 from public.grid_fabrics gf where gf.grid_id = gg.id and gf.fabric_id = p_fabric))
     and (gg.price_tier is null or gg.price_tier = v_tier)
   order by (gg.price_tier is not null) desc, (gg.scope = 'fabric') desc limit 1;
  if g.id is null then return jsonb_build_object('status', 'no_grid', 'system', sys, 'variant', v_variant, 'price_tier', v_tier, 'lining', v_lining); end if;

  lk := public.grid_lookup(g, p_w, p_h);
  if not (lk ->> 'ok')::boolean then
    -- past the standard grid: a special-size grid may cover it (Zebra x1.1)
    select gg.* into sp
      from public.price_grids gg
     where gg.line_id = p_line and gg.active and gg.special and sys = any (gg.systems)
       and (gg.variant = 'all' or gg.variant = v_variant) and (gg.lining is null or gg.lining = v_lining)
       and (gg.scope = 'line' or exists (select 1 from public.grid_fabrics gf where gf.grid_id = gg.id and gf.fabric_id = p_fabric))
       and (gg.price_tier is null or gg.price_tier = v_tier)
     limit 1;
    if sp.id is not null then
      lk := public.grid_lookup(sp, p_w, p_h);
      if (lk ->> 'ok')::boolean then g := sp; used_special := true; end if;
    end if;
  end if;
  if not (lk ->> 'ok')::boolean then
    return jsonb_build_object('status', 'custom_size', 'reason', lk ->> 'reason', 'grid_id', g.id, 'grid_label', g.label);
  end if;

  -- the supplier's own limit for this collection (Shangri-La "Max Length")
  select * into gfab from public.grid_fabrics where grid_id = g.id and fabric_id = p_fabric;
  if gfab.max_drop is not null and (lk ->> 'height_used')::numeric > gfab.max_drop and p_h > gfab.max_drop then
    return jsonb_build_object('status', 'custom_size', 'reason', 'max_length', 'max_drop', gfab.max_drop, 'grid_id', g.id, 'grid_label', g.label);
  end if;

  -- roll width: the smaller of what the sheet says and what our catalog says
  select public.roll_numbers(f.width) into our_rolls from public.fabrics f where f.id = p_fabric;
  sheet_rolls := coalesce(nullif(gfab.sheet_rolls, '{}'), g.roll_widths);
  select min(x) into eff from unnest(coalesce(sheet_rolls, '{}') || coalesce(our_rolls, '{}')) x;
  roll_info := jsonb_build_object('sheet', to_jsonb(sheet_rolls), 'ours', to_jsonb(coalesce(our_rolls, '{}')), 'effective', eff);
  if eff is not null and pl.roll_rule is not null then
    if (pl.roll_rule = 'width' and p_w > eff) or (pl.roll_rule = 'either' and p_w > eff and p_h > eff) then
      return jsonb_build_object('status', 'custom_size', 'reason', 'roll_width', 'roll', roll_info, 'grid_id', g.id, 'grid_label', g.label);
    end if;
  end if;

  cost := (lk ->> 'cost')::numeric * g.multiplier;
  ext := coalesce(p_opts, '{}'::jsonb) || jsonb_build_object('grid_system', sys);
  sqft := ((lk ->> 'width_used')::numeric * (lk ->> 'height_used')::numeric) / 144.0;
  for a in select * from public.price_adders pa where pa.line_id = p_line and pa.active order by pa.adder_key loop
    -- every condition must match; an option that was not supplied never matches (NULL counts as no)
    if not exists (select 1 from jsonb_each(a.applies_when) c
                    where not coalesce((ext ->> c.key) in (select jsonb_array_elements_text(c.value)), false)) then
      if a.amount is null then
        missing := missing || a.label;
        adders := adders || jsonb_build_array(jsonb_build_object('label', a.label, 'kind', a.kind, 'amount', null, 'status', a.status, 'missing', true));
      else
        amt := a.amount * case when a.unit = 'per_sqft' then sqft else 1 end;
        if a.kind = 'add' then add_total := add_total + amt; else sub_total := sub_total + amt; end if;
        adders := adders || jsonb_build_array(jsonb_build_object('label', a.label, 'kind', a.kind, 'amount', round(amt, 2), 'unit', a.unit, 'status', a.status));
      end if;
    end if;
  end loop;
  subtotal := greatest(cost + add_total - sub_total, 0);

  select cm.markup, 'collection' into mk, mk_src from public.collection_markups cm where cm.fabric_id = p_fabric;
  -- Tailored Roman (a supplier tier that is not a Standard Roman group) has its own markup, the 'roman-tailored' row
  if mk is null and p_line = 'roman' and g.price_tier is not null and g.price_tier not like 'standard:%' then
    select t.markup, 'tailored' into mk, mk_src from public.pricing_lines t where t.id = 'roman-tailored';
  end if;
  if mk is null then mk := pl.markup; mk_src := 'line'; end if;
  exact := subtotal * (1 + mk);

  return jsonb_build_object(
    'status', case when cardinality(missing) > 0 then 'incomplete' else 'ok' end,
    'missing', to_jsonb(missing),
    'price', round(exact), 'price_exact', round(exact, 4),
    'grid_cost', (lk ->> 'cost')::numeric, 'multiplier', g.multiplier, 'cost', round(cost, 4),
    'adders', adders, 'adders_add', round(add_total, 4), 'adders_subtract', round(sub_total, 4),
    'subtotal', round(subtotal, 4), 'markup', mk, 'markup_source', mk_src,
    'system', sys, 'variant', v_variant, 'price_tier', g.price_tier, 'lining', v_lining, 'used_special_grid', used_special,
    'size_used', jsonb_build_object('width', lk -> 'width_used', 'height', lk -> 'height_used', 'asked_width', p_w, 'asked_height', p_h),
    'roll', roll_info,
    'grid', jsonb_build_object('id', g.id, 'label', g.label, 'source_file', g.source_file, 'source_sheet', g.source_sheet,
       'rows_are', g.rows_are, 'row_index', lk -> 'row_index', 'col_index', lk -> 'col_index',
       'row_value', lk -> 'row_value', 'col_value', lk -> 'col_value', 'origin_row', g.origin_row, 'origin_col', g.origin_col));
end $$;
revoke all on function public.price_single(text, text, jsonb, numeric, numeric) from public, anon, authenticated;


-- 3. public_catalog: Standard or Tailored, per color (only the Roman page reads it)
create or replace function public.public_catalog(p_scope text[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(t.g order by t.pl, t.so, t.pk), '[]'::jsonb)
    from (
      select f.product_line as pl, f.sort_order as so, f.public_key as pk,
        jsonb_build_object(
          'id', f.public_key, 'product_line', f.product_line, 'shown_in', f.shown_in, 'family', f.family,
          'width', f.width, 'composition', f.composition, 'weight', f.weight, 'thickness', f.thickness,
          'openness', f.openness, 'opacity', f.opacity, 'use_area', f.use_area, 'extra_specs', f.extra_specs,
          'sort_order', f.sort_order, 'line_band_solid_in', pl.band_solid_in, 'line_band_sheer_in', pl.band_sheer_in,
          'swatches', coalesce((
            select jsonb_agg(jsonb_build_object(
                     'id', s.id, 'fabric_id', f.public_key, 'product_line', f.product_line, 'shown_in', f.shown_in, 'family', x.family,
                     'display_name', s.display_name, 'book_name', s.book_name,
                     'shown_name', case when public.color_name_mode() = 'book' then coalesce(s.book_name, s.display_name) else s.display_name end,
                     'supplier_code', s.supplier_code, 'color_family', s.color_family,
                     'image_path', s.image_path, 'thumb_path', s.thumb_path, 'image_kind', s.image_kind, 'preview_color', s.preview_color,
                     'texture_mode', s.texture_mode, 'texture_type', s.texture_type, 'texture_source', s.texture_source, 'weave', s.weave, 'weave_strength', s.weave_strength, 'zebra_solid_in', s.zebra_solid_in, 'zebra_sheer_in', s.zebra_sheer_in,
                     'width', s.width, 'composition', s.composition, 'roman_styles', s.roman_styles, 'styles', s.styles,
                     'roman_type', case when not ('roman' = any (f.shown_in)) then null when exists (select 1 from public.roman_price_tiers t where t.supplier_code = s.supplier_code and t.style_group = 'standard') then 'standard' else 'tailored' end,
                     'sort_order', x.sort_order) order by x.sort_order, s.id)
              from (select sw.id, sw.family, sw.sort_order from public.swatches sw where sw.fabric_id = f.id
                    union all
                    select l.swatch_id, l.family, l.sort_order from public.swatch_links l where l.fabric_id = f.id and l.active) x
              join public.swatches s on s.id = x.id and s.active
          ), '[]'::jsonb)
        ) as g
        from public.fabrics f left join public.product_lines pl on pl.id = f.product_line
       where f.active and f.shown_in && p_scope
    ) t;
$$;
revoke all on function public.public_catalog(text[]) from public;
grant execute on function public.public_catalog(text[]) to anon, authenticated;

