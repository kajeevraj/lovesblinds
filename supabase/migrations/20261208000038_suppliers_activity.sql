-- Migration 38: a Suppliers directory, and an activity log of order and promo changes.
-- Safe to run more than once. Paste the whole file into the Supabase SQL Editor. Needs migrations 4, 35 and 37.
--
--   suppliers   who we buy from: contact, website, portal, lead time, notes, on/off. Only admins can see or change it.
--   audit_log   the existing change history (migration 4) now also records changes to sent orders, order versions, promo codes
--               and suppliers, so the admin's Activity screen can show who did what and when. Written only by triggers.

create table if not exists public.suppliers (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique check (char_length(name) between 1 and 80),
  contact_name  text check (contact_name is null or char_length(contact_name) <= 120),
  email         text check (email is null or char_length(email) <= 200),
  phone         text check (phone is null or char_length(phone) <= 60),
  website       text check (website is null or char_length(website) <= 300),
  lead_time     text check (lead_time is null or char_length(lead_time) <= 120),
  lines         text[],                                     -- product lines they supply (null = not set)
  notes         text check (notes is null or char_length(notes) <= 4000),
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.suppliers enable row level security;
revoke all on public.suppliers from anon, authenticated;
grant select, insert, update, delete on public.suppliers to authenticated;
grant select on public.suppliers to service_role;
drop policy if exists "admins manage suppliers" on public.suppliers;
create policy "admins manage suppliers" on public.suppliers for all to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.suppliers_touch() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;
revoke all on function public.suppliers_touch() from public, anon, authenticated;
drop trigger if exists suppliers_touch on public.suppliers;
create trigger suppliers_touch before update on public.suppliers for each row execute function public.suppliers_touch();

drop trigger if exists suppliers_audit on public.suppliers;
create trigger suppliers_audit after insert or update or delete on public.suppliers for each row execute function public.audit_row_change();
drop trigger if exists sent_orders_audit on public.sent_orders;
create trigger sent_orders_audit after update or delete on public.sent_orders for each row execute function public.audit_row_change();
drop trigger if exists order_versions_audit on public.order_versions;
create trigger order_versions_audit after insert on public.order_versions for each row execute function public.audit_row_change();
drop trigger if exists promo_codes_audit on public.promo_codes;
create trigger promo_codes_audit after insert or update or delete on public.promo_codes for each row execute function public.audit_row_change();
