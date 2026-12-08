// No network: editing a sent order (api/admin-order.js and src/admin/orders/format.js). The server's checks of the edited lines, the
// admin's manual price/cost/remote winning over the price list, the admin check, and the "what changed" list between two versions.
import { checkLines, applyOverrides, handleAdminOrder } from '../../api/admin-order.js';
import { diffVersions } from '../../src/admin/orders/format.js';
import { ORIGINAL } from '../../src/admin/orders/format.js';
let bad = 0;
const check = (n, ok, d = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? `\n      ${d}` : ''}`); };

const line = (o = {}) => ({ uid: 'o0', qty: 1, productName: 'Roller Shades', category: 'roller', width: 40, length: 60, roomLabel: 'Den', internalPicks: [{ code: 'YS1' }], price: { kind: 'price', unit: 200 }, cost: { unit: 100 }, ...o });

check('no items is refused', !!checkLines([]).error);
check('quantity 0 or 100 is refused, 1 to 99 is fine', !!checkLines([line({ qty: 0 })]).error && !!checkLines([line({ qty: 100 })]).error && !checkLines([line({ qty: 99 })]).error);
check('a bad width is refused', !!checkLines([line({ width: -3 })]).error && !!checkLines([line({ width: 'abc' })]).error);
check('a negative manual price is refused, an empty one is no override', !!checkLines([line({ priceOverride: -1 })]).error && checkLines([line({ priceOverride: '' })]).lines[0].priceOverride === null);
check('an unknown remote is refused', !!checkLines([line({ remoteOverride: 'ch99' })]).error);

const r = applyOverrides([line({ qty: 2 }), line({ uid: 'o1', price: { kind: 'email', unit: null }, cost: { unit: null } })]);
check('totals: price × qty, cost × qty, and lines without a price count as by email', r.totals.total === 400 && r.totals.costTotal === 200 && r.totals.byEmail === 1, JSON.stringify(r.totals));
const m = applyOverrides([line({ priceOverride: 150, costOverride: 90 })]);
check('a manual price and cost win and remember the price-list amount', m.lines[0].price.unit === 150 && m.lines[0].price.manual && m.lines[0].price.computedUnit === 200 && m.lines[0].cost.unit === 90 && m.lines[0].cost.computedUnit === 100 && m.totals.total === 150);
const e = applyOverrides([line({ price: { kind: 'email', unit: null }, priceOverride: 320 })]);
check('a manual price prices a "by email" line', e.lines[0].price.kind === 'price' && e.totals.total === 320 && e.totals.byEmail === 0);
const rem = applyOverrides([line({ remote: { type: 'ch1', name: '1 Channel', count: 1 }, remoteOverride: 'ch16' })]);
check('a remote override replaces the automatic remote and keeps its name', rem.lines[0].remote.type === 'ch16' && rem.lines[0].remote.name === '16 Channels' && rem.lines[0].remote.auto === '1 Channel');

const res = () => { const o = { code: 0, body: null }; o.status = (c) => { o.code = c; return o; }; o.json = (b) => { o.body = b; return o; }; return o; };
const notAdmin = res(); await handleAdminOrder({ method: 'POST', headers: {}, body: { action: 'price', lines: [line()] } }, notAdmin, { isAdmin: async () => false });
check('someone who is not an admin gets 403 and nothing is priced', notAdmin.code === 403);
const ok = res();
await handleAdminOrder({ method: 'POST', headers: {}, body: { action: 'price', lines: [line({ qty: 3, priceOverride: 180 })] } }, ok, {
  isAdmin: async () => true, checkSizes: async () => null, withCatalog: async (l) => ({ lines: l }), withEstimates: async (l) => ({ lines: l.map((x) => ({ ...x, price: { kind: 'price', unit: 210 }, cost: { unit: 105 } })) }),
});
check('an admin gets the priced lines and totals (manual price kept)', ok.code === 200 && ok.body.totals.total === 540 && ok.body.totals.costTotal === 315, JSON.stringify(ok.body?.totals));
const fill = res(); await handleAdminOrder({ method: 'POST', headers: {}, body: { action: 'cost', lines: [line({ cost: undefined, price: { kind: 'price', unit: 170 } }), line({ uid: 'o1', cost: { unit: 50 } })] } }, fill, { isAdmin: async () => true, costLine: async () => ({ unit: 100, checked: true }) });
check('fill-in costs: only lines with no cost get one, prices stay, the markup is recorded, totals follow', fill.code === 200 && fill.body.filled === 1 && fill.body.lines[0].cost.unit === 100 && fill.body.lines[0].cost.backfilled && fill.body.lines[0].price.unit === 170 && fill.body.lines[0].markup === 1.7 && fill.body.lines[1].cost.unit === 50 && fill.body.totals.costTotal === 150, JSON.stringify(fill.body?.totals));
const sheet = res(); await handleAdminOrder({ method: 'POST', headers: {}, body: { action: 'sheet', customer: { name: 'A', email: 'a@example.com' }, lines: [line()], notes: '' } }, sheet, { isAdmin: async () => true });
check('the order sheet comes back as an .xlsx (base64, zip header)', sheet.code === 200 && Buffer.from(sheet.body.base64, 'base64').subarray(0, 2).toString() === 'PK');

const v1 = { customer: { name: 'Ann', email: 'a@x.com' }, notes: 'hi', lines: [line(), line({ uid: 'o1', roomLabel: 'Hall' })] };
const v2 = { customer: { name: 'Ann B', email: 'a@x.com' }, notes: 'hi', lines: [line({ width: 42, internalPicks: [{ code: 'YS2' }], price: { kind: 'price', unit: 210 } }), line({ uid: 'n1', roomLabel: 'Office' })] };
const d = diffVersions(v1, v2);
check('diff: the changed item lists size, color and price; the new item is "added"; the dropped one is "removed"; the name change is listed',
  /size was 40/.test(d.lines.get('o0').changes.join()) && /color was YS1/.test(d.lines.get('o0').changes.join()) && /price was \$200/.test(d.lines.get('o0').changes.join())
  && d.lines.get('n1').added && d.removed.length === 1 && d.removed[0].roomLabel === 'Hall' && /Name was Ann/.test(d.customer.join()) && !d.notes, JSON.stringify([...d.lines]));

const orig = ORIGINAL({ created_at: '2026-12-01', customer: {}, total: 10, lines: [line({ uid: undefined, remote: { name: '1 Channel' } }), line({ uid: undefined, accessory: true })], qty_overrides: { 1: 0 }, remote_overrides: { 0: 'ch6' } });
check('Version 1 carries the old remote and accessory-quantity changes (an accessory set to 0 drops out) and numbers its lines o0, o1', orig.version === 1 && orig.lines.length === 1 && orig.lines[0].uid === 'o0' && orig.lines[0].remoteOverride === 'ch6');

if (bad) { console.log(`\n${bad} failed`); process.exit(1); }
console.log('\nall passed');
