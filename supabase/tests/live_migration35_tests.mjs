// Tests of migration 35 (order versions) on the STAGING project: an admin saves an edited copy of a sent order as a new version while the
// original never changes. A temporary admin and a temporary customer are made and removed; the test orders (customer name zz-m35-...) are
// removed by the admin at the end (deleting an order deletes its versions). Exits 2 when migration 35 is not applied yet.
import { guard, own } from './lib/liveGuard.mjs';       // every write is checked: a test may only change what it created (see lib/liveGuard.mjs)
void guard;
const URL_ = process.env.SUPABASE_URL, ANON = process.env.VITE_SUPABASE_ANON_KEY, SVC = process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = (k, b = k) => ({ apikey: k, Authorization: `Bearer ${b}`, 'Content-Type': 'application/json', Prefer: 'return=representation' });
const api = async (m, p, h, b) => { const r = await fetch(URL_ + p, { method: m, headers: h, body: b === undefined ? undefined : JSON.stringify(b) }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { status: r.status, body: j }; };
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `\n      ${detail}` : ''}`); };
const tag = `zz-m35-${Date.now()}`; own(tag); const users = [], adminRows = []; let admin = null;
const mk = async (label) => {
  const email = `${tag}-${label}@example.com`, password = `Tmp-${crypto.randomUUID()}`;
  const cu = await api('POST', '/auth/v1/admin/users', H(SVC), { email, password, email_confirm: true }); users.push(cu.body.id); own(cu.body.id);
  const tok = await api('POST', '/auth/v1/token?grant_type=password', H(ANON), { email, password });
  return { id: cu.body.id, email, hdr: H(ANON, tok.body.access_token) };
};
const line = { uid: 'o0', qty: 2, description: 'x', width: 40, length: 60, price: { kind: 'price', unit: 100 }, cost: { unit: 50 } };
try {
  const probe = await api('GET', '/rest/v1/order_versions?select=id&limit=1', H(SVC));
  if (probe.status >= 400) { console.log('Migration 35 is not applied yet. Paste supabase/migrations/20261208000035_order_versions.sql into the Supabase SQL Editor, then run this again.'); process.exit(2); }
  admin = await mk('admin'); const plain = await mk('plain');
  adminRows.push((await api('POST', '/rest/v1/admins', H(SVC), { email: admin.email, user_id: admin.id })).body[0].id);
  const order = (await api('POST', '/rest/v1/sent_orders', H(SVC), { customer: { name: `${tag}-a`, email: 'a@example.com' }, lines: [line], total: 200 })).body[0];
  own(order.id);
  check('a new order starts at version 1', order.current_version === 1);

  const v = (o = {}) => ({ order_id: order.id, reason: 'Customer asked for 2 in wider', customer: { name: `${tag}-a`, email: 'a@example.com' }, lines: [{ ...line, width: 42 }], total: 210, cost_total: 104, by_email_count: 0, ...o });
  const plainIns = await api('POST', '/rest/v1/order_versions', plain.hdr, v());
  check('a signed-in customer who is not an admin cannot save a version', plainIns.status >= 400, `${plainIns.status}`);
  const anonRead = await api('GET', `/rest/v1/order_versions?select=id&order_id=eq.${order.id}`, H(ANON));
  check('nobody signed out can read versions', anonRead.status >= 400 || (Array.isArray(anonRead.body) && !anonRead.body.length));

  const v2 = await api('POST', '/rest/v1/order_versions', admin.hdr, v({ version: 99, created_by: 'someone@else.com' }));
  check('an admin saves version 2: the database numbers it and stamps the admin (whatever the browser sent)', v2.status === 201 && v2.body[0].version === 2 && v2.body[0].created_by === admin.email, JSON.stringify(v2.body).slice(0, 200));
  const v3 = await api('POST', '/rest/v1/order_versions', admin.hdr, v({ reason: 'Color change', total: 230 }));
  check('the next save is version 3', v3.body?.[0]?.version === 3);
  const now = (await api('GET', `/rest/v1/sent_orders?select=current_version,lines,total&id=eq.${order.id}`, admin.hdr)).body[0];
  check('the order points at its newest version, and the original lines and total are untouched', now.current_version === 3 && now.total === 200 && now.lines[0].width === 40, JSON.stringify(now).slice(0, 200));
  const noReason = await api('POST', '/rest/v1/order_versions', admin.hdr, v({ reason: '' }));
  check('a version without a reason is refused', noReason.status >= 400);
  const setCur = await api('PATCH', `/rest/v1/sent_orders?id=eq.${order.id}`, admin.hdr, { current_version: 1 });
  check('the current version cannot be set by hand', setCur.status >= 400, `${setCur.status}`);
  const editOrig = await api('PATCH', `/rest/v1/sent_orders?id=eq.${order.id}`, admin.hdr, { lines: [] });
  check('the original order still cannot be changed', editOrig.status >= 400);
  const editV = await api('PATCH', `/rest/v1/order_versions?id=eq.${v2.body[0].id}`, admin.hdr, { reason: 'changed' });
  const delV = await api('DELETE', `/rest/v1/order_versions?id=eq.${v2.body[0].id}`, admin.hdr);
  check('a saved version cannot be changed or deleted on its own', (editV.status >= 400 || (Array.isArray(editV.body) && !editV.body.length)) && (delV.status >= 400 || (Array.isArray(delV.body) && !delV.body.length)));
  const cancel = await api('PATCH', `/rest/v1/sent_orders?id=eq.${order.id}`, admin.hdr, { status: 'cancelled' });
  check('the Cancelled status is accepted', cancel.status === 200 && cancel.body[0]?.status === 'cancelled');
  const del = await api('DELETE', `/rest/v1/sent_orders?id=eq.${order.id}`, admin.hdr);
  const left = (await api('GET', `/rest/v1/order_versions?select=id&order_id=eq.${order.id}`, H(SVC))).body;
  check('deleting the order deletes its versions', del.status === 200 && Array.isArray(left) && left.length === 0);
} catch (e) { console.log('TEST ERROR:', e.message.split('\n')[0]); results.push({ name: 'script ran to completion', ok: false }); }
finally {
  if (admin) await api('DELETE', `/rest/v1/sent_orders?customer->>name=like.${tag}-*`, admin.hdr).catch(() => {});
  for (const id of adminRows) await api('DELETE', `/rest/v1/admins?id=eq.${id}`, H(SVC)).catch(() => {});
  for (const id of users) await api('DELETE', `/auth/v1/admin/users/${id}`, H(SVC)).catch(() => {});
}
const bad = results.filter((x) => !x.ok);
console.log(`\n${results.length - bad.length}/${results.length} passed${bad.length ? ` | FAILED: ${bad.map((b) => b.name).join('; ')}` : ''}`);
process.exit(bad.length ? 1 : 0);
