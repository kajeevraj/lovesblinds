-- Migration 30: each color gets a second name, the BOOK NAME (the name printed in the supplier's book), and one site-wide switch says which name customers see.
-- Additive and safe to run more than once. Paste the whole file into the Supabase SQL Editor (staging first, then live). Needs migrations 1 to 29.
--
--   swatches.book_name           the supplier book's color name (typos and capitalisation fixed). Empty = this color has none: the site shows our name (display_name) for it.
--                                display_name stays as it is: OUR name. Book names may repeat inside a line (the picker shows the code next to the name); they may not contain digits.
--   site_settings                a small table of site-wide settings (id, value). The first one: id 'color_names', value 'book' or 'ours', default 'book'. Admins read and write it
--                                (every change is in the audit log); customers never read the table, they only get the chosen name from public_catalog().
--   public_catalog()             every swatch now also carries book_name and shown_name (the name the switch picks: the book name when the switch says 'book' and the color has one,
--                                otherwise display_name). display_name is still there and still ours. One request, no second call for the setting. The catalog edge cache (60 s)
--                                is why a switch change reaches the site within a minute.
--   swatch_display_names(ids)    (old saved orders and carts) returns the chosen name in display_name, plus both names, so a saved order shows whichever name the switch picks.
--   color_name_mode()            what the switch says now ('book' or 'ours'); used by the order email.

alter table public.swatches add column if not exists book_name text;
alter table public.swatches drop constraint if exists swatches_book_name_shape;
alter table public.swatches add constraint swatches_book_name_shape check (book_name is null or (book_name = btrim(book_name) and book_name <> '' and book_name !~ '\s{2,}' and book_name !~ '[0-9]'));
comment on column public.swatches.book_name is 'The color name printed in the supplier''s book (typos and capitalisation fixed). Empty = none: the site falls back to display_name. May repeat within a line; no digits.';

create table if not exists public.site_settings (
  id          text primary key,
  value       text not null,
  updated_at  timestamptz not null default now()
);
comment on table public.site_settings is 'Site-wide settings. Admins only; customers get what they need through public_catalog().';
drop trigger if exists site_settings_updated_at on public.site_settings;
create trigger site_settings_updated_at before update on public.site_settings for each row execute function public.set_updated_at();
alter table public.site_settings drop constraint if exists site_settings_color_names_check;
alter table public.site_settings add constraint site_settings_color_names_check check (id <> 'color_names' or value in ('book', 'ours'));

alter table public.site_settings enable row level security;
revoke all on public.site_settings from anon, authenticated;
grant select, insert, update on public.site_settings to authenticated;
grant select, insert, update, delete on public.site_settings to service_role;
drop policy if exists "admins read site_settings" on public.site_settings;
drop policy if exists "admins insert site_settings" on public.site_settings;
drop policy if exists "admins update site_settings" on public.site_settings;
create policy "admins read site_settings" on public.site_settings for select to authenticated using (public.is_admin());
create policy "admins insert site_settings" on public.site_settings for insert to authenticated with check (public.is_admin());
create policy "admins update site_settings" on public.site_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop trigger if exists site_settings_audit on public.site_settings;
create trigger site_settings_audit after insert or update or delete on public.site_settings for each row execute function public.audit_row_change();

insert into public.site_settings (id, value) values ('color_names', 'book') on conflict (id) do nothing;

-- the switch as a function (security definer: customers cannot read the table, but the catalog and the order email can ask what it says)
create or replace function public.color_name_mode() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select value from public.site_settings where id = 'color_names'), 'book');
$$;
revoke all on function public.color_name_mode() from public;
grant execute on function public.color_name_mode() to anon, authenticated, service_role;

create or replace function public.public_catalog(p_scope text[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(t.g order by t.pl, t.so, t.pk), '[]'::jsonb)
    from (
      select f.product_line as pl, f.sort_order as so, f.public_key as pk,
        jsonb_build_object(
          'id', f.public_key, 'product_line', f.product_line, 'shown_in', f.shown_in, 'family', f.family,
          'width', f.width, 'composition', f.composition, 'weight', f.weight, 'thickness', f.thickness,
          'openness', f.openness, 'opacity', f.opacity, 'use_area', f.use_area, 'extra_specs', f.extra_specs,
          'sort_order', f.sort_order, 'line_band_solid_in', pl.band_solid_in, 'line_band_sheer_in', pl.band_sheer_in,
          'swatches', coalesce((
            select jsonb_agg(jsonb_build_object(
                     'id', s.id, 'fabric_id', f.public_key, 'product_line', f.product_line, 'shown_in', f.shown_in, 'family', x.family,
                     'display_name', s.display_name, 'book_name', s.book_name,
                     'shown_name', case when public.color_name_mode() = 'book' then coalesce(s.book_name, s.display_name) else s.display_name end,
                     'supplier_code', s.supplier_code, 'color_family', s.color_family,
                     'image_path', s.image_path, 'thumb_path', s.thumb_path, 'image_kind', s.image_kind, 'preview_color', s.preview_color,
                     'texture_mode', s.texture_mode, 'texture_type', s.texture_type, 'texture_source', s.texture_source, 'weave', s.weave, 'weave_strength', s.weave_strength, 'zebra_solid_in', s.zebra_solid_in, 'zebra_sheer_in', s.zebra_sheer_in,
                     'width', s.width, 'composition', s.composition, 'roman_styles', s.roman_styles, 'styles', s.styles,
                     'sort_order', x.sort_order) order by x.sort_order, s.id)
              from (select sw.id, sw.family, sw.sort_order from public.swatches sw where sw.fabric_id = f.id
                    union all
                    select l.swatch_id, l.family, l.sort_order from public.swatch_links l where l.fabric_id = f.id and l.active) x
              join public.swatches s on s.id = x.id and s.active
          ), '[]'::jsonb)
        ) as g
        from public.fabrics f left join public.product_lines pl on pl.id = f.product_line
       where f.active and f.shown_in && p_scope
    ) t;
$$;
revoke all on function public.public_catalog(text[]) from public;
grant execute on function public.public_catalog(text[]) to anon, authenticated;

-- old saved orders and carts: the chosen name comes back in display_name (what the pages already read), with both names beside it
drop function if exists public.swatch_display_names(text[]);
create function public.swatch_display_names(ids text[]) returns table (id text, display_name text, book_name text, our_name text)
language sql stable security definer set search_path = public as $$
  select s.id,
         case when public.color_name_mode() = 'book' then coalesce(s.book_name, s.display_name) else s.display_name end,
         s.book_name, s.display_name
    from public.swatches s
   where cardinality(ids) <= 200 and s.id = any (ids);
$$;
revoke all on function public.swatch_display_names(text[]) from public;
grant execute on function public.swatch_display_names(text[]) to anon, authenticated;
