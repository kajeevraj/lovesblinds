-- Migration 32: Tailored Roman pricing.
-- The Tailored Roman colors (SP codes, most of the Roman colors the site sells) were priced from the plain Roman sheet
-- (roman.xlsx), which the supplier no longer charges for these fabrics: Romans were about 40% under the supplier's cost x markup.
-- The supplier prices Tailored Romans by color tier, and the tier and the price depend on the style:
--   Relax/Flat (portal product 34), Plain fold/Ribble (41) and Hobble (42).
-- Read from the supplier's order portal on 2026-12-08: the price is width x a rate plus a fabric charge on width x height, the
-- height billed in 8-inch steps and at least about 1 square metre; widths 24-96 in, heights up to 118 in, whole inches rounded up.
-- The grids below reproduce the portal to the cent at every whole-inch width and every height step.
--   1. price_grids.price_tier: a grid that belongs to one supplier price tier (null for every other grid)
--   2. roman_price_tiers: the tier of each Tailored Roman color, per style (internal; customers never read it)
--   3. price_single(): prefers the grid of the requested tier
--   4. price_for_swatch(): for Roman, finds the color's tier from the style the customer picked; a Tailored Roman color with no
--      tier in that style is "price on request"
--   5. data
-- Chain is the chain grid; motorized uses the chain grid plus the $70 motor adder (the supplier's motor list price is not ours);
-- zero gravity uses the zero-gravity grid. The plain Roman grids stay for the plain Roman colors (BLH, SLH, XL codes).
-- Idempotent: safe to re-run.

alter table public.price_grids add column if not exists price_tier text;

create table if not exists public.roman_price_tiers (
  supplier_code text not null,
  style_group   text not null check (style_group in ('relax-flat','plain-ribble','hobble')),
  tier          text not null,
  updated_at    timestamptz not null default now(),
  primary key (supplier_code, style_group)
);
alter table public.roman_price_tiers enable row level security;
revoke all on public.roman_price_tiers from anon, authenticated;
grant select on public.roman_price_tiers to authenticated;
grant select, insert, update, delete on public.roman_price_tiers to service_role;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'roman_price_tiers' and policyname = 'roman_price_tiers_admin_read') then
    create policy roman_price_tiers_admin_read on public.roman_price_tiers for select to authenticated using (public.is_admin());
  end if;
end $$;

-- motorized Romans: the chain grid plus the motor adder (was the zero-gravity grid)
update public.option_values ov set grid_system = 'motor'
  from public.option_groups og
 where og.id = ov.group_id and og.line_id = 'roman' and og.key = 'control' and ov.code = 'motorized' and ov.grid_system <> 'motor';

-- plain Roman colors keep today's motor price (the zero-gravity grid plus the $70 motor adder): their old 'motor' grids carry
-- the supplier's $100 motor and would count the motor twice now that motorized uses the 'motor' system
update public.price_grids set systems = array['cordless','motor']
 where line_id = 'roman' and price_tier is null and systems = array['cordless'];
update public.price_grids set active = false
 where line_id = 'roman' and price_tier is null and systems = array['motor'];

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


create or replace function public.price_for_swatch(p_line text, p_swatch text, p_opts jsonb, p_w numeric, p_h numeric) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  catline text := case p_line when 'roman' then 'drapery' else p_line end;
  opts jsonb := coalesce(p_opts, '{}'::jsonb) - 'back_fabric_id';
  front jsonb; back jsonb; day jsonb; r jsonb; extra numeric; base numeric; v_style text; v_tier text;
begin
  front := public.swatch_placement(p_swatch, catline);
  if front is null then return jsonb_build_object('status', 'no_color'); end if;
  if p_line = 'cellular' and front ->> 'family' is not null then opts := opts || jsonb_build_object('lining', front ->> 'family'); end if;
  if p_line = 'roller' and coalesce(opts ->> 'mode', '') = 'double-stack' and nullif(opts ->> 'back_swatch_id', '') is not null then
    back := public.swatch_placement(opts ->> 'back_swatch_id', 'roller');
    if back is null then return jsonb_build_object('status', 'no_color'); end if;
    opts := opts || jsonb_build_object('back_fabric_id', back ->> 'fabric_id');
  end if;
  if p_line = 'cellular' and nullif(opts ->> 'day_swatch_id', '') is not null then
    day := public.swatch_placement(opts ->> 'day_swatch_id', 'cellular');
  end if;
  -- Tailored Roman: the supplier prices each color by its tier, and the tier depends on the style
  if p_line = 'roman' then
    v_style := case coalesce(opts ->> 'style', '') when 'plain-fold' then 'plain-ribble' when 'ribble' then 'plain-ribble' when 'hobble' then 'hobble' else 'relax-flat' end;
    select t.tier into v_tier from public.roman_price_tiers t join public.swatches s on s.supplier_code = t.supplier_code
     where s.id = p_swatch and t.style_group = v_style;
    if v_tier is not null then
      opts := opts || jsonb_build_object('price_tier', v_tier);
    elsif exists (select 1 from public.roman_price_tiers t join public.swatches s on s.supplier_code = t.supplier_code where s.id = p_swatch) then
      return jsonb_build_object('status', 'price_on_request', 'reason', 'no_tier_for_style', 'style', v_style);   -- a Tailored Roman color the supplier does not price in this style
    end if;
  end if;
  r := public.price_breakdown(p_line, front ->> 'fabric_id', opts, p_w, p_h);
  if r ->> 'status' <> 'ok' then return r; end if;
  extra := coalesce((front ->> 'extra')::numeric, 0) + coalesce((back ->> 'extra')::numeric, 0) + coalesce((day ->> 'extra')::numeric, 0);
  base := (r ->> 'price')::numeric;
  return r || jsonb_build_object('price_before_extra', base, 'extra_cost', extra, 'price', round(base + extra),
    'price_group', jsonb_build_object('id', front ->> 'fabric_id', 'name', front ->> 'group_name'),
    'back_price_group', case when back is null then null else jsonb_build_object('id', back ->> 'fabric_id', 'name', back ->> 'group_name') end);
end $$;
revoke all on function public.price_for_swatch(text, text, jsonb, numeric, numeric) from public, anon, authenticated;


-- ---------------------------------------------------------------------------------------------------------------------
-- 5. data, read from the supplier portal on 2026-12-08: which tier each Tailored Roman color is in, per style, and each tier's
--    price model (price = b x W + max(M, a + c x W x billed height)). The grids are built from the models: widths
--    24-96 in by the inch, heights in 8-inch steps from 32 to 118 (billed as 120 at the top).
-- ---------------------------------------------------------------------------------------------------------------------
delete from public.roman_price_tiers;
insert into public.roman_price_tiers (supplier_code, style_group, tier)
select unnest(string_to_array(t.codes, ' ')), t.style, t.tier from (values
('relax-flat','relax-flat:106.36/484.21','SP26023042 SP26045002 SP26049004 SP26049005 SP26049006 SP26049008 SP26057001 SP26057002 SP26057003'),
('relax-flat','relax-flat:110.79/507.82','SP26019000 SP26019001 SP26019002 SP26019010 SP26019015 SP26019016 SP26019018 SP26019037 SP26020013 SP26020042 SP26020099 SP26032002 SP26056014'),
('relax-flat','relax-flat:113/519.63','SP26018041 SP26018099 SP26050001 SP26050002 SP26050004 SP26050005 SP26050008 SP26050009 SP26050010 SP26050011 SP26050012'),
('relax-flat','relax-flat:115.22/531.43','SP26041001 SP26041004 SP26041007 SP26046001 SP26046002 SP26046007 SP26047001 SP26047002 SP26047005 SP26047007 SP26047013 SP26053001 SP26053006'),
('relax-flat','relax-flat:117.43/543.24','SP26003001 SP26003003 SP26003004 SP26003005 SP26003009 SP26014001 SP26014002 SP26014004 SP26014005 SP26014012 SP26015001 SP26015002 SP26015008 SP26015012 SP26015016'),
('relax-flat','relax-flat:119.64/555.04','SP26026001 SP26026002 SP26026004 SP26026020 SP26027002 SP26027004 SP26027008 SP26029001 SP26029002 SP26029003 SP26029006 SP26029008 SP26030001 SP26030002 SP26030009 SP26031001 SP26031002 SP26031004 SP26040001 SP26040002 SP26040004 SP26048001 SP26048002 SP26048008 SP26048009 SP26055002 SP26056001 SP26056003 SP26056004 SP26056005 SP26056007 SP26056008 SP26056011 SP26060001 SP26060002 SP26060003 SP26062001 SP26062004 SP26062005 SP26062006'),
('relax-flat','relax-flat:124.07/578.65','SP26006001 SP26006002 SP26006004 SP26006010 SP26006011'),
('relax-flat','relax-flat:128.5/602.26','SP26001001 SP26001004 SP26002001 SP26002004 SP26002014 SP26002018 SP26004001 SP26004002 SP26005001 SP26005002 SP26025001 SP26025002 SP26025005'),
('relax-flat','relax-flat:135.14/637.67','SP26010001 SP26010002 SP26036003'),
('relax-flat','relax-flat:139.56/661.28','SP26024001'),
('plain-ribble','plain-ribble:101.94/460.61','SP26018041 SP26018099 SP26019000 SP26019001 SP26019002 SP26019010 SP26019015 SP26019016 SP26019018 SP26019037 SP26020013 SP26020042 SP26020099 SP26032002 SP26050001 SP26050002 SP26050004 SP26050005 SP26050008 SP26050009'),
('plain-ribble','plain-ribble:104.15/472.41','SP26041001 SP26041004 SP26041007 SP26046001 SP26046002 SP26046007 SP26047001 SP26047002 SP26047005 SP26047007 SP26047013 SP26053001 SP26053006'),
('plain-ribble','plain-ribble:110.79/507.82','SP26003001 SP26003003 SP26003004 SP26003005 SP26003009 SP26014001 SP26014002 SP26014004 SP26014005 SP26014012 SP26015001 SP26015002 SP26015008 SP26015012 SP26015016 SP26026001 SP26026002 SP26026004 SP26026020 SP26027002 SP26027004 SP26027008 SP26029001 SP26029002 SP26029003 SP26029006 SP26029008 SP26030001 SP26030002 SP26030009 SP26031001 SP26031002 SP26031004 SP26040001 SP26040002 SP26040004 SP26048001 SP26048002 SP26048008 SP26048009 SP26055002 SP26056001 SP26056003 SP26056004 SP26056005 SP26056007 SP26056008 SP26056011 SP26056014 SP26062001 SP26062004 SP26062005 SP26062006'),
('plain-ribble','plain-ribble:113/519.63','SP26006001 SP26006002 SP26006004 SP26006010 SP26006011'),
('plain-ribble','plain-ribble:119.64/555.04','SP26001001 SP26001004 SP26002001 SP26002004 SP26002014 SP26002018 SP26004001 SP26004002 SP26005001 SP26005002 SP26025001 SP26025002 SP26025005'),
('plain-ribble','plain-ribble:124.07/578.65','SP26010001 SP26010002 SP26036003'),
('plain-ribble','plain-ribble:128.5/602.26','SP26024001'),
('hobble','hobble:113/519.63','SP26019000 SP26019001 SP26019002 SP26019010 SP26019015 SP26019016 SP26019018 SP26019037 SP26020013 SP26020042 SP26020099 SP26032002'),
('hobble','hobble:115.22/531.43','SP26018041 SP26018099 SP26050001 SP26050002 SP26050004 SP26050005 SP26050008 SP26050009 SP26050010 SP26050011 SP26050012'),
('hobble','hobble:119.64/555.04','SP26041001 SP26041004 SP26041007 SP26046001 SP26046002 SP26046007 SP26047001 SP26047002 SP26047005 SP26047007 SP26047013 SP26053001 SP26053006'),
('hobble','hobble:130.71/614.06','SP26003001 SP26003003 SP26003004 SP26003005 SP26003009 SP26014001 SP26014002 SP26014004 SP26014005 SP26014012 SP26015001 SP26015002 SP26015008 SP26015012 SP26015016 SP26026001 SP26026002 SP26026004 SP26026020 SP26027002 SP26027004 SP26027008 SP26029001 SP26029002 SP26029003 SP26029006 SP26029008 SP26030001 SP26030002 SP26030009 SP26031001 SP26031002 SP26031004 SP26040001 SP26040002 SP26040004 SP26048001 SP26048002 SP26048008 SP26048009 SP26055002 SP26056001 SP26056003 SP26056004 SP26056005 SP26056007 SP26056008 SP26056011 SP26056014 SP26060001 SP26060002 SP26060003 SP26062001 SP26062004 SP26062005 SP26062006'),
('hobble','hobble:135.14/637.67','SP26006001 SP26006002 SP26006004 SP26006010 SP26006011'),
('hobble','hobble:148.42/708.49','SP26001001 SP26001004 SP26002001 SP26002004 SP26002014 SP26002018 SP26004001 SP26004002 SP26005001 SP26005002 SP26025001 SP26025002 SP26025005'),
('hobble','hobble:157.27/755.71','SP26010001 SP26010002 SP26036003'),
('hobble','hobble:166.12/802.93','SP26024001')
) t(style, tier, codes);

with m(style, tier, sys, b, a, c, mn) as (values
('relax-flat','106.36/484.21','cord',0.7025,3.61,0.04483073,73.09),
('relax-flat','106.36/484.21','cordless',0.702708,3.6,0.04739149,77.055),
('relax-flat','110.79/507.82','cord',0.702708,3.6,0.04739149,77.055),
('relax-flat','110.79/507.82','cordless',0.702917,3.59,0.04995226,81.02),
('relax-flat','113/519.63','cord',0.702917,3.59,0.04867188,79.04),
('relax-flat','113/519.63','cordless',0.7025,3.6,0.05123698,83.02),
('relax-flat','115.22/531.43','cord',0.702917,3.59,0.04995226,81.02),
('relax-flat','115.22/531.43','cordless',0.702917,3.6,0.05251302,84.99),
('relax-flat','117.43/543.24','cord',0.7025,3.6,0.05123698,83.02),
('relax-flat','117.43/543.24','cordless',0.703125,3.59,0.05507378,88.955),
('relax-flat','119.64/555.04','cord',0.702917,3.6,0.05251302,84.99),
('relax-flat','119.64/555.04','cordless',0.703125,3.59,0.05635417,90.945),
('relax-flat','124.07/578.65','cord',0.703125,3.59,0.05507378,88.955),
('relax-flat','124.07/578.65','cordless',0.702708,3.6,0.05763889,92.935),
('relax-flat','128.5/602.26','cord',0.702708,3.6,0.05763889,92.935),
('relax-flat','128.5/602.26','cordless',0.702917,3.59,0.06148003,98.89),
('relax-flat','135.14/637.67','cord',0.702917,3.59,0.06148003,98.89),
('relax-flat','135.14/637.67','cordless',0.702917,3.6,0.0640408,102.86),
('relax-flat','139.56/661.28','cord',0.702917,3.6,0.0640408,102.86),
('relax-flat','139.56/661.28','cordless',0.702917,3.6,0.06660156,106.83),
('plain-ribble','101.94/460.61','cord',0.703125,3.59,0.04226563,69.105),
('plain-ribble','101.94/460.61','cordless',0.7025,3.61,0.04483073,73.09),
('plain-ribble','104.15/472.41','cord',0.703125,3.59,0.04354601,71.095),
('plain-ribble','104.15/472.41','cordless',0.702708,3.6,0.04611111,75.075),
('plain-ribble','110.79/507.82','cord',0.702708,3.6,0.04739149,77.055),
('plain-ribble','110.79/507.82','cordless',0.702917,3.59,0.04995226,81.02),
('plain-ribble','113/519.63','cord',0.702917,3.59,0.04867188,79.04),
('plain-ribble','113/519.63','cordless',0.7025,3.6,0.05123698,83.02),
('plain-ribble','119.64/555.04','cord',0.702917,3.6,0.05251302,84.99),
('plain-ribble','119.64/555.04','cordless',0.703125,3.59,0.05507378,88.955),
('plain-ribble','124.07/578.65','cord',0.703125,3.59,0.05507378,88.955),
('plain-ribble','124.07/578.65','cordless',0.702708,3.6,0.05763889,92.935),
('plain-ribble','128.5/602.26','cord',0.702708,3.6,0.05763889,92.935),
('plain-ribble','128.5/602.26','cordless',0.702708,3.6,0.06019965,96.905),
('hobble','113/519.63','cord',0.702917,3.59,0.04867188,79.04),
('hobble','113/519.63','cordless',0.7025,3.6,0.05123698,83.02),
('hobble','115.22/531.43','cord',0.702917,3.59,0.04995226,81.02),
('hobble','115.22/531.43','cordless',0.702917,3.6,0.05251302,84.99),
('hobble','119.64/555.04','cord',0.702917,3.6,0.05251302,84.99),
('hobble','119.64/555.04','cordless',0.703125,3.59,0.05507378,88.955),
('hobble','130.71/614.06','cord',0.702708,3.6,0.05891927,94.925),
('hobble','130.71/614.06','cordless',0.702917,3.59,0.06148003,98.89),
('hobble','135.14/637.67','cord',0.702917,3.59,0.06148003,98.89),
('hobble','135.14/637.67','cordless',0.702917,3.6,0.0640408,102.86),
('hobble','148.42/708.49','cord',0.7025,3.61,0.06916667,110.81),
('hobble','148.42/708.49','cordless',0.702708,3.6,0.07172743,114.775),
('hobble','157.27/755.71','cord',0.702917,3.59,0.07428819,118.74),
('hobble','157.27/755.71','cordless',0.702917,3.6,0.07684896,122.71),
('hobble','166.12/802.93','cord',0.703125,3.59,0.07940972,126.675),
('hobble','166.12/802.93','cordless',0.7025,3.61,0.08197483,130.66)
), ax as (
  select array(select generate_series(24, 96))::numeric[] w,
         (array(select generate_series(32, 112, 8)) || 118)::numeric[] h
), g as (
  select 'roman|tailored|' || m.style || '|' || m.tier || '|' || m.sys as grid_key,
         case m.sys when 'cord' then array['cord','motor'] else array['cordless'] end as systems,
         'Tailored Roman ' || case m.style when 'relax-flat' then 'Relax/Flat' when 'plain-ribble' then 'Plain fold/Ribble' else 'Hobble' end
           || ' · tier ' || m.tier || case m.sys when 'cord' then ' · chain (and motor base)' else ' · zero gravity' end as label,
         'product ' || case m.style when 'relax-flat' then 34 when 'plain-ribble' then 41 else 42 end as sheet,
         m.style || ':' || m.tier as price_tier,
         (select array_agg(round(m.b * wi + greatest(m.mn, m.a + m.c * wi * (case when hi <= 32 then 32 else ceil(hi / 8.0) * 8 end)), 2) order by wi, hi)
            from unnest(ax.w) wi, unnest(ax.h) hi) as cost,
         ax.w, ax.h
    from m, ax
)
insert into public.price_grids (grid_key, line_id, systems, scope, label, rows_are, row_axis, col_axis, cost, source_file, source_sheet, price_tier)
select grid_key, 'roman', systems, 'line', label, 'width', w, h, cost, 'supplier portal', sheet, price_tier from g
on conflict (grid_key) do update set systems = excluded.systems, label = excluded.label, row_axis = excluded.row_axis, col_axis = excluded.col_axis,
  cost = excluded.cost, source_file = excluded.source_file, source_sheet = excluded.source_sheet, price_tier = excluded.price_tier, active = true;

-- tiers that are no longer in the data
delete from public.price_grids pg where pg.line_id = 'roman' and pg.price_tier is not null
  and not exists (select 1 from (values ('hobble:113/519.63'),('hobble:115.22/531.43'),('hobble:119.64/555.04'),('hobble:130.71/614.06'),('hobble:135.14/637.67'),('hobble:148.42/708.49'),('hobble:157.27/755.71'),('hobble:166.12/802.93'),('plain-ribble:101.94/460.61'),('plain-ribble:104.15/472.41'),('plain-ribble:110.79/507.82'),('plain-ribble:113/519.63'),('plain-ribble:119.64/555.04'),('plain-ribble:124.07/578.65'),('plain-ribble:128.5/602.26'),('relax-flat:106.36/484.21'),('relax-flat:110.79/507.82'),('relax-flat:113/519.63'),('relax-flat:115.22/531.43'),('relax-flat:117.43/543.24'),('relax-flat:119.64/555.04'),('relax-flat:124.07/578.65'),('relax-flat:128.5/602.26'),('relax-flat:135.14/637.67'),('relax-flat:139.56/661.28')) v(t) where v.t = pg.price_tier);
