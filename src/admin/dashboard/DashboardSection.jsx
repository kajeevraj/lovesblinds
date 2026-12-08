import { useEffect, useState } from 'react';
import { explain } from '../lib/errors.js';
import { STATUSES, statusLabel, money, whenShort, totalText, itemCount } from '../orders/format.js';
import { selectOrders } from '../orders/api.js';
import { loadMoney } from '../financials/FinancialsSection.jsx';
import { summarize, rangeFor, inRange } from '../financials/calc.js';

// The admin home: what needs attention now, and the last orders. Reads only sent_orders (a small select; no catalog).
const DAY = 86400000;

export default function DashboardSection({ go }) {
  const [orders, setOrders] = useState(null);
  const [err, setErr] = useState('');
  const [fin, setFin] = useState(null);
  useEffect(() => { loadMoney().then((r) => setFin(r.list), () => setFin([])); }, []);
  useEffect(() => {
    let live = true;
    const cols = 'id,created_at,customer,lines,total,by_email_count,status';
    selectOrders([`${cols},discount`, cols], 500).then(({ data }) => { if (live) setOrders(data); }, (error) => { if (live) setErr(explain(error)); });
    return () => { live = false; };
  }, []);

  if (err) return <div><h1>Dashboard</h1><p className="adm-error" role="alert">{err}</p></div>;
  if (!orders) return <p className="adm-muted" aria-busy="true">Loading…</p>;

  const now = Date.now();
  const within = (days) => orders.filter((o) => now - new Date(o.created_at).getTime() < days * DAY);
  const count = (id) => orders.filter((o) => o.status === id).length;
  const month = fin ? summarize(fin.filter((m) => m.counted && inRange(m.created_at, rangeFor('this-month')))) : null;
  const owed = fin ? summarize(fin.filter((m) => m.counted)).outstanding : null;
  const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);

  return (
    <div>
      <div className="adm-head"><div><h1>Dashboard</h1><p className="adm-muted adm-sub">What needs you now, at a glance.</p></div></div>
      <div className="adm-stats">
        <button className="adm-stat is-attention" onClick={() => go('orders', 'status:new')}><span>New orders to review</span><strong>{count('new')}</strong><small>Waiting for you to confirm</small></button>
        <div className="adm-stat"><span>Orders in the last 7 days</span><strong>{within(7).length}</strong><small>{within(30).length} in the last 30 days</small></div>
        <button className="adm-stat" onClick={() => go('financials')}><span>Revenue this month</span><strong>{month ? money(month.revenue + month.shipping) : '…'}</strong><small>{month ? `${month.orders} confirmed order${month.orders === 1 ? '' : 's'}` : 'Loading'}</small></button>
        <button className="adm-stat" onClick={() => go('financials')}><span>Profit this month</span><strong>{month ? money(month.profit) : '…'}</strong><small>{month ? `${pct(month.margin)} margin · ${owed > 0 ? `${money(owed)} still owed` : 'nothing owed'}` : 'Loading'}</small></button>
      </div>

      <div className="adm-detail-grid">
        <div className="adm-detail-main">
          <div className="adm-card">
            <div className="adm-head-sm adm-card-head"><h2 className="adm-h2">Latest orders</h2><button className="adm-btn adm-btn-sm" onClick={() => go('orders')}>All orders</button></div>
            {!orders.length ? <div className="adm-empty">No orders yet.</div> : (
              <table className="adm-table adm-table-hover adm-compact"><thead><tr><th>Date</th><th>Customer</th><th>Items</th><th>Estimate</th><th>Status</th></tr></thead><tbody>
                {orders.slice(0, 8).map((o) => (
                  <tr key={o.id} onClick={() => go('orders', o.id)}>
                    <td data-label="Date">{whenShort(o.created_at)}</td>
                    <td data-label="Customer" className="adm-name"><button className="adm-link" onClick={(e) => { e.stopPropagation(); go('orders', o.id); }}>{o.customer?.name || '(no name)'}</button></td>
                    <td data-label="Items">{itemCount(o.lines)}</td>
                    <td data-label="Estimate">{totalText(o.total > 0 ? Math.max(0, o.total - (Number(o.discount) || 0)) : o.total, o.by_email_count)}</td>
                    <td data-label="Status"><span className={`adm-badge adm-status-${o.status}`}>{statusLabel(o.status)}</span></td>
                  </tr>
                ))}
              </tbody></table>
            )}
          </div>
        </div>
        <div className="adm-detail-side">
          <div className="adm-card">
            <h2 className="adm-h2">Orders by status</h2>
            <ul className="adm-statuslist">
              {STATUSES.map((s) => (
                <li key={s.id}><button className="adm-statusrow" onClick={() => go('orders', `status:${s.id}`)} aria-label={`${s.label} orders: ${count(s.id)}`}><span className={`adm-badge adm-status-${s.id}`}>{s.label}</span><strong>{count(s.id)}</strong></button></li>
              ))}
            </ul>
          </div>
          <div className="adm-card">
            <h2 className="adm-h2">Shortcuts</h2>
            <div className="adm-shortcuts">
              <button className="adm-btn" onClick={() => go('colors')}>Colors</button>
              <button className="adm-btn" onClick={() => go('pricing')}>Pricing and markups</button>
              <button className="adm-btn" onClick={() => go('products')}>Product options</button>
              <button className="adm-btn" onClick={() => go('settings')}>Settings</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
