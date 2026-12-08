-- Migration 31: supplier cost for the order sheet.
-- The order sheet attached to our internal email is the sheet we send the supplier to order, so its prices are our cost
-- (before the markup), not what the customer pays. Two functions give the server that cost; customers can never call them.
--   order_cost_for_swatch(): one blind (both shades of a double-stack): the grid cost plus the option adders (motor, zero gravity,
--     wrap deductions, ...), with no markup and no per-color extra_cost (that is added to the customer price after the markup).
--   order_cost_curtain(): a curtain's fabric cost plus its track or rod cost, both before the Drapery markup.
-- Idempotent: safe to re-run.

create or replace function public.order_cost_for_swatch(p_line text, p_swatch_id text, p_options jsonb, p_width numeric, p_height numeric) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb; c numeric;
begin
  r := public.price_for_swatch(p_line, p_swatch_id, p_options, p_width, p_height);
  if coalesce(r ->> 'status', '') <> 'ok' then return jsonb_build_object('cost', null); end if;
  if coalesce((r ->> 'double_stack')::boolean, false) then
    c := (r -> 'front' ->> 'subtotal')::numeric + (r -> 'back' ->> 'subtotal')::numeric;
  else
    c := (r ->> 'subtotal')::numeric;
  end if;
  return jsonb_build_object('cost', round(c, 2));
end $$;
revoke all on function public.order_cost_for_swatch(text, text, jsonb, numeric, numeric) from public, anon, authenticated;
grant execute on function public.order_cost_for_swatch(text, text, jsonb, numeric, numeric) to service_role;

create or replace function public.order_cost_curtain(p_swatch text, p_options jsonb, p_width numeric, p_height numeric, p_hardware jsonb, p_hardware_width numeric) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare f jsonb; h jsonb;
begin
  f := public.drapery_parts(p_swatch, coalesce(p_options, '{}'::jsonb), p_width, p_height);
  if coalesce(f ->> 'status', '') <> 'ok' then return jsonb_build_object('cost', null); end if;
  if p_hardware is null or p_hardware = 'null'::jsonb then return jsonb_build_object('cost', round((f ->> 'cost')::numeric, 2)); end if;
  h := public.hardware_parts(p_hardware, p_hardware_width);
  if coalesce(h ->> 'status', '') <> 'ok' then return jsonb_build_object('cost', null); end if;
  return jsonb_build_object('cost', round((f ->> 'cost')::numeric + (h ->> 'cost')::numeric, 2));
end $$;
revoke all on function public.order_cost_curtain(text, jsonb, numeric, numeric, jsonb, numeric) from public, anon, authenticated;
grant execute on function public.order_cost_curtain(text, jsonb, numeric, numeric, jsonb, numeric) to service_role;
