// No network: promo codes. The server helpers (api/_promo.js), the Apply endpoint (api/promo.js), how the order endpoint applies a code
// and stores it (api/quote.js), the admin form (src/admin/promos/promo.js) and what a code does to Financials (calc.js).
import { normalizeCode, validCode, amountsFor, reasonText, evaluatePromo, redeemPromo } from '../../api/_promo.js';
import { handlePromo } from '../../api/promo.js';
import { storeSentOrder, internalEmailHtml, customerEmailHtml } from '../../api/quote.js';
import { rowFromForm, formFromRow, blankForm, statusOf, offerText, appliesText, randomCode } from '../../src/admin/promos/promo.js';
import { orderMoney } from '../../src/admin/financials/calc.js';
let bad = 0;
const check = (n, ok, d = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? `\n      ${d}` : ''}`); };
const env = { SUPABASE_URL: 'http://db', SUPABASE_SERVICE_ROLE_KEY: 'k' };
const L = (o = {}) => ({ category: 'roller', qty: 2, estimate: { kind: 'price', unit: 100 }, ...o });

check('codes are upper-cased with spaces removed; only letters, numbers, - and _ (3 to 30)', normalizeCode(' spring 10 ') === 'SPRING10' && validCode('SPRING-10') && !validCode('AB') && !validCode('A B') && !validCode("X'; drop"));
const am = amountsFor([L(), L({ category: 'zebra', qty: 1, estimate: { kind: 'price', unit: 85 } }), L({ category: 'drapery', selection: { section: 'dream-curtains' }, estimate: { kind: 'price', unit: 50 }, qty: 1 }), { accessory: 'zigbee-hub', qty: 1, estimate: { kind: 'price', unit: 35 } }, L({ estimate: { kind: 'email', unit: null } })]);
check('estimates per product line: dream curtains separate, the hub and by-email items never count', am.roller === 200 && am.zebra === 85 && am['dream-curtains'] === 50 && Object.keys(am).length === 3, JSON.stringify(am));
check('the server prices win over the browser estimate when a line has both', amountsFor([{ category: 'roller', qty: 1, price: { kind: 'price', unit: 70 }, estimate: { kind: 'price', unit: 1 } }]).roller === 70);
check('reasons are written for a customer', /used up/.test(reasonText({ reason: 'used_up' }, 'X')) && /at least \$500/.test(reasonText({ reason: 'min_order', min_order: 500 }, 'X')) && /Roller Shades, Zebra Shades/.test(reasonText({ reason: 'no_lines', lines: ['roller', 'zebra'] }, 'X')) && /already been used/.test(reasonText({ reason: 'already_used' }, 'X')));

let sent = null;
const rpc = (answer) => async (u, o) => { sent = { u: String(u), body: JSON.parse(o.body) }; return { ok: true, json: async () => answer }; };
const ev = await evaluatePromo('SAVE10', 'ada@example.com', [L()], env, rpc({ ok: true, id: 'i', code: 'SAVE10', kind: 'percent', value: 10, discount: 20 }));
check('evaluatePromo asks the database with a hash of the email (never the address) and the amounts per line', ev.ok && ev.discount === 20 && sent.u.endsWith('/rpc/promo_evaluate') && sent.body.p_amounts.roller === 200 && !JSON.stringify(sent.body).includes('ada@') && /^[0-9a-f]{24}$/.test(sent.body.p_email_hash), JSON.stringify(sent.body));
check('a database failure is "error", never a free discount', (await evaluatePromo('X', null, [L()], env, async () => { throw new Error('down'); })).reason === 'error' && (await evaluatePromo('X', null, [L()], {}, fetch)).reason === 'error');

const res = () => { const o = { code: 0, body: null }; o.status = (c) => { o.code = c; return o; }; o.json = (b) => { o.body = b; return o; }; return o; };
const noLimit = async () => ({ limited: false });
const call = async (body, deps = {}) => { const r = res(); await handlePromo({ method: 'POST', headers: {}, body }, r, { env, rateLimit: noLimit, ...deps }); return r; };
let r = await call({ code: 'save10', lines: [L()] }, { evaluatePromo: async (c, e, l) => ({ ok: true, code: c, kind: 'percent', value: 10, discount: 20, description: null }) });
check('Apply: a good code answers the discount', r.code === 200 && r.body.ok && r.body.discount === 20 && r.body.code === 'SAVE10');
r = await call({ code: 'nope', lines: [L()] }, { evaluatePromo: async () => ({ ok: false, reason: 'unknown' }) });
check('Apply: an unknown code answers a friendly message (not an error status)', r.code === 200 && !r.body.ok && /not a promo code we know/.test(r.body.message));
r = await call({ code: '', lines: [L()] }); check('Apply: an empty code asks for one', !r.body.ok && /Enter a promo code/.test(r.body.message));
r = await call({ code: "x'; --", lines: [L()] }); check('Apply: a code with odd characters is refused before the database', !r.body.ok);
r = await call({ code: 'SAVE10', lines: [] }); check('Apply: an empty cart is refused', !r.body.ok && /cart/.test(r.body.message));
r = await call({ code: 'SAVE10', lines: [L()] }, { rateLimit: async () => ({ limited: true }) }); check('Apply: guessing is slowed down (429)', r.code === 429);

const posts = [];
const store = (failFirst) => async (u, o) => { const b = JSON.parse(o.body); posts.push(b); if (failFirst && posts.length === 1) return { ok: false, status: 400 }; return { ok: true, status: 201, json: async () => [{ id: 'order-1' }] }; };
const base = { customer: { name: 'A', email: 'a@x.com' }, lines: [L()], notes: '', customerCopy: true };
let id = await storeSentOrder({ ...base, totals: { total: 200, byEmail: 0, promoCode: 'SAVE10', discount: 20 } }, env, store(false));
check('a stored order carries its code and discount, and its total stays the full estimate; its id comes back', id === 'order-1' && posts[0].promo_code === 'SAVE10' && posts[0].discount === 20 && posts[0].total === 200);
posts.length = 0; id = await storeSentOrder({ ...base, totals: { total: 200, byEmail: 0, promoCode: 'SAVE10', discount: 20 } }, env, store(true));
check('before migration 37 the order is stored without the promo columns instead of being lost', posts.length === 2 && !('promo_code' in posts[1]) && id === 'order-1');
posts.length = 0; await storeSentOrder({ ...base, totals: { total: 200, byEmail: 0 } }, env, store(false));
check('an order with no code has no promo columns', !('promo_code' in posts[0]));

const t = { total: 200, byEmail: 0, promoCode: 'SAVE10', discount: 20 };
const ih = internalEmailHtml({ name: 'A', email: 'a@x.com' }, [], '', t), ch = customerEmailHtml({ name: 'A', email: 'a@x.com' }, [], '', t);
check('both emails show the subtotal, the code and the discounted total', /Subtotal: \$200/.test(ih) && /SAVE10<\/strong>: −\$20/.test(ih) && /Estimated total: \$180/.test(ih) && /Estimated total: \$180/.test(ch) && /SAVE10/.test(ch));
check('a code that did not apply is flagged in our email only', /entered but did not apply/.test(internalEmailHtml({ name: 'A', email: 'a@x.com' }, [], '', { total: 200, byEmail: 0, promoCode: 'OLD', discount: 0 })) && !/did not apply/.test(customerEmailHtml({ name: 'A', email: 'a@x.com' }, [], '', { total: 200, byEmail: 0, promoCode: 'OLD', discount: 0 })));
const redeem = []; await redeemPromo({ id: 'cid', discount: 20 }, 'order-1', 'A@x.com', env, async (u, o) => { redeem.push(JSON.parse(o.body)); return { ok: true }; });
check('a redemption stores the code id, order, a hash of the email and the discount', redeem[0].code_id === 'cid' && redeem[0].order_id === 'order-1' && redeem[0].discount === 20 && !JSON.stringify(redeem[0]).includes('x.com'));

// admin form
const f = { ...blankForm(), code: ' summer 20', kind: 'percent', value: '20', ends_at: '2026-12-31', min_order: '300', lines: ['roller', 'zebra'], max_uses: '50' };
const row = rowFromForm(f).row;
check('the form becomes a row: code cleaned, last day runs to the end of the day, lines kept', row.code === 'SUMMER20' && row.value === 20 && row.min_order === 300 && row.max_uses === 50 && row.max_uses_per_customer === 1 && row.lines.join() === 'roller,zebra' && new Date(row.ends_at).getHours() === 23 && row.starts_at === null, JSON.stringify(row));
check('bad forms are refused: 120%, no value, a one-letter code, end before start, 0 uses', !!rowFromForm({ ...f, value: '120' }).error && !!rowFromForm({ ...f, value: '' }).error && !!rowFromForm({ ...f, code: 'A' }).error && !!rowFromForm({ ...f, starts_at: '2026-12-31', ends_at: '2026-12-01' }).error && !!rowFromForm({ ...f, max_uses: '0' }).error);
check('dollars off may exceed 100; empty limits are no limits', rowFromForm({ ...blankForm(), code: 'FIFTY', kind: 'amount', value: '150', max_uses_per_customer: '' }).row.max_uses_per_customer === null);
check('a saved row fills the form back in', formFromRow({ ...row, id: 'x' }).ends_at === '2026-12-31' && formFromRow({ ...row }).lines.length === 2 && formFromRow(row).max_uses === '50');
const now = new Date('2026-12-08T12:00:00Z').getTime();
check('status: active, off, scheduled, ended, used up', statusOf({ active: true }, 0, now) === 'active' && statusOf({ active: false }, 0, now) === 'off' && statusOf({ active: true, starts_at: '2026-12-20T00:00:00Z' }, 0, now) === 'scheduled' && statusOf({ active: true, ends_at: '2026-12-01T00:00:00Z' }, 0, now) === 'ended' && statusOf({ active: true, max_uses: 5 }, 5, now) === 'used_up');
check('offer and applies text', offerText({ kind: 'percent', value: 15 }) === '15% off' && offerText({ kind: 'amount', value: 50 }) === '$50 off' && appliesText({ lines: null }) === 'Everything' && appliesText({ lines: ['roller', 'dream-curtains'] }) === 'Roller Shades, Dream Curtains');
const seq = [0, 0.5, 0.99, 0.2, 0.7]; let i = 0; check('"Make one" gives LOVE- plus five easy characters', /^LOVE-[A-HJ-NP-Z2-9]{5}$/.test(randomCode('LOVE', () => seq[i++ % 5])) && /^LOVE-[A-HJ-NP-Z2-9]{5}$/.test(randomCode()));

// financials: the code is a discount, revenue is after it
const m = orderMoney({ id: 'o', created_at: '2026-12-01T00:00:00Z', status: 'confirmed', customer: { name: 'A' }, total: 400, promo_code: 'SAVE10', discount: 40, lines: [{ qty: 4, category: 'roller', price: { kind: 'price', unit: 100 }, cost: { unit: 60 } }] });
check('Financials: revenue is the estimate minus the promo discount; the discount is counted; profit follows', m.revenue === 360 && m.discount === 40 && m.promo === 40 && m.promoCode === 'SAVE10' && m.profit === 120, JSON.stringify(m));
const m2 = orderMoney({ id: 'o', created_at: '2026-12-01T00:00:00Z', status: 'confirmed', customer: { name: 'A' }, total: 400, discount: 40, final_price: 330, lines: [{ qty: 4, category: 'roller', price: { kind: 'price', unit: 100 }, cost: { unit: 60 } }] });
check('Financials: an agreed price after a code adds the extra cut to the discount', m2.revenue === 330 && m2.discount === 70);

if (bad) { console.log(`\n${bad} failed`); process.exit(1); }
console.log('\nall passed');
