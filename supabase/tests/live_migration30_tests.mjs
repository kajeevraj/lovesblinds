// Tests of migration 30 (book names and the site_settings table) on the STAGING project, run after the owner pastes the migration.
// Exits 2 when migration 30 is not applied yet. The one shared row it touches (the color-name switch) is only read, or refused a bad value (nothing changes).
import { guard } from './lib/liveGuard.mjs';
const URL_ = process.env.SUPABASE_URL, ANON = process.env.VITE_SUPABASE_ANON_KEY, SVC = process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = (k) => ({ apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' });
const api = async (m, p, k, b, x = {}) => { const r = await fetch(URL_ + p, { method: m, headers: { ...H(k), ...x }, body: b === undefined ? undefined : JSON.stringify(b) }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { status: r.status, body: j }; };
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `\n      ${detail}` : ''}`); };

const probe = await api('GET', '/rest/v1/site_settings?select=id,value', SVC);
if (probe.status >= 400) { console.log('Migration 30 is not applied yet. Paste supabase/migrations/20261205000030_book_names.sql into the Supabase SQL Editor, then run this again.'); process.exit(2); }
const row = probe.body.find((r) => r.id === 'color_names');
check('site_settings has the color_names row, "book" or "ours"', !!row && ['book', 'ours'].includes(row.value), JSON.stringify(probe.body));

const anonRead = await api('GET', '/rest/v1/site_settings?select=id,value', ANON);
check('customers cannot read site_settings directly (they only get the chosen name from public_catalog)', anonRead.status >= 400 || (Array.isArray(anonRead.body) && anonRead.body.length === 0), `${anonRead.status} ${JSON.stringify(anonRead.body).slice(0, 80)}`);
await guard.sharedRows('the switch: a customer cannot change it and it refuses a value that is not book or ours (nothing changes)', async () => {
  const anonWrite = await api('PATCH', '/rest/v1/site_settings?id=eq.color_names', ANON, { value: 'ours' }, { Prefer: 'return=representation' });
  check('customers cannot change the switch', anonWrite.status >= 400 || (Array.isArray(anonWrite.body) && anonWrite.body.length === 0), `${anonWrite.status}`);
  const bad = await api('PATCH', '/rest/v1/site_settings?id=eq.color_names', SVC, { value: 'both' }, { Prefer: 'return=minimal' });
  check('the switch only accepts "book" or "ours"', bad.status >= 400 && /site_settings_color_names_check/.test(JSON.stringify(bad.body)), `${bad.status}`);
});
check('color_name_mode() says what the switch says', (await api('POST', '/rest/v1/rpc/color_name_mode', ANON, {})).body === row?.value);

const cat = (await api('POST', '/rest/v1/rpc/public_catalog', ANON, { p_scope: ['roller'] })).body;
const sw = cat.flatMap((g) => g.swatches);
check('public_catalog gives every swatch display_name (ours), book_name and shown_name', sw.length > 0 && sw.every((s) => 'display_name' in s && 'book_name' in s && 'shown_name' in s), `${sw.length} swatches`);
check('shown_name follows the switch', sw.every((s) => s.shown_name === (row.value === 'book' ? (s.book_name || s.display_name) : s.display_name)));
const ids = sw.slice(0, 3).map((s) => s.id);
const names = (await api('POST', '/rest/v1/rpc/swatch_display_names', ANON, { ids })).body;
check('swatch_display_names returns the chosen name in display_name, with both names beside it', Array.isArray(names) && names.length === ids.length && names.every((n) => 'book_name' in n && 'our_name' in n && n.display_name === (row.value === 'book' ? (n.book_name || n.our_name) : n.our_name)), JSON.stringify(names).slice(0, 160));
const col = await api('GET', '/rest/v1/swatches?select=id,book_name&limit=1', SVC);
check('swatches.book_name exists and may be empty', col.status === 200);

const bad = results.filter((x) => !x.ok);
console.log(`\n${results.length - bad.length}/${results.length} passed${bad.length ? ` | FAILED: ${bad.map((b) => b.name).join('; ')}` : ''}`);
process.exit(bad.length ? 1 : 0);
