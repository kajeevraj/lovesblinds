// The money of each order and of a set of orders, for the Financials screen. Pure code (tested offline).
//
// Revenue is what the customer pays for the products: the agreed final price when we recorded one, else the estimate of the order's
// current version. Shipping charged adds to revenue; tax is passed on and is not revenue. Cost is the supplier's invoice when we
// recorded one, else the supplier cost saved with the order (price list); shipping we pay adds to cost.
// Counted orders: confirmed, ordered and shipped (an order that is new is not agreed yet; a cancelled one never happened).
export const COUNTED = ['confirmed', 'ordered', 'shipped'];
const n = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
const r2 = (v) => Math.round(v * 100) / 100;
const qtyOf = (l) => Math.max(1, Number(l.qty) || 1);

export function orderMoney(order, version) {
  const v = version || order;
  const lines = v.lines || [];
  const gross = n(v.total) || 0;
  const promo = Math.min(n(order.discount) || 0, gross);          // a promo code the customer used at checkout (a fixed amount, kept when an admin edits the order)
  const estimate = gross - promo;
  const final = n(order.final_price);
  const revenue = final ?? estimate;
  let listCost = n(v.cost_total);
  if (listCost == null) {
    let c = 0, any = false;
    for (const l of lines) if (l.cost?.unit != null) { c += l.cost.unit * qtyOf(l); any = true; }
    listCost = any ? r2(c) : null;
  }
  const cost = n(order.supplier_cost) ?? listCost;
  const shipping = n(order.shipping_charged) || 0, shipCost = n(order.shipping_cost) || 0, tax = n(order.tax) || 0;
  const costKnown = cost != null;
  const profit = costKnown ? r2(revenue + shipping - cost - shipCost) : null;
  const paid = n(order.paid_amount) || 0;
  // revenue and cost per product line, shared out in proportion to each line's estimate / list cost
  const byLine = {};
  const estOf = (l) => (l.price?.kind === 'price' ? l.price.unit * qtyOf(l) : 0);
  const estSum = lines.reduce((s, l) => s + estOf(l), 0);
  const costSum = lines.reduce((s, l) => s + (l.cost?.unit != null ? l.cost.unit * qtyOf(l) : 0), 0);
  for (const l of lines) {
    const key = l.accessory ? 'accessory' : (l.selection?.section === 'dream-curtains' ? 'dream-curtains' : (l.category || 'other'));
    const b = (byLine[key] ||= { name: l.accessory ? 'Accessories' : (l.selection?.section === 'dream-curtains' ? 'Dream Curtains' : (l.productName || key)), revenue: 0, cost: 0, units: 0 });
    b.units += qtyOf(l);
    b.revenue += estSum > 0 ? (estOf(l) / estSum) * revenue : (lines.length ? revenue / lines.length : 0);
    if (costKnown && costSum > 0) b.cost += ((l.cost?.unit != null ? l.cost.unit * qtyOf(l) : 0) / costSum) * cost;
  }
  return {
    id: order.id, created_at: order.created_at, name: v.customer?.name || order.customer?.name || '', status: order.status,
    counted: COUNTED.includes(order.status), isFinal: final != null, estimate, revenue: r2(revenue), shipping, shipCost, tax,
    promoCode: order.promo_code || null, promo: r2(promo),
    discount: r2(promo + (final != null && estimate > final ? estimate - final : 0)),
    cost: costKnown ? r2(cost) : null, costKnown, profit,
    margin: costKnown && revenue + shipping > 0 ? profit / (revenue + shipping) : null,
    markup: costKnown && cost > 0 ? revenue / cost : null,
    paid, outstanding: r2(Math.max(0, revenue + shipping + tax - paid)), byLine,
  };
}

// Totals of a list of orderMoney() results. Margin and markup use only the orders whose cost we know.
export function summarize(list) {
  const t = { orders: list.length, revenue: 0, shipping: 0, tax: 0, discount: 0, cost: 0, shipCost: 0, profit: 0, paid: 0, outstanding: 0, withCost: 0, revenueWithCost: 0, productCostWithCost: 0, productRevenueWithCost: 0, estimates: 0 };
  for (const m of list) {
    t.revenue += m.revenue; t.shipping += m.shipping; t.tax += m.tax; t.discount += m.discount; t.paid += m.paid; t.outstanding += m.outstanding;
    if (!m.isFinal) t.estimates += 1;
    if (m.costKnown) {
      t.withCost += 1; t.cost += m.cost; t.shipCost += m.shipCost; t.profit += m.profit;
      t.revenueWithCost += m.revenue + m.shipping; t.productCostWithCost += m.cost; t.productRevenueWithCost += m.revenue;
    }
  }
  for (const k of Object.keys(t)) if (typeof t[k] === 'number') t[k] = r2(t[k]);
  t.margin = t.revenueWithCost > 0 ? t.profit / t.revenueWithCost : null;
  t.markup = t.productCostWithCost > 0 ? t.productRevenueWithCost / t.productCostWithCost : null;
  t.average = t.orders ? r2((t.revenue + t.shipping) / t.orders) : 0;
  return t;
}

export const monthKey = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
export const monthLabel = (key) => { const [y, m] = key.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); };

// Every month from the first to the last order in the list (months with no orders included), oldest first.
export function byMonth(list) {
  if (!list.length) return [];
  const keys = list.map((m) => monthKey(m.created_at)).sort();
  const out = [];
  let [y, mo] = keys[0].split('-').map(Number);
  const last = keys.at(-1);
  for (;;) {
    const k = `${y}-${String(mo).padStart(2, '0')}`;
    out.push({ key: k, label: monthLabel(k), ...summarize(list.filter((m) => monthKey(m.created_at) === k)) });
    if (k === last || out.length > 240) break;
    mo += 1; if (mo > 12) { mo = 1; y += 1; }
  }
  return out;
}

export function byProductLine(list) {
  const out = {};
  for (const m of list) {
    for (const [k, b] of Object.entries(m.byLine)) {
      const o = (out[k] ||= { key: k, name: b.name, revenue: 0, cost: 0, units: 0, costRevenue: 0 });
      o.revenue += b.revenue; o.units += b.units;
      if (m.costKnown) { o.cost += b.cost; o.costRevenue += b.revenue; }
    }
  }
  return Object.values(out).map((o) => ({ ...o, revenue: r2(o.revenue), cost: r2(o.cost), margin: o.costRevenue > 0 ? (o.costRevenue - o.cost) / o.costRevenue : null, markup: o.cost > 0 ? o.costRevenue / o.cost : null }))
    .sort((a, b) => b.revenue - a.revenue);
}

// The date ranges the screen offers. Returns [from, to) as Date objects (null = open).
export function rangeFor(id, now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth();
  switch (id) {
    case 'this-month': return [new Date(y, m, 1), null];
    case 'last-month': return [new Date(y, m - 1, 1), new Date(y, m, 1)];
    case 'last-30': return [new Date(now.getTime() - 30 * 86400000), null];
    case 'last-90': return [new Date(now.getTime() - 90 * 86400000), null];
    case 'this-year': return [new Date(y, 0, 1), null];
    case 'last-year': return [new Date(y - 1, 0, 1), new Date(y, 0, 1)];
    default: return [null, null];
  }
}
export const inRange = (iso, [from, to]) => { const t = new Date(iso).getTime(); return (!from || t >= from.getTime()) && (!to || t < to.getTime()); };

const csvCell = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function toCsv(list) {
  const head = ['Date', 'Customer', 'Status', 'Estimate', 'Final price', 'Discount', 'Shipping charged', 'Tax', 'Supplier cost', 'Shipping cost', 'Profit', 'Margin %', 'Markup', 'Paid', 'Outstanding'];
  const rows = list.map((m) => [m.created_at.slice(0, 10), m.name, m.status, m.estimate, m.isFinal ? m.revenue : '', m.discount || '', m.shipping || '', m.tax || '', m.cost ?? '', m.shipCost || '', m.profit ?? '',
    m.margin != null ? (m.margin * 100).toFixed(1) : '', m.markup != null ? m.markup.toFixed(2) : '', m.paid || '', m.outstanding]);
  return [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
}
