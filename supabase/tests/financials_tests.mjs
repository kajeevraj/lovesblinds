// No network: the money of an order and of a set of orders (src/admin/financials/calc.js).
import { orderMoney, summarize, byMonth, byProductLine, rangeFor, inRange, toCsv } from '../../src/admin/financials/calc.js';
let bad = 0;
const check = (n, ok, d = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? `\n      ${d}` : ''}`); };
const near = (a, b) => Math.abs(a - b) < 0.006;
const L = (o = {}) => ({ qty: 1, category: 'roller', productName: 'Roller Shades', price: { kind: 'price', unit: 170 }, cost: { unit: 100 }, ...o });
const O = (o = {}) => ({ id: 'x', created_at: '2026-11-15T12:00:00Z', status: 'confirmed', customer: { name: 'A' }, lines: [L({ qty: 2 }), L({ category: 'zebra', productName: 'Zebra Shades', price: { kind: 'price', unit: 85 }, cost: { unit: 50 } })], total: 425, ...o });

const m = orderMoney(O());
check('no final price: revenue is the estimate, cost is the saved supplier cost, 1.7× markup, 41.2% margin', m.revenue === 425 && m.cost === 250 && near(m.markup, 1.7) && near(m.margin, 175 / 425) && !m.isFinal && m.discount === 0, JSON.stringify(m));
const f = orderMoney(O({ final_price: 400, shipping_charged: 30, shipping_cost: 20, tax: 28, supplier_cost: 260, paid_amount: 200 }));
check('final price, shipping, tax and supplier invoice: profit = 400 + 30 - 260 - 20 = 150; discount 25; owed 400+30+28-200 = 258', f.revenue === 400 && f.profit === 150 && f.discount === 25 && f.outstanding === 258 && near(f.margin, 150 / 430) && near(f.markup, 400 / 260), JSON.stringify(f));
check('revenue and cost are shared out per product line in proportion', near(f.byLine.roller.revenue, 400 * 340 / 425) && near(f.byLine.zebra.revenue, 400 * 85 / 425) && near(f.byLine.roller.cost, 260 * 200 / 250) && f.byLine.roller.units === 2);
const noCost = orderMoney(O({ lines: [{ qty: 1, price: { kind: 'price', unit: 100 } }], total: 100 }));
check('an order without any saved cost has no profit, margin or markup', noCost.cost === null && noCost.profit === null && noCost.margin === null);
const v2 = orderMoney(O(), { total: 500, cost_total: 300, lines: O().lines, customer: { name: 'A2' } });
check('an edited order uses its current version', v2.revenue === 500 && v2.cost === 300 && v2.name === 'A2');
const cancelled = orderMoney(O({ status: 'cancelled' })), fresh = orderMoney(O({ status: 'new' }));
check('only confirmed, ordered and shipped count', !cancelled.counted && !fresh.counted && m.counted);

const s = summarize([m, f, noCost]);
check('summary: revenue adds up, margin and markup use only orders with a cost', s.revenue === 925 && s.withCost === 2 && near(s.profit, 175 + 150) && near(s.margin, 325 / (425 + 430)) && near(s.markup, (425 + 400) / 510) && s.estimates === 2, JSON.stringify(s));
const months = byMonth([orderMoney(O({ created_at: '2026-09-02T12:00:00Z' })), orderMoney(O({ created_at: '2026-11-20T12:00:00Z' }))]);
check('by month includes empty months between', months.map((x) => x.key).join() === '2026-09,2026-10,2026-11' && months[1].orders === 0);
const lines = byProductLine([m, f]);
check('by product line sorts by revenue, roller first', lines[0].key === 'roller' && near(lines[0].revenue, 340 + 320));
const now = new Date(2026, 11, 8);
check('ranges: this month, last month, last year', rangeFor('this-month', now)[0].getMonth() === 11 && rangeFor('last-month', now)[0].getMonth() === 10 && rangeFor('last-year', now)[0].getFullYear() === 2025 && inRange('2026-11-15T12:00:00Z', rangeFor('last-month', now)) && !inRange('2026-12-02T12:00:00Z', rangeFor('last-month', now)));
const csv = toCsv([orderMoney(O({ customer: { name: 'Lee, "Bo"' } }))]);
check('CSV quotes commas and quotes', csv.split('\n')[1].includes('"Lee, ""Bo"""') && csv.split('\n')[0].startsWith('Date,Customer'));

if (bad) { console.log(`\n${bad} failed`); process.exit(1); }
console.log('\nall passed');
