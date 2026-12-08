// No network: Customers (grouped from orders), Suppliers (form rules) and Activity (wording of the audit log).
import { groupCustomers, matchesCustomer, emailKey } from '../../src/admin/customers/customers.js';
import { supplierRow, blankSupplier } from '../../src/admin/suppliers/suppliers.js';
import { describe, subject, target, tableLabel } from '../../src/admin/activity/activity.js';
let bad = 0;
const check = (n, ok, d = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? `\n      ${d}` : ''}`); };
const O = (id, email, status, total, at, extra = {}) => ({ id, created_at: at, status, total, lines: [], customer: { name: email.split('@')[0], email, phone: '555' }, ...extra });
const orders = [O('a', 'Ada@Example.com', 'shipped', 400, '2026-12-01T10:00:00Z'), O('b', 'ada@example.com ', 'new', 200, '2026-12-05T10:00:00Z'), O('c', 'bo@example.com', 'cancelled', 300, '2026-12-03T10:00:00Z'), O('d', 'bo@example.com', 'confirmed', 100, '2026-12-02T10:00:00Z', { paid_amount: 40 })];
const g = groupCustomers(orders);
check('customers are matched by email, ignoring case and spaces; most recent first', g.length === 2 && g[0].email === 'ada@example.com' && g[0].count === 2 && g[1].count === 2, JSON.stringify(g.map((x) => [x.email, x.count])));
check('spent counts confirmed, ordered and shipped orders only (not new or cancelled)', g[0].spent === 400 && g[1].spent === 100, JSON.stringify(g.map((x) => x.spent)));
check('owing is what is left unpaid on counted orders', g[1].outstanding === 60 && g[0].outstanding === 400, JSON.stringify(g.map((x) => x.outstanding)));
check('first and last order dates', g[0].first.startsWith('2026-12-01') && g[0].last.startsWith('2026-12-05'));
check('an order with no email stays its own customer', groupCustomers([O('x', 'a@b.co', 'new', 1, '2026-12-01T00:00:00Z'), { id: 'y', created_at: '2026-12-02T00:00:00Z', status: 'new', total: 1, lines: [], customer: { name: 'No Mail' } }]).length === 2 && emailKey({}) === '');
check('the newest edited version supplies the name', groupCustomers([O('a', 'ada@example.com', 'new', 1, '2026-12-01T00:00:00Z')], (o) => ({ ...o, customer: { ...o.customer, name: 'Ada Lovelace' } }))[0].name === 'Ada Lovelace');
check('search finds by name, email or phone', matchesCustomer(g[0], 'ADA') && matchesCustomer(g[0], '555') && !matchesCustomer(g[0], 'zzz') && matchesCustomer(g[0], ''));

check('supplier needs a name and a sane email; a website gets https://', supplierRow(blankSupplier()).error && supplierRow({ ...blankSupplier(), name: 'X', email: 'nope' }).error && supplierRow({ ...blankSupplier(), name: ' Sky ', website: 'sky.com' }).row.website === 'https://sky.com');
const sr = supplierRow({ ...blankSupplier(), name: 'Sky', lines: ['roller'], notes: '  ' }).row;
check('empty fields are saved as nothing, lines kept', sr.notes === null && sr.email === null && sr.lines[0] === 'roller' && supplierRow(blankSupplier() && { ...blankSupplier(), name: 'A' }).row.lines === null);

check('activity wording: status change, version saved, create, delete, on/off', describe({ action: 'UPDATE', table_name: 'sent_orders', old_row: { status: 'new' }, new_row: { status: 'confirmed' } }) === 'Status: new → confirmed'
  && describe({ action: 'INSERT', table_name: 'order_versions', new_row: { version: 2, reason: 'Wider window' } }) === 'Saved version 2: Wider window'
  && describe({ action: 'INSERT', table_name: 'promo_codes', new_row: {} }) === 'Created' && describe({ action: 'DELETE', table_name: 'suppliers', old_row: {} }) === 'Deleted'
  && describe({ action: 'UPDATE', table_name: 'promo_codes', old_row: { active: true }, new_row: { active: false } }) === 'Turned off');
check('activity never prints a whole order (lines, customer) as a change', describe({ action: 'UPDATE', table_name: 'sent_orders', old_row: { lines: [1], status: 'new', updated_at: 1 }, new_row: { lines: [2], status: 'new', updated_at: 2 } }) === 'Saved');
check('activity subjects and links', subject({ table_name: 'sent_orders', new_row: { customer: { name: 'Ada' } } }) === 'Ada' && subject({ table_name: 'promo_codes', new_row: { code: 'SAVE10' } }) === 'SAVE10'
  && target({ table_name: 'sent_orders', row_id: 'o1' })[1] === 'o1' && target({ table_name: 'order_versions', new_row: { order_id: 'o9' } })[1] === 'o9' && target({ table_name: 'swatches' }) === null && tableLabel('order_versions') === 'Order edit');
console.log(bad ? `\n${bad} FAILED` : '\nall passed'); process.exit(bad ? 1 : 0);
