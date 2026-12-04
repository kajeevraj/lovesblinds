-- Migration 29: catalog rows for the product lines that are not on the site yet (Woven Wood, Venetian wood, Butterfly).
-- Paste into the SQL Editor (staging first). Safe to re-run.
--
-- Why: fabrics, swatches and swatch_links only accept six product lines (catalog_schema, swatch_links), and swatches / fabrics only accept those six in shown_in.
-- The Dec 2026 supplier update has colors for three more lines that must be stored hidden until those lines are built. Nothing here shows anything to customers:
-- public_catalog() only returns fabrics whose shown_in overlaps the site's lines, and these three are not among them.
-- scripts/supplier-update.mjs reads the 'butterfly' row of product_lines as the sign that this migration is applied.
--
-- The old CHECKs are dropped BY NAME (Postgres stores "in (...)" as "= ANY (ARRAY[...])", so a search of the constraint text does not find them).

alter table public.fabrics       drop constraint if exists fabrics_product_line_check;
alter table public.fabrics       drop constraint if exists fabrics_shown_in_check;
alter table public.swatches      drop constraint if exists swatches_product_line_check;
alter table public.swatches      drop constraint if exists swatches_shown_in_check;
alter table public.swatch_links  drop constraint if exists swatch_links_product_line_check;

alter table public.fabrics
  add constraint fabrics_product_line_check check (product_line in ('roller','zebra','shangri-la','cellular','dream-curtains','drapery','woven-wood','wood','butterfly')),
  add constraint fabrics_shown_in_check check (shown_in <@ array['roller','zebra','shangri-la','roman','cellular','drapery','dream-curtains','woven-wood','wood','butterfly']::text[] and cardinality(shown_in) >= 1);
alter table public.swatches
  add constraint swatches_product_line_check check (product_line in ('roller','zebra','shangri-la','cellular','dream-curtains','drapery','woven-wood','wood','butterfly')),
  add constraint swatches_shown_in_check check (shown_in <@ array['roller','zebra','shangri-la','roman','cellular','drapery','dream-curtains','woven-wood','wood','butterfly']::text[] and cardinality(shown_in) >= 1);
alter table public.swatch_links
  add constraint swatch_links_product_line_check check (product_line in ('roller','zebra','shangri-la','roman','cellular','drapery','dream-curtains','woven-wood','wood','butterfly'));

-- Butterfly: a product line that does not exist yet (inactive, like shutters). Woven wood and wood already have rows.
insert into public.product_lines (id, name, location, active, sort_order)
values ('butterfly', 'Butterfly Blinds', 'indoor', false, 11)
on conflict (id) do nothing;
