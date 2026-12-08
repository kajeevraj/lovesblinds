-- Migration 37: promo codes, made and controlled in the admin, entered by customers at checkout.
-- Safe to run more than once. Paste the whole file into the Supabase SQL Editor. Needs migrations 14 and 36.
--
--   promo_codes        one row per code. Percent or dollar amount off; optional start and end, minimum order, product lines,
--                      total uses and uses per customer; an on/off switch. Only admins can see or change codes.
--   promo_redemptions  one row each time a code is used on a sent order (written by the site's server). Admins read it.
--   promo_evaluate()   the one rule for "is this code good, and what is it worth": the server calls it at checkout and again when
--                      the order is sent, with the server's own estimates. Customers never call it directly.
--   sent_orders.promo_code / discount   the code and the dollar discount an order was sent with (estimate minus discount = what
--                      the customer was shown).

create table if not exists public.promo_codes (
  id                    uuid primary key default gen_random_uuid(),
  code                  text not null unique check (code ~ '^[A-Z0-9_-]{3,30}$'),
  description           text check (description is null or char_length(description) <= 300),
  kind                  text not null check (kind in ('percent', 'amount')),
  value                 numeric not null check (value > 0 and (kind <> 'percent' or value <= 100)),
  min_order             numeric check (min_order is null or min_order >= 0),
  lines                 text[],                                   -- null = every product line
  starts_at             timestamptz,
  ends_at               timestamptz,
  max_uses              integer check (max_uses is null or max_uses > 0),
  max_uses_per_customer integer check (max_uses_per_customer is null or max_uses_per_customer > 0),
  active                boolean not null default true,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table if not exists public.promo_redemptions (
  id          uuid primary key default gen_random_uuid(),
  code_id     uuid not null references public.promo_codes (id) on delete restrict,
  order_id    uuid references public.sent_orders (id) on delete set null,
  email_hash  text not null,                                       -- the same short hash the rate limit uses; no email stored here
  discount    numeric not null check (discount >= 0),
  created_at  timestamptz not null default now()
);
create index if not exists promo_redemptions_code_idx on public.promo_redemptions (code_id, email_hash);

alter table public.sent_orders add column if not exists promo_code text;
alter table public.sent_orders add column if not exists discount   numeric check (discount is null or discount >= 0);

alter table public.promo_codes enable row level security;
alter table public.promo_redemptions enable row level security;
revoke all on public.promo_codes, public.promo_redemptions from anon, authenticated;
grant select, insert, update, delete on public.promo_codes to authenticated;      -- only what the policies let an admin do
grant select on public.promo_redemptions to authenticated;
grant select on public.promo_codes to service_role;
grant select, insert on public.promo_redemptions to service_role;

drop policy if exists "admins manage promo codes" on public.promo_codes;
create policy "admins manage promo codes" on public.promo_codes for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins read promo redemptions" on public.promo_redemptions;
create policy "admins read promo redemptions" on public.promo_redemptions for select to authenticated using (public.is_admin());

create or replace function public.promo_codes_touch() returns trigger language plpgsql set search_path = public as $$
begin new.code := upper(trim(new.code)); new.updated_at := now(); return new; end $$;
revoke all on function public.promo_codes_touch() from public, anon, authenticated;
drop trigger if exists promo_codes_touch on public.promo_codes;
create trigger promo_codes_touch before insert or update on public.promo_codes for each row execute function public.promo_codes_touch();

-- p_amounts: the order's estimate per product line, e.g. {"roller": 340, "zebra": 85} (accessories left out).
-- Returns { ok: true, id, code, description, kind, value, discount } or { ok: false, reason } where reason is one of
-- unknown, off, not_started, ended, used_up, already_used, min_order (with min_order), no_lines (with lines).
create or replace function public.promo_evaluate(p_code text, p_email_hash text, p_amounts jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c public.promo_codes; total numeric := 0; eligible numeric := 0; k text; v numeric; used integer; mine integer; d numeric;
begin
  select * into c from public.promo_codes where code = upper(trim(coalesce(p_code, '')));
  if not found then return jsonb_build_object('ok', false, 'reason', 'unknown'); end if;
  if not c.active then return jsonb_build_object('ok', false, 'reason', 'off'); end if;
  if c.starts_at is not null and now() < c.starts_at then return jsonb_build_object('ok', false, 'reason', 'not_started'); end if;
  if c.ends_at is not null and now() >= c.ends_at then return jsonb_build_object('ok', false, 'reason', 'ended'); end if;
  if c.max_uses is not null then
    select count(*) into used from public.promo_redemptions where code_id = c.id;
    if used >= c.max_uses then return jsonb_build_object('ok', false, 'reason', 'used_up'); end if;
  end if;
  if c.max_uses_per_customer is not null and p_email_hash is not null then
    select count(*) into mine from public.promo_redemptions where code_id = c.id and email_hash = p_email_hash;
    if mine >= c.max_uses_per_customer then return jsonb_build_object('ok', false, 'reason', 'already_used'); end if;
  end if;
  for k, v in select key, case when jsonb_typeof(value) = 'number' then (value #>> '{}')::numeric end from jsonb_each(coalesce(p_amounts, '{}'::jsonb)) loop
    if v is null or v <= 0 then continue; end if;
    total := total + v;
    if c.lines is null or k = any (c.lines) then eligible := eligible + v; end if;
  end loop;
  if c.min_order is not null and total < c.min_order then return jsonb_build_object('ok', false, 'reason', 'min_order', 'min_order', c.min_order); end if;
  if eligible <= 0 then return jsonb_build_object('ok', false, 'reason', 'no_lines', 'lines', to_jsonb(c.lines)); end if;
  d := case when c.kind = 'percent' then round(eligible * c.value / 100) else least(c.value, eligible) end;
  return jsonb_build_object('ok', true, 'id', c.id, 'code', c.code, 'description', c.description, 'kind', c.kind, 'value', c.value, 'discount', d);
end $$;
revoke all on function public.promo_evaluate(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.promo_evaluate(text, text, jsonb) to service_role;
