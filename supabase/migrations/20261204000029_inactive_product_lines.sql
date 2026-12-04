-- Migration 29: catalog rows for the product lines that are not on the site yet (Woven Wood, Venetian wood, Butterfly).
-- DRAFT FOR THE OWNER: not applied anywhere. Paste into the SQL Editor (staging first). Safe to re-run.
--
-- Why: fabrics, swatches and swatch_links only accept six product lines (catalog_schema, swatch_links), and swatches / fabrics only accept those six
-- in shown_in. The Dec 2026 supplier update has colors for three more lines that must be stored hidden until those lines are built. Nothing here
-- shows anything to customers: public_catalog() only returns fabrics whose shown_in overlaps the site's lines, and these three are not among them.
-- scripts/supplier-update.mjs reads the 'butterfly' row of product_lines as the sign that this migration is applied.

do $$
declare c record;
begin
  -- drop the old CHECK constraints that list the six lines (their names are generated, so find them by what they say)
  for c in
    select conrelid::regclass as tbl, conname
      from pg_constraint
     where contype = 'c'
       and conrelid in ('public.fabrics'::regclass, 'public.swatches'::regclass, 'public.swatch_links'::regclass)
       and (pg_get_constraintdef(oid) like '%product_line%in (%' or pg_get_constraintdef(oid) like '%shown_in%<@%')
  loop
    execute format('alter table %s drop constraint %I', c.tbl, c.conname);
  end loop;
end $$;

alter table public.fabrics
  add constraint fabrics_product_line_check check (product_line in ('roller','zebra','shangri-la','cellular','dream-curtains','drapery','woven-wood','wood','butterfly')),
  add constraint fabrics_shown_in_check check (shown_in <@ array['roller','zebra','shangri-la','roman','cellular','drapery','dream-curtains','woven-wood','wood','butterfly']::text[] and cardinality(shown_in) >= 1);
alter table public.swatches
  add constraint swatches_product_line_check check (product_line in ('roller','zebra','shangri-la','cellular','dream-curtains','drapery','woven-wood','wood','butterfly')),
  add constraint swatches_shown_in_check check (shown_in <@ array['roller','zebra','shangri-la','roman','cellular','drapery','dream-curtains','woven-wood','wood','butterfly']::text[] and cardinality(shown_in) >= 1);
alter table public.swatch_links
  add constraint swatch_links_product_line_check check (product_line in ('roller','zebra','shangri-la','cellular','dream-curtains','drapery','woven-wood','wood','butterfly'));

-- Butterfly: a product line that does not exist yet (inactive, like shutters). Woven wood and wood already have rows.
insert into public.product_lines (id, name, location, active, sort_order)
values ('butterfly', 'Butterfly Blinds', 'indoor', false, 11)
on conflict (id) do nothing;
