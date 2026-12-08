import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { explain } from '../lib/errors.js';
import { selectOrders } from '../orders/api.js';
import { money, whenShort, statusLabel, address } from '../orders/format.js';
import { orderMoney } from '../financials/calc.js';
import { groupCustomers, matchesCustomer } from './customers.js';

const BASE = 'id,created_at,customer,lines,total,by_email_count,status';
const TIERS = [`${BASE},current_version,final_price,shipping_charged,shipping_cost,tax,supplier_cost,paid_amount,promo_code,discount`, `${BASE},current_version,final_price,shipping_charged,shipping_cost,tax,supplier_cost,paid_amount`, `${BASE},current_version`, BASE];

// Customers: everyone who has sent an order, matched by email, with their order history. Built from the orders, so there is nothing to keep up.
export default function CustomersSection({ sub, go }) {
  const [orders, setOrders] = useState(null); const [latest, setLatest] = useState({}); const [err, setErr] = useState(''); const [q, setQ] = useState('');
  const load = useCallback(async () => {
    try {
      const { data } = await selectOrders(TIERS, 1000);
      const edited = data.filter((o) => o.current_version > 1).map((o) => o.id);
      const m = {};
      if (edited.length) {
        const { data: vs } = await supabase.from('order_versions').select('order_id,version,total,cost_total,customer,lines').in('order_id', edited);
        for (const v of vs || []) if (!m[v.order_id] || m[v.order_id].version < v.version) m[v.order_id] = v;
      }
      setLatest(m); setOrders(data); setErr('');
    } catch (e) { setErr(explain(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const customers = useMemo(() => groupCustomers(orders, (o) => latest[o.id] || o), [orders, latest]);
  if (err && !orders) return <div className="adm-card"><h1>Customers</h1><p className="adm-error" role="alert">{err}</p></div>;
  if (!orders) return <p className="adm-muted" aria-busy="true">Loading customers…</p>;

  const one = sub ? customers.find((c) => c.key === sub) : null;
  if (one) return <CustomerPage c={one} latest={latest} go={go} />;

  const shown = customers.filter((c) => matchesCustomer(c, q));
  const repeat = customers.filter((c) => c.count > 1).length;
  return (
    <div>
      <div className="adm-head"><div><h1>Customers</h1>
        <p className="adm-muted adm-sub">{customers.length} customer{customers.length === 1 ? '' : 's'}{repeat > 0 && <>, {repeat} ordered more than once</>}. Matched by email address. “Spent” counts confirmed, ordered and shipped orders.</p></div></div>
      <div className="adm-toolbar"><input type="search" aria-label="Search customers" placeholder="Search name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {!shown.length ? <div className="adm-empty">{customers.length ? 'No customer matches that search.' : 'No orders yet, so no customers yet.'}</div> : (
        <table className="adm-table adm-table-hover"><thead><tr><th>Customer</th><th>Orders</th><th>Spent</th><th>Owing</th><th>Last order</th></tr></thead><tbody>
          {shown.map((c) => (
            <tr key={c.key} onClick={() => go('customers', c.key)}>
              <td data-label="Customer" className="adm-name"><button className="adm-link" onClick={() => go('customers', c.key)}>{c.name || '(no name)'}</button><div className="adm-small adm-muted">{c.email || 'no email'}</div></td>
              <td data-label="Orders">{c.count}</td>
              <td data-label="Spent">{c.spent > 0 ? money(c.spent) : '—'}</td>
              <td data-label="Owing">{c.outstanding > 0 ? money(c.outstanding) : '—'}</td>
              <td data-label="Last order">{whenShort(c.last)}</td>
            </tr>
          ))}
        </tbody></table>
      )}
    </div>
  );
}

function CustomerPage({ c, latest, go }) {
  const last = c.orders[0]; const v = latest[last.id] || last; const cust = v.customer || last.customer || {};
  return (
    <div>
      <button className="adm-btn adm-btn-sm" onClick={() => go('customers')}>← All customers</button>
      <div className="adm-head adm-order-head"><div><h1>{c.name || '(no name)'}</h1><p className="adm-muted adm-sub">{c.count} order{c.count === 1 ? '' : 's'} since {whenShort(c.first)}</p></div></div>
      <div className="adm-detail-grid">
        <div className="adm-detail-main">
          <div className="adm-card">
            <h2 className="adm-h2">Orders</h2>
            <table className="adm-table adm-table-hover"><thead><tr><th>Sent</th><th>Status</th><th>Total</th><th>Paid</th></tr></thead><tbody>
              {c.orders.map((o) => { const m = orderMoney(o, latest[o.id] || o); return (
                <tr key={o.id} onClick={() => go('orders', o.id)}>
                  <td data-label="Sent"><button className="adm-link" onClick={() => go('orders', o.id)}>{whenShort(o.created_at)}</button></td>
                  <td data-label="Status"><span className={`adm-badge adm-status-${o.status}`}>{statusLabel(o.status)}</span></td>
                  <td data-label="Total">{m.revenue > 0 ? money(m.revenue) : 'Price by email'}{o.promo_code && <div className="adm-small adm-muted">code {o.promo_code}</div>}</td>
                  <td data-label="Paid">{m.paid > 0 ? money(m.paid) : '—'}</td>
                </tr>); })}
            </tbody></table>
          </div>
        </div>
        <div className="adm-detail-side">
          <div className="adm-card">
            <h2 className="adm-h2">Contact</h2>
            <dl className="adm-kv">
              <dt>Email</dt><dd>{c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : '—'}</dd>
              <dt>Phone</dt><dd>{cust.phone || '—'}</dd>
              <dt>Address</dt><dd>{address(cust) || '—'}</dd>
            </dl>
          </div>
          <div className="adm-card">
            <h2 className="adm-h2">Money</h2>
            <dl className="adm-kv"><dt>Spent</dt><dd>{c.spent > 0 ? money(c.spent) : '—'}</dd><dt>Still owing</dt><dd>{c.outstanding > 0 ? money(c.outstanding) : '—'}</dd></dl>
          </div>
        </div>
      </div>
    </div>
  );
}
