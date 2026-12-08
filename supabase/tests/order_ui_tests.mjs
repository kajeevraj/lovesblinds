// No network: how an order line reads (lineDetails), what an admin can change on it (options.js), and the emails built from both.
import { lineDetails } from '../../src/lib/lineDetails.js';
import { optionFields, changeOption } from '../../src/admin/orders/options.js';
import { lineListHtml } from '../../api/quote.js';
import { orderMoney } from '../../src/admin/financials/calc.js';
let bad = 0;
const check = (n, ok, d = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? `\n      ${d}` : ''}`); };
const roller = () => ({ category: 'roller', productName: 'Roller Shades', qty: 2, width: 40, length: 64, mechId: 'zero-gravity', mechName: 'Zero gravity', mountId: 'inside', roomLabel: 'Den <1>', price: { kind: 'price', unit: 100 }, cost: { unit: 60 },
  internalPicks: [{ collection: 'Taurus', supplierColor: 'Cream Beige' }, { collection: 'UrbanChic', supplierColor: 'Off-white' }],
  selection: { lineId: 'roller', mode: 'double-stack', cover: 'wrapped', extras: { barColor: 'pearl-white', bottomWrap: 'wrapped', rollDir: 'standard' }, picks: [{ role: 'Front shade', family: 'solar', displayName: 'Cream Beige', code: 'MLH064' }, { role: 'Back shade', family: 'blackout', displayName: 'Off White', code: 'YB203810' }] } });

const d = lineDetails(roller(), { internal: true });
check('the title names the line and the mode', d.title === 'Roller Shades, Double-stack');
check('each option is its own row: both shades, cassette, bottom bar, bottom rail, roll direction, control, mount', ['Front shade', 'Back shade', 'Cassette', 'Bottom bar', 'Bottom rail', 'Roll direction', 'Control', 'Mount'].every((k, i) => d.rows[i]?.label === k), d.rows.map((r) => r.label).join(', '));
check('internal rows carry the supplier collection and color; customer rows never do', d.rows[0].note.includes('Taurus Cream Beige') && !JSON.stringify(lineDetails(roller()).rows).match(/Taurus|UrbanChic/));
check('a line with no saved selection (the Zigbee hub) has a title and no rows', lineDetails({ productName: 'Zigbee hub' }).rows.length === 0 && lineDetails({ productName: 'Zigbee hub' }).title === 'Zigbee hub');

const f = optionFields(roller());
check('a double-stack roller offers lift, mount, cassette, bottom bar, roll direction and bottom rail (no chain, no 2-in-1)', ['movement', 'mount', 'cover', 'barColor', 'rollDir', 'bottomWrap'].every((k) => f.some((x) => x.key === k)) && !f.find((x) => x.key === 'movement').options.some((o) => ['chain', 'two-in-one'].includes(o.id)), f.map((x) => x.key).join(','));
let l = roller();
let p = changeOption(l, 'barColor', 'night-black'); l = { ...l, ...p };
check('changing the bottom bar color changes only that choice', l.selection.extras.barColor === 'night-black' && l.selection.extras.rollDir === 'standard' && lineDetails(l).rows.find((r) => r.label === 'Bottom bar').value === 'Night Black');
p = changeOption(l, 'movement', 'motorized'); l = { ...l, ...p };
check('switching to a motor sets the code and the name (battery, app + remote, right side)', l.mechId === 'motorized.battery.app-remote' && /^Motorized, battery, App \+ Remote/.test(l.mechName), `${l.mechId} | ${l.mechName}`);
p = changeOption(l, 'solar', 'yes'); l = { ...l, ...p };
check('a solar panel and the left side are added to the code', l.mechId === 'motorized.battery.app-remote.solar' && /solar panel/.test(l.mechName) && changeOption(l, 'side', 'left').mechId.endsWith('.left'));
p = changeOption(l, 'cover', 'none'); l = { ...l, ...p };
check('cassette wrap is saved on the selection', l.selection.cover === 'none' && lineDetails(l).rows.find((r) => r.label === 'Cassette').value === 'Not wrapped in fabric');
p = changeOption(l, 'mount', 'outside');
check('mount changes the mount', p.mountId === 'outside');
const cell = { category: 'cellular', mechId: 'chain', mountId: 'inside', selection: { lineId: 'cellular', type: 'standard', extras: { chainColor: 'white', headColor: 'pearl-white' }, picks: [] } };
const cp = changeOption(cell, 'cordType', 'cord-loop');
check('cellular: a cord loop swaps the chain color for a cord color; the type can change', cp.selection.extras.cordType === 'cord-loop' && cp.selection.extras.cordColor && !cp.selection.extras.chainColor && changeOption(cell, 'type', 'day-night').selection.type === 'day-night');
check('moving a chain blind to zero gravity drops the chain choices', !('chainColor' in changeOption(cell, 'movement', 'zero-gravity').selection.extras));
check('a line with no selection has no option fields', optionFields({ productName: 'Zigbee hub' }).length === 0);

const html = lineListHtml([roller()], true), cust = lineListHtml([roller()], false);
check('the email shows one block per item with a row per option, not one long line', /1\. Roller Shades, Double-stack/.test(html) && /Bottom bar<\/td><td[^>]*>Pearl White/.test(html) && !/ · Front shade/.test(html) && !/<li>/.test(html));
check('our email shows supplier collection and our cost; the customer email never does', /Taurus Cream Beige/.test(html) && /Our cost/.test(html) && !/Taurus|UrbanChic|Our cost/.test(cust));
check('rooms are escaped in the email', /Den &lt;1&gt;/.test(html) && !/Den <1>/.test(html));

// the Money card's maths for one order: price list, then an agreed price, shipping and a supplier invoice
const o = { total: 556, final_price: 520, shipping_charged: 40, shipping_cost: 28, supplier_cost: null, paid_amount: 280, status: 'confirmed' };
const m = orderMoney(o, { total: 556, cost_total: 327.04, lines: [] });
check('profit = agreed price + shipping charged - cost - shipping paid; margin is over what they pay; markup is price over cost', Math.abs(m.profit - (520 + 40 - 327.04 - 28)) < 0.01 && Math.abs(m.margin - m.profit / 560) < 1e-9 && Math.abs(m.markup - 520 / 327.04) < 1e-9 && m.outstanding === 280, JSON.stringify([m.profit, m.margin, m.markup, m.outstanding]));
console.log(bad ? `\n${bad} FAILED` : '\nall passed'); process.exit(bad ? 1 : 0);
