import { orderMoney, COUNTED } from '../financials/calc.js';

// Customers are not a table of their own: they are the people on the orders (matched by email, lower-cased). Pure code, tested offline.
export const emailKey = (c) => String(c?.email || '').trim().toLowerCase();

// orders: sent_orders rows (newest version already folded in by `view`, if given). Returns customers, most recent first.
export function groupCustomers(orders, view = (o) => o) {
  const map = new Map();
  for (const o of orders || []) {
    const v = view(o); const c = v.customer || o.customer || {};
    const key = emailKey(c) || `no-email:${o.id}`;
    const m = orderMoney(o, v);
    let g = map.get(key);
    if (!g) { g = { key, email: emailKey(c), name: c.name || '', phone: c.phone || '', orders: [], count: 0, spent: 0, outstanding: 0, first: o.created_at, last: o.created_at }; map.set(key, g); }
    g.orders.push(o); g.count += 1;
    if (o.status !== 'cancelled') { g.spent += COUNTED.includes(o.status) ? m.revenue + m.shipping : 0; g.outstanding += COUNTED.includes(o.status) ? m.outstanding : 0; }
    if (new Date(o.created_at) > new Date(g.last)) { g.last = o.created_at; if (c.name) g.name = c.name; if (c.phone) g.phone = c.phone; }
    if (new Date(o.created_at) < new Date(g.first)) g.first = o.created_at;
  }
  const list = [...map.values()];
  for (const g of list) { g.spent = Math.round(g.spent * 100) / 100; g.outstanding = Math.round(g.outstanding * 100) / 100; }
  return list.sort((a, b) => new Date(b.last) - new Date(a.last));
}
export const matchesCustomer = (g, q) => {
  const needle = String(q || '').trim().toLowerCase();
  return !needle || `${g.name} ${g.email} ${g.phone}`.toLowerCase().includes(needle);
};
