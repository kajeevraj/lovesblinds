-- Migration 36: the money side of each order, for the admin's Financials.
-- Safe to run more than once. Paste the whole file into the Supabase SQL Editor. Needs migration 35.
--
-- Orders arrive as estimates and the final price is agreed by email, so an admin records what was actually agreed and paid here.
-- Every column is optional: an empty one means "use the estimate" (price and supplier cost of the order's current version).
--   final_price       what the customer pays for the products, after any discount we agreed (no shipping, no tax)
--   shipping_charged  shipping we charge the customer
--   shipping_cost     shipping we pay
--   tax               sales tax collected (passed on, not revenue)
--   supplier_cost     what the supplier actually invoiced us (when it differs from the price list)
--   paid_amount, paid_at, payment_note   what the customer has paid so far
-- These are on sent_orders itself; its guard trigger (migrations 14/35) lets an admin change them, like status and note.

alter table public.sent_orders add column if not exists final_price      numeric check (final_price is null or final_price >= 0);
alter table public.sent_orders add column if not exists shipping_charged numeric check (shipping_charged is null or shipping_charged >= 0);
alter table public.sent_orders add column if not exists shipping_cost    numeric check (shipping_cost is null or shipping_cost >= 0);
alter table public.sent_orders add column if not exists tax              numeric check (tax is null or tax >= 0);
alter table public.sent_orders add column if not exists supplier_cost    numeric check (supplier_cost is null or supplier_cost >= 0);
alter table public.sent_orders add column if not exists paid_amount      numeric check (paid_amount is null or paid_amount >= 0);
alter table public.sent_orders add column if not exists paid_at          timestamptz;
alter table public.sent_orders add column if not exists payment_note     text check (payment_note is null or char_length(payment_note) <= 1000);
