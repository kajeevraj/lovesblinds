// Wording for the Activity screen, from audit_log rows (migration 4 and 38). Pure code, tested offline.
const SKIP = new Set(['updated_at', 'created_at', 'lines', 'customer', 'current_version', 'remote_overrides', 'qty_overrides']);
export const TABLES = {
  sent_orders: 'Order', order_versions: 'Order edit', promo_codes: 'Promo code', suppliers: 'Supplier',
  swatches: 'Color', fabrics: 'Price group', swatch_links: 'Color link',
};
export const tableLabel = (t) => TABLES[t] || t.replace(/_/g, ' ');
const short = (v) => {
  if (v === null || v === undefined || v === '') return 'empty';
  if (typeof v === 'boolean') return v ? 'yes' : 'no';
  if (typeof v === 'object') return 'changed';
  const s = String(v); return s.length > 40 ? `${s.slice(0, 37)}…` : s;
};
// What the row is about, in words: the customer for an order, the code for a promo code, the name for a supplier or color.
export function subject(e) {
  const r = e.new_row || e.old_row || {};
  if (e.table_name === 'promo_codes') return r.code || '';
  if (e.table_name === 'suppliers') return r.name || '';
  if (e.table_name === 'sent_orders' || e.table_name === 'order_versions') return r.customer?.name || '';
  return r.display_name || r.name || r.supplier_code || '';
}
export function describe(e) {
  const o = e.old_row || {}, n = e.new_row || {};
  if (e.table_name === 'order_versions') return `Saved version ${n.version}${n.reason ? `: ${n.reason}` : ''}`;
  if (e.action === 'INSERT') return 'Created';
  if (e.action === 'DELETE') return 'Deleted';
  const parts = Object.keys(n).filter((k) => !SKIP.has(k) && JSON.stringify(o[k]) !== JSON.stringify(n[k])).map((k) => {
    if (k === 'active') return n[k] ? 'Turned on' : 'Turned off';
    if (k === 'status') return `Status: ${short(o[k])} → ${short(n[k])}`;
    const label = k.replace(/_/g, ' ');
    return typeof n[k] === 'object' && n[k] !== null ? `${label} changed` : `${label}: ${short(o[k])} → ${short(n[k])}`;
  });
  return parts.length ? parts.join('; ') : 'Saved';
}
// Where clicking an entry should go: [section, id] or null.
export function target(e) {
  if (e.table_name === 'sent_orders') return ['orders', e.row_id];
  if (e.table_name === 'order_versions') return ['orders', (e.new_row || {}).order_id];
  if (e.table_name === 'promo_codes') return ['promos', ''];
  if (e.table_name === 'suppliers') return ['suppliers', ''];
  return null;
}
export const FILTERS = [
  { id: 'all', label: 'Everything', tables: null },
  { id: 'orders', label: 'Orders', tables: ['sent_orders', 'order_versions'] },
  { id: 'promos', label: 'Promo codes', tables: ['promo_codes'] },
  { id: 'suppliers', label: 'Suppliers', tables: ['suppliers'] },
  { id: 'catalog', label: 'Catalog', tables: ['swatches', 'fabrics', 'swatch_links'] },
];
