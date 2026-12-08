-- Migration 35: admins can edit a sent order, and the original is always kept.
-- Safe to run more than once. Paste the whole file into the Supabase SQL Editor. Needs migrations 14 and 16.
--
-- The order as the customer sent it stays in sent_orders, unchanged (its guard trigger from migration 14 still refuses any change
-- to customer, lines, notes or total). That is Version 1. Every edit an admin saves is a NEW row in order_versions (Version 2, 3, ...)
-- holding the whole order as it stands after the edit: customer, lines (each with its price and cost), notes and totals.
--   * Versions are never changed or deleted one by one; deleting the order deletes them with it.
--   * The version number, who saved it and when are set here, not by the browser.
--   * sent_orders.current_version says which version is the current one (1 = no edits).
-- Also adds the status "cancelled".

alter table public.sent_orders add column if not exists current_version integer not null default 1;

alter table public.sent_orders drop constraint if exists sent_orders_status_check;
alter table public.sent_orders add constraint sent_orders_status_check check (status in ('new', 'confirmed', 'ordered', 'shipped', 'cancelled'));

create table if not exists public.order_versions (
  id             uuid primary key default gen_random_uuid(),
  order_id       uuid not null references public.sent_orders (id) on delete cascade,
  version        integer not null,
  created_at     timestamptz not null default now(),
  created_by     text,                                  -- the admin's email
  reason         text not null check (char_length(reason) between 1 and 1000),
  customer       jsonb not null,
  lines          jsonb not null check (jsonb_typeof(lines) = 'array'),
  notes          text,
  total          numeric,                              -- customer total (estimates) in dollars, null when nothing is priced
  cost_total     numeric,                              -- our supplier cost for the priced lines
  by_email_count integer not null default 0,
  unique (order_id, version)
);
create index if not exists order_versions_order_idx on public.order_versions (order_id, version desc);

alter table public.order_versions enable row level security;
revoke all on public.order_versions from anon, authenticated;
grant select, insert on public.order_versions to authenticated;          -- only what the policies below let an admin do
grant select on public.order_versions to service_role;

drop policy if exists "admins read order versions" on public.order_versions;
create policy "admins read order versions" on public.order_versions for select to authenticated using (public.is_admin());
drop policy if exists "admins add order versions" on public.order_versions;
create policy "admins add order versions" on public.order_versions for insert to authenticated with check (public.is_admin());

-- Numbers the new version, stamps who saved it, and makes it the order's current version.
create or replace function public.order_versions_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform 1 from public.sent_orders where id = new.order_id for update;          -- two saves at once get 2 and 3, never 2 and 2
  select greatest(coalesce(max(version), 1), (select current_version from public.sent_orders where id = new.order_id)) + 1
    into new.version from public.order_versions where order_id = new.order_id;
  new.created_at := now();
  new.created_by := nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email';
  return new;
end $$;
revoke all on function public.order_versions_before_insert() from public, anon, authenticated;
drop trigger if exists order_versions_before_insert on public.order_versions;
create trigger order_versions_before_insert before insert on public.order_versions for each row execute function public.order_versions_before_insert();

create or replace function public.order_versions_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.sent_orders set current_version = new.version where id = new.order_id;
  return null;
end $$;
revoke all on function public.order_versions_after_insert() from public, anon, authenticated;
drop trigger if exists order_versions_after_insert on public.order_versions;
create trigger order_versions_after_insert after insert on public.order_versions for each row execute function public.order_versions_after_insert();

-- current_version only moves through a new version (the trigger above), never by hand.
create or replace function public.sent_orders_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.customer is distinct from old.customer or new.lines is distinct from old.lines or new.notes is distinct from old.notes
     or new.total is distinct from old.total or new.created_at is distinct from old.created_at then
    raise exception 'a sent order cannot be changed (only its status and note); save a new version instead' using errcode = 'check_violation';
  end if;
  if new.current_version is distinct from old.current_version and pg_trigger_depth() < 2 then
    raise exception 'the current version changes only when a new version is saved' using errcode = 'check_violation';
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke all on function public.sent_orders_guard() from public, anon, authenticated;
