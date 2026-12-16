-- Prices for many colors at once, so the color picker can show a price under every swatch and group the colors into
-- price tiers (Standard and up). It answers exactly what estimate_price_for_swatch() answers for each color, one call
-- instead of one per color: the customer price only (no cost, grid or price group), null where a color has no price
-- at this size or in these options.
--
-- Returns { "<swatch id>": <price or null>, ... } for at most 400 colors.

create or replace function public.estimate_prices_for_swatches(p_line text, p_swatch_ids text[], p_options jsonb, p_width numeric, p_height numeric) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  out jsonb := '{}'::jsonb;
  sid text;
  r jsonb;
begin
  if p_swatch_ids is null then return out; end if;
  if cardinality(p_swatch_ids) > 400 then raise exception 'too many colors' using errcode = 'program_limit_exceeded'; end if;
  foreach sid in array p_swatch_ids loop
    begin
      r := public.price_for_swatch(p_line, sid, p_options, p_width, p_height);
      out := out || jsonb_build_object(sid, case when r ->> 'status' = 'ok' then (r ->> 'price')::numeric else null end);
    exception when others then
      out := out || jsonb_build_object(sid, null);
    end;
  end loop;
  return out;
end $$;
revoke all on function public.estimate_prices_for_swatches(text, text[], jsonb, numeric, numeric) from public;
grant execute on function public.estimate_prices_for_swatches(text, text[], jsonb, numeric, numeric) to anon, authenticated;
