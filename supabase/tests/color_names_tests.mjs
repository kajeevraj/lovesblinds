// Offline test of the color-name switch on the server side (api/quote.js): which name an order carries, with the fetch to the database answered by a stand-in.
// The browser, the catalog and the admin are tested in e2e_color_names.mjs and e2e_admin_browser.mjs.
import { lookupSwatches, applyCatalog } from '../../api/quote.js';
import { displayNameOf, setNameFallback } from '../../src/lib/selectionText.js';

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `\n      ${detail}` : ''}`); };
const env = { SUPABASE_URL: 'https://stand-in.invalid', SUPABASE_SERVICE_ROLE_KEY: 'k' };
const ROWS = [
  { id: 'roller:solar:A1', product_line: 'roller', family: 'solar', display_name: 'Ivory Dune', book_name: 'Cream', supplier_code: 'YS1', supplier_color_name: null, styles: null, fabrics: { collection_name: 'Neptune' }, swatch_links: [] },
  { id: 'roller:solar:A2', product_line: 'roller', family: 'solar', display_name: 'Slate Gray', book_name: null, supplier_code: 'YS2', supplier_color_name: null, styles: null, fabrics: { collection_name: 'Neptune' }, swatch_links: [] },
];
const realFetch = globalThis.fetch;
const standIn = ({ mode, hasColumn = true, settingsFail = false }) => {
  globalThis.fetch = async (u) => {
    const url = decodeURIComponent(String(u));
    const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });
    if (url.includes('/site_settings')) return settingsFail ? json({ message: 'no table' }, 404) : json(mode ? [{ value: mode }] : []);
    if (url.includes('/swatches')) {
      if (url.includes('book_name') && !hasColumn) return json({ message: 'column swatches.book_name does not exist' }, 400);
      return json(ROWS.map((r) => (hasColumn ? r : Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'book_name')))));
    }
    return json([], 404);
  };
};
const line = (id) => ({ productName: 'Roller Shades', selection: { lineId: 'roller', picks: [{ swatchId: id, line: 'roller', code: 'OLD', displayName: 'Old name', role: null, style: null }] } });
const nameFor = async (opts, id) => {
  standIn(opts); const rows = await lookupSwatches([id], env);
  const out = applyCatalog(line(id), rows); return { desc: out.line.description, picks: out.line.selection.picks };
};

let r = await nameFor({ mode: 'book' }, 'roller:solar:A1');
check('switch = book: the order carries the book name and the supplier code', /Cream/.test(r.desc) && /YS1/.test(r.desc) && !/Ivory Dune/.test(r.desc), r.desc);
check('...the pick itself carries the chosen name', r.picks[0].displayName === 'Cream' && r.picks[0].code === 'YS1');
r = await nameFor({ mode: 'ours' }, 'roller:solar:A1');
check('switch = ours: the order carries our name and the supplier code', /Ivory Dune/.test(r.desc) && /YS1/.test(r.desc) && !/Cream/.test(r.desc), r.desc);
r = await nameFor({ mode: 'book' }, 'roller:solar:A2');
check('switch = book, a color with no book name: our name is used', /Slate Gray/.test(r.desc) && /YS2/.test(r.desc), r.desc);
r = await nameFor({ mode: null }, 'roller:solar:A1');
check('no setting row: the default is the book name', /Cream/.test(r.desc), r.desc);
r = await nameFor({ mode: 'ours', settingsFail: true }, 'roller:solar:A1');
check('the settings table cannot be read: the default (book name) is used and the order still goes', /Cream/.test(r.desc), r.desc);
r = await nameFor({ mode: 'book', hasColumn: false }, 'roller:solar:A1');
check('a project without migration 30 (no book_name column): the lookup retries and uses our name', /Ivory Dune/.test(r.desc) && /YS1/.test(r.desc), r.desc);
check('the supplier price group never reaches the customer-visible text', !/Neptune/.test(r.desc));
globalThis.fetch = realFetch;

// the browser side: a name the catalog or the database gave for the swatch id wins over the name saved with the pick
const pk = { swatchId: 'x', displayName: 'Saved under the other setting', code: 'C1' };
setNameFallback(() => undefined);
check('a pick with no live name shows the name saved with it', displayNameOf(pk) === 'Saved under the other setting');
setNameFallback((id) => (id === 'x' ? 'Current name' : undefined));
check('a live name for the swatch id wins (a cart or saved order follows the switch)', displayNameOf(pk) === 'Current name');
check('...and a pick of another swatch keeps its own name', displayNameOf({ swatchId: 'y', displayName: 'Own', code: 'C2' }) === 'Own');
setNameFallback(null);
check('no name at all falls back to the code', displayNameOf({ swatchId: 'z', code: 'C3' }) === 'C3');

const bad = results.filter((x) => !x.ok);
console.log(`\n${results.length - bad.length}/${results.length} passed${bad.length ? ` | FAILED: ${bad.map((b) => b.name).join('; ')}` : ''}`);
process.exit(bad.length ? 1 : 0);
