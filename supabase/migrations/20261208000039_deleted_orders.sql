-- Migration 39: deleting an order moves it to a "Deleted" list instead of erasing it, so it can be restored.
-- Safe to run more than once. Paste the whole file into the Supabase SQL Editor. Needs migration 14.
--
--   sent_orders.deleted_at   when an admin deleted the order (null = a normal order)
--   sent_orders.deleted_by   which admin (their email), set here and not by the browser
-- The order, its versions and its payments stay exactly as they were. The admin screens leave deleted orders out of Orders, the
-- Dashboard and Financials, and show them in Orders > Deleted, where an admin can restore one or delete it for good.

alter table public.sent_orders add column if not exists deleted_at timestamptz;
alter table public.sent_orders add column if not exists deleted_by text;
create index if not exists sent_orders_deleted_idx on public.sent_orders (deleted_at) where deleted_at is not null;

create or replace function public.sent_orders_deleted_stamp() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.deleted_at is distinct from old.deleted_at then
    new.deleted_by := case when new.deleted_at is null then null else nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email' end;
  else
    new.deleted_by := old.deleted_by;                         -- the browser cannot set it by itself
  end if;
  return new;
end $$;
revoke all on function public.sent_orders_deleted_stamp() from public, anon, authenticated;
drop trigger if exists sent_orders_deleted_stamp on public.sent_orders;
create trigger sent_orders_deleted_stamp before update on public.sent_orders for each row execute function public.sent_orders_deleted_stamp();
