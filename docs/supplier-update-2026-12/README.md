# Supplier color update, Dec 2026: dry run output

Made by `node scripts/supplier-update.mjs --dry --target live|staging` (read-only). Open `live/report.md` first.

| File | What |
|---|---|
| `live/report.md` | per line: a) on the site, b) new with photo, c) new without photo, d) photos that differ, e) typo candidates, f) where each goes, g) proposed names; the decisions needed |
| `live/contact-sheet.html` and `live/contact-sheet-<line>.jpg` | every new color: photo, code, proposed name, line, shown/hidden, grouped by line |
| `live/side-by-side.html` / `.jpg` | catalog photo next to the site photo where they differ clearly (nothing replaced) |
| `live/typos.html` / `.jpg` | codes that look like supplier typos (not added), with their catalog photos |
| `live/plan.json` | the whole plan, machine readable |

**Staging:** the staging project did not answer (the proxy gets "connect_unreachable" for its host: a free project that was paused). The dry run against staging is therefore missing; restore the project in the Supabase dashboard and run `node scripts/supplier-update.mjs --dry --target staging`. Live was only read.

Nothing has been written to any project. `--apply` (staging first, live with `--confirm-live`) and `--undo <manifest>` exist but have not been run. Migration 28
(`supabase/migrations/20261204000028_inactive_product_lines.sql`) is written and not applied; it is needed before Woven Wood, Venetian wood and Butterfly colors can be stored.
