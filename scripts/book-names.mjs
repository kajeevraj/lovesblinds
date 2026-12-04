// Fills swatches.book_name (migration 30): the color name printed in the supplier's book. display_name (OUR name) is never touched.
//
//   node scripts/book-names.mjs --dry   [--target staging|live]     reads the target, writes only docs/book-names-2026-12/<target>/ (report.md, plan.json)
//   node scripts/book-names.mjs --apply [--target staging|live] [--confirm-live]   sets book_name (live also needs --confirm-live), saves a manifest in docs/go-live-manifests/
//   node scripts/book-names.mjs --undo <manifest.json> [--target ...] [--confirm-live]   puts every book_name back as it was (one edited since is left alone and reported)
//
// Where each name comes from (first match wins). The SP drapery / tailored Roman codes (product_line 'drapery') are different: the book list gives COLLECTION names there (Belle Epoque, Pompidou ...),
// which stay out of customer-facing names, so those colors take the order form color word from portal-color-names-all.tsv (product 'drapery') only. Plain Roman (BLH, SLH, SLHB, YLH, YLHB, XL ... codes) follows the normal order: its ROMAN book names from the CSV first.
//   1. data/supplier-update-2026-12/book-color-names.csv, column clean_name (typos and capitalisation fixed), matched by supplier code (after our renames: YRC38..., YS19005, ...);
//      a Dream Curtains B-style code (a style of an A color) is matched to that color too, and the A color's own row wins if the two disagree.
//   2. data/supplier-update-2026-12/portal-color-names-all.tsv (order_form_name, typos already fixed by the owner; used as written), matched by supplier code
//   3. the new colors' order form name (portal-missing-colors-2026-12-03.json), title-cased, with the typo fixes learned from the CSV (Kaki -> Khaki, Gream -> Cream ...).
//   4. nothing: book_name stays empty, the site shows OUR name for that color. Those colors are listed in the report.
// Never overwrites a book_name that someone already set to something else (reported instead). Needs migration 30 on the target (the dry run does not).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), DATA = join(ROOT, 'data/supplier-update-2026-12');
const args = process.argv.slice(2), has = (f) => args.includes(f), val = (f) => (has(f) ? args[args.indexOf(f) + 1] : null);
const MODE = has('--undo') ? 'undo' : has('--apply') ? 'apply' : 'dry';
const TARGET = val('--target') || 'staging';
if (!['staging', 'live'].includes(TARGET)) { console.error('--target must be staging or live'); process.exit(1); }
const BASE = TARGET === 'live' ? process.env.SUPABASE_URL : process.env.STAGING_SUPABASE_URL;
const KEY = TARGET === 'live' ? process.env.SUPABASE_SERVICE_ROLE_KEY : process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY;
if (!BASE || !KEY) { console.error(`${TARGET === 'live' ? 'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY' : 'STAGING_SUPABASE_URL and STAGING_SUPABASE_SERVICE_ROLE_KEY'} are needed.`); process.exit(1); }
if (TARGET === 'staging' && process.env.SUPABASE_URL && BASE === process.env.SUPABASE_URL) { console.error('STOP: the staging settings point at the live project.'); process.exit(1); }
if (TARGET === 'live' && MODE !== 'dry' && !has('--confirm-live')) { console.error(`${MODE} on live needs --confirm-live.`); process.exit(1); }
const OUT = join(ROOT, 'docs/book-names-2026-12', TARGET), MANIFEST_DIR = process.env.GO_LIVE_MANIFEST_DIR || join(ROOT, 'docs/go-live-manifests');
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` }, HJ = { ...H, 'Content-Type': 'application/json' };

const rest = async (method, path, body, extra = {}) => {
  const r = await fetch(`${BASE}/rest/v1/${path}`, { method, headers: { ...HJ, ...(method === 'GET' ? {} : { Prefer: 'return=representation' }), ...extra }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text(); if (!r.ok) throw new Error(`${method} ${path.split('?')[0]}: ${r.status} ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : null;
};
const readAll = async (table, select, order = 'id') => { const out = []; for (let from = 0; ; from += 1000) { const page = await rest('GET', `${table}?select=${select}&order=${order}&limit=1000&offset=${from}`); out.push(...page); if (page.length < 1000) return out; } };

// ---- UNDO ------------------------------------------------------------------------------------------------------------------------------------------------
if (MODE === 'undo') {
  const m = JSON.parse(readFileSync(val('--undo'), 'utf8'));
  if (m.kind !== 'book-names' || m.base !== BASE) { console.error('That manifest is not from this script or is for another project.'); process.exit(1); }
  let restored = 0; const kept = [];
  for (const row of m.changes) {
    const cur = (await rest('GET', `swatches?select=id,book_name&id=eq.${encodeURIComponent(row.id)}`))[0];
    if (!cur) { kept.push(`${row.id}: the color is gone`); continue; }
    if ((cur.book_name ?? null) !== row.after) { kept.push(`${row.id}: book name is now ${JSON.stringify(cur.book_name)}, not what this run set (${JSON.stringify(row.after)}): left alone`); continue; }
    await rest('PATCH', `swatches?id=eq.${encodeURIComponent(row.id)}`, { book_name: row.before ?? null }); restored++;
  }
  console.log(`undone: ${restored} book names put back${kept.length ? `\nleft alone:\n- ${kept.join('\n- ')}` : ''}`);
  process.exit(0);
}

// ---- inputs ----------------------------------------------------------------------------------------------------------------------------------------------
const parseCsv = (text) => {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows; return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
};
const tidy = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const up = (c) => String(c).toUpperCase().replace(/[^A-Z0-9]/g, '');
const csv = parseCsv(readFileSync(join(DATA, 'book-color-names.csv'), 'utf8'));
const portal = JSON.parse(readFileSync(join(DATA, 'portal-missing-colors-2026-12-03.json'), 'utf8'));
const tsvLines = readFileSync(join(DATA, 'portal-color-names-all.tsv'), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.split('\t'));
const tsvByCode = new Map(), tsvDrapery = new Map();                                // order form name by code (drapery kept apart)
for (const [prod, code, name] of tsvLines.slice(1)) { const n = tidy(name), k = up(code || ''); if (!n || !k) continue; (prod === 'drapery' ? tsvDrapery : tsvByCode).set(k, n); }
const portalRows = Array.isArray(portal) ? portal : portal.rows || [];

// the typo fixes, learned from the CSV: every word where the book's text differs from the clean text beyond capitalisation
const WORD_FIX = new Map([['gream', 'Cream']]);                                  // the owner's own examples (Kaki -> Khaki is learned below)
for (const r of csv) {
  const b = tidy(r.book_name).split(' '), c = tidy(r.clean_name).split(' ');
  if (b.length === c.length) b.forEach((w, i) => { if (w.toLowerCase() !== c[i].toLowerCase()) WORD_FIX.set(w.toLowerCase(), c[i]); });
}
WORD_FIX.set('kaki', 'Khaki');
const titleCase = (s) => tidy(s).split(' ').map((w) => w.split('-').map((p) => { const f = WORD_FIX.get(p.toLowerCase()); return f || (p ? p[0].toUpperCase() + p.slice(1).toLowerCase() : p); }).join('-')).join(' ');
const hasDigit = (s) => /[0-9]/.test(s);

// ---- the target ------------------------------------------------------------------------------------------------------------------------------------------
let withBook = true;
let swatches;
try { swatches = await readAll('swatches', 'id,supplier_code,display_name,product_line,family,color_family,active,book_name,styles,updated_at'); }
catch (e) { if (!/book_name/.test(e.message)) throw e; withBook = false; swatches = await readAll('swatches', 'id,supplier_code,display_name,product_line,family,color_family,active,styles,updated_at'); }
if (!withBook && MODE === 'apply') { console.error('STOP: the target has no swatches.book_name column yet. Run migration 30 (supabase/migrations/20261205000030_book_names.sql) there first.'); process.exit(1); }

const byCode = new Map();                                                          // CSV code -> clean name
for (const r of csv) { const k = up(r.code); if (!byCode.has(k)) byCode.set(k, { name: tidy(r.clean_name), book: r.book_name, line: r.line }); }
const portalByCode = new Map();
for (const r of portalRows) { const k = up(r.code); const n = tidy(r.portal_color_name); if (n && !portalByCode.has(k)) portalByCode.set(k, n); }

const LINE_LABEL = { roller: 'Roller', zebra: 'Zebra', 'shangri-la': 'Shangri-La', cellular: 'Cellular', drapery: 'Drapery & Tailored Roman', 'dream-curtains': 'Dream Curtains', roman: 'Roman (plain)', 'woven-wood': 'Woven Wood (not selling yet)', wood: 'Venetian wood (not selling yet)', butterfly: 'Butterfly (not selling yet)' };
const LINE_ORDER = ['roller', 'zebra', 'shangri-la', 'cellular', 'drapery', 'dream-curtains', 'roman', 'woven-wood', 'wood', 'butterfly'];
const plan = [], none = [], problems = [];
for (const s of swatches) {
  let name = null, source = null, note = '';
  const isDrapery = s.product_line === 'drapery' && /^SP/i.test(s.supplier_code);                // the SP drapery / tailored codes only; plain Roman (BLH, SLH, SLHB, YLH, YLHB, XL ...) uses the ROMAN book list
  const own = isDrapery ? null : byCode.get(up(s.supplier_code));
  if (isDrapery) { const n = tsvDrapery.get(up(s.supplier_code)); if (n) { name = n; source = 'order form (all colors list)'; } }
  else if (own) { name = own.name; source = 'book list'; }
  else {
    // a Dream Curtains B style code (a style of this color)
    const st = (s.styles || []).map((x) => byCode.get(up(x.code))).find(Boolean);
    if (st) { name = st.name; source = 'book list (B style code)'; }
    else if (tsvByCode.has(up(s.supplier_code))) { name = tsvByCode.get(up(s.supplier_code)); source = 'order form (all colors list)'; }
    else if (portalByCode.has(up(s.supplier_code))) { name = titleCase(portalByCode.get(up(s.supplier_code))); source = 'order form name (typos fixed)'; }
  }
  if (own && !isDrapery) for (const x of s.styles || []) { const o = byCode.get(up(x.code)); if (o && o.name !== own.name) note = `B style ${x.code} is "${o.name}" in the book list; the A color's name is used`; }
  if (name && hasDigit(name)) { problems.push(`${s.supplier_code}: "${name}" has a digit, so it cannot be a book name: left empty`); name = null; source = null; }
  const row = { id: s.id, line: s.product_line, code: s.supplier_code, ours: s.display_name, family: s.color_family, active: s.active, current: s.book_name ?? null, name, source, note };
  if (!name) { if (isDrapery && row.current && byCode.get(up(s.supplier_code))?.name === row.current) row.action = 'clear'; none.push(row); continue; }       // a collection name stored by the first run: taken out again
  plan.push(row);
}
for (const r of plan) {
  if (r.current === r.name) r.action = 'same';
  else if (r.current && r.line === 'drapery' && byCode.get(up(r.code))?.name === r.current) r.action = 'replace';          // the collection name an earlier run stored: swap it for the order form color word
  else if (r.current) { r.action = 'keep'; problems.push(`${r.code}: already has the book name "${r.current}" (this run would set "${r.name}"): left as it is`); }
  else r.action = 'set';
}

// ---- the report ------------------------------------------------------------------------------------------------------------------------------------------
mkdirSync(OUT, { recursive: true });
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|');
let md = `# Book names (supplier book color names), ${TARGET}\n\nGenerated by \`node scripts/book-names.mjs --${MODE === 'apply' ? 'dry' : MODE} --target ${TARGET}\`. **Nothing was written.** ${withBook ? '' : '(The target does not have the book_name column yet: migration 30 is not there.) '}display_name (our name) and the color families are never touched.\n\n`;
md += `${swatches.length} colors on ${TARGET}: **${plan.length} get a book name** (${plan.filter((r) => r.source.startsWith('book list')).length} from the book list, ${plan.filter((r) => !r.source.startsWith('book list')).length} from the order form lists or a B style code), **${none.length} have none** and will show our name.\n\n`;
md += '| Line | Colors | Book name | From the book list | From the order form | No book name |\n|---|---|---|---|---|---|\n';
for (const l of LINE_ORDER) { const all = swatches.filter((s) => s.product_line === l); if (!all.length) continue; const p = plan.filter((r) => r.line === l); md += `| ${LINE_LABEL[l] || l} | ${all.length} | ${p.length} | ${p.filter((r) => r.source.startsWith('book list')).length} | ${p.filter((r) => r.source !== 'book list').length} | ${none.filter((r) => r.line === l).length} |\n`; }
md += `\nThe book list has ${csv.length} rows; ${csv.filter((r) => !swatches.some((s) => up(s.supplier_code) === up(r.code) || (s.styles || []).some((x) => up(x.code) === up(r.code)))).length} of them are codes that are not on ${TARGET} (variants we do not sell, or colors not added): nothing to fill.\n\n`;
if (problems.length) md += `## Needs a look (${problems.length})\n\n${problems.map((p) => `- ${p}`).join('\n')}\n\n`;
md += `## Colors with NO book name (${none.length}): the site shows our name for these\n\n`;
for (const l of LINE_ORDER) { const sub = none.filter((r) => r.line === l); if (!sub.length) continue; md += `**${LINE_LABEL[l] || l}** (${sub.length}): ${sub.map((r) => `${r.code} "${r.ours}"${r.active ? '' : ' (hidden)'}`).join(', ')}\n\n`; }
for (const l of LINE_ORDER) {
  const sub = plan.filter((r) => r.line === l); if (!sub.length) continue;
  md += `## ${LINE_LABEL[l] || l} (${sub.length})\n\n| Code | Book name | Our name | Color family | From | State |\n|---|---|---|---|---|---|\n`;
  for (const r of sub.sort((a, b) => a.code.localeCompare(b.code))) md += `| ${esc(r.code)} | **${esc(r.name)}** | ${esc(r.ours)} | ${esc(r.family)} | ${r.source}${r.note ? ` (${esc(r.note)})` : ''} | ${r.active ? 'shown' : 'hidden'} |\n`;
  md += '\n';
}
writeFileSync(join(OUT, 'report.md'), md); writeFileSync(join(OUT, 'plan.json'), JSON.stringify({ target: TARGET, plan, none, problems }, null, 1));
console.log(`${swatches.length} colors on ${TARGET}: ${plan.length} get a book name (${plan.filter((r) => r.action === 'set').length} new, ${plan.filter((r) => r.action === 'replace').length} collection names replaced, ${none.filter((r) => r.action === 'clear').length} more collection names cleared (no order form name), ${plan.filter((r) => r.action === 'same').length} already set, ${plan.filter((r) => r.action === 'keep').length} kept as they are), ${none.length} have none.`);
for (const l of LINE_ORDER) { const all = swatches.filter((s) => s.product_line === l); if (all.length) console.log(`  ${(LINE_LABEL[l] || l).padEnd(32)} ${String(all.length).padStart(4)} colors | book name ${String(plan.filter((r) => r.line === l).length).padStart(4)} | none ${String(none.filter((r) => r.line === l).length).padStart(4)}`); }
console.log(`report: ${join(OUT, 'report.md')}`);
if (MODE === 'dry') { console.log('dry run, nothing written to the project (add --apply)'); process.exit(0); }

// ---- APPLY -----------------------------------------------------------------------------------------------------------------------------------------------
mkdirSync(MANIFEST_DIR, { recursive: true });
const manifest = { kind: 'book-names', target: TARGET, base: BASE, at: new Date().toISOString(), changes: [] };
const file = join(MANIFEST_DIR, `book-names-${TARGET}-${manifest.at.replace(/[:.]/g, '-')}.json`);
let done = 0;
for (const r of [...plan.filter((x) => x.action === 'set' || x.action === 'replace'), ...none.filter((x) => x.action === 'clear').map((x) => ({ ...x, name: null }))]) {
  const [row] = await rest('PATCH', `swatches?id=eq.${encodeURIComponent(r.id)}&book_name=${r.action === 'replace' || r.action === 'clear' ? `eq.${encodeURIComponent(r.current)}` : 'is.null'}`, { book_name: r.name });
  if (!row) { console.log(`skipped ${r.code}: its book name was set by someone else meanwhile`); continue; }
  manifest.changes.push({ id: r.id, code: r.code, before: r.current ?? null, after: r.name }); done++;
  if (done % 25 === 0) writeFileSync(file, JSON.stringify(manifest, null, 1));
}
writeFileSync(file, JSON.stringify(manifest, null, 1));
console.log(`applied to ${TARGET}: ${done} book names set (display names and color families untouched).`);
console.log(`manifest: ${file}`);
console.log(`to undo:  node scripts/book-names.mjs --undo ${file} --target ${TARGET}${TARGET === 'live' ? ' --confirm-live' : ''}`);
