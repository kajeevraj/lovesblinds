import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { explain } from '../lib/errors.js';
import { updateRow } from '../lib/db.js';
import { loadVersions, downloadSheet, selectOrders } from './api.js';
import OrderEditor from './OrderEditor.jsx';
import { orderMoney } from '../financials/calc.js';
import {
  STATUSES, statusLabel, money, when, whenShort, itemCount, totalText, sizeText, remoteText, unitPrice, qtyOf, address, uidOf, diffVersions,
} from './format.js';

export { STATUSES };
const net = (total, o) => (total > 0 ? Math.max(0, total - (Number(o.discount) || 0)) : total);

// Orders the site accepted (table sent_orders, migration 14). The order as the customer sent it never changes (Version 1);
// an admin's edit is saved as a new version (order_versions, migration 35) and the newest version is the current one.
const LIMIT = 200;
const COLUMNS = 'id,created_at,updated_at,customer,lines,notes,total,by_email_count,customer_copy,status,admin_note,remote_overrides,qty_overrides,current_version';
const PROMO_COLUMNS = 'promo_code,discount';      // migration 37
const MONEY_COLUMNS = 'final_price,shipping_charged,shipping_cost,tax,supplier_cost,paid_amount,paid_at,payment_note';      // migration 36
const COLUMNS_OLD = 'id,created_at,updated_at,customer,lines,notes,total,by_email_count,customer_copy,status,admin_note,remote_overrides,qty_overrides';   // before migration 35

export default function OrdersSection({ sub, go }) {
  const [orders, setOrders] = useState(null);
  const [latest, setLatest] = useState({});          // order id -> its newest saved version (total, customer), for the list
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');

  const reload = useCallback(async () => {
    let data;
    try { ({ data } = await selectOrders([`${COLUMNS},${MONEY_COLUMNS},${PROMO_COLUMNS}`, `${COLUMNS},${MONEY_COLUMNS}`, COLUMNS, COLUMNS_OLD], LIMIT)); }
    catch (err) { setError(/sent_orders/.test(err.message || '') ? 'The orders table is not set up yet (run migration 14 in Supabase).' : explain(err)); return; }
    setOrders(data); setError('');
    const edited = data.filter((o) => o.current_version > 1).map((o) => o.id);
    if (edited.length) {
      const { data: vs } = await supabase.from('order_versions').select('order_id,version,total,by_email_count,customer,lines').in('order_id', edited);
      const m = {};
      for (const v of vs || []) if (!m[v.order_id] || m[v.order_id].version < v.version) m[v.order_id] = v;
      setLatest(m);
    } else setLatest({});
  }, []);
  useEffect(() => { reload(); }, [reload]);

  const view = (o) => latest[o.id] || o;
  const counts = useMemo(() => {
    const c = { all: orders?.length || 0 };
    for (const s of STATUSES) c[s.id] = (orders || []).filter((o) => o.status === s.id).length;
    return c;
  }, [orders]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (orders || []).filter((o) => (filter === 'all' || o.status === filter)
      && (!needle || `${view(o).customer?.name || ''} ${view(o).customer?.email || ''} ${o.customer?.name || ''}`.toLowerCase().includes(needle)));
  }, [orders, latest, filter, q]);     // eslint-disable-line react-hooks/exhaustive-deps

  if (error && !orders) return <div className="adm-card"><h1>Orders</h1><p className="adm-error" role="alert">{error}</p><button className="adm-btn" onClick={reload}>Try again</button></div>;
  if (!orders) return <p className="adm-muted" aria-busy="true">Loading orders…</p>;

  const current = sub && orders.find((o) => o.id === sub);
  if (sub && !current) return <div className="adm-card"><h1>Order not found</h1><p className="adm-muted">It may have been deleted, or it is older than the newest {LIMIT}.</p><button className="adm-btn" onClick={() => go('orders')}>← All orders</button></div>;
  if (current) {
    return <OrderDetail key={current.id} order={current} onBack={() => go('orders')}
      onChanged={(row) => { setOrders((list) => list.map((o) => (o.id === row.id ? { ...o, ...row } : o))); if (row.current_version) reload(); }} />;
  }

  return (
    <div>
      <div className="adm-head"><div><h1>Orders</h1><p className="adm-muted adm-sub">Every order sent from the site, newest first. Totals are the estimates; edited orders show their current version.</p></div></div>
      {error && <p className="adm-error" role="alert">{error}</p>}
      <div className="adm-bar adm-order-bar">
        <div className="adm-tabs adm-pills" role="group" aria-label="Filter by status">
          <button className={filter === 'all' ? 'is-current' : ''} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All ({counts.all})</button>
          {STATUSES.map((s) => <button key={s.id} className={filter === s.id ? 'is-current' : ''} aria-pressed={filter === s.id} onClick={() => setFilter(s.id)}>{s.label} ({counts[s.id]})</button>)}
        </div>
        <label className="adm-field adm-order-search"><span className="adm-sr">Search by name or email</span>
          <input type="search" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      {orders.length >= LIMIT && <p className="adm-muted adm-small">Showing the newest {LIMIT} orders.</p>}
      {!shown.length ? <div className="adm-empty">{orders.length ? 'No orders match.' : 'No orders yet. Orders sent from the site appear here.'}</div> : (
        <table className="adm-table adm-table-hover"><thead><tr><th>Date</th><th>Customer</th><th>Items</th><th>Estimated total</th><th>Status</th></tr></thead><tbody>
          {shown.map((o) => {
            const v = view(o);
            return (
              <tr key={o.id} onClick={(e) => { if (!e.target.closest('button,a')) go('orders', o.id); }}>
                <td data-label="Date">{whenShort(o.created_at)}</td>
                <td data-label="Customer" className="adm-name"><button className="adm-link" onClick={() => go('orders', o.id)}>{v.customer?.name || '(no name)'}</button><div className="adm-small adm-muted">{v.customer?.email}</div></td>
                <td data-label="Items">{itemCount(v.lines)} {itemCount(v.lines) === 1 ? 'blind' : 'blinds'}</td>
                <td data-label="Estimated total">{totalText(net(v.total, o), v.by_email_count)}{o.promo_code && o.discount > 0 && <span className="adm-tag" title={`Promo code ${o.promo_code}`}>{o.promo_code}</span>}{o.current_version > 1 && <span className="adm-tag" title="Edited by us after it was sent">Edited · v{o.current_version}</span>}</td>
                <td data-label="Status"><span className={`adm-badge adm-status-${o.status}`}>{statusLabel(o.status)}</span></td>
              </tr>
            );
          })}
        </tbody></table>
      )}
    </div>
  );
}

function OrderDetail({ order, onBack, onChanged }) {
  const [versions, setVersions] = useState(null);
  const [ready, setReady] = useState(true);              // false until migration 35 has been run
  const [pick, setPick] = useState(null);                // the version number on screen
  const [editing, setEditing] = useState(false);
  const [loadErr, setLoadErr] = useState('');
  const [sheetBusy, setSheetBusy] = useState(false); const [sheetErr, setSheetErr] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await loadVersions(order);
      setVersions(r.versions); setReady(r.ready); setPick((p) => p ?? r.versions.at(-1).version);
    } catch (e) { setLoadErr(explain(e)); }
  }, [order]);
  useEffect(() => { load(); }, [load]);

  if (loadErr) return <div><button className="adm-btn adm-btn-sm" onClick={onBack}>← All orders</button><p className="adm-error" role="alert">{loadErr}</p></div>;
  if (!versions) return <p className="adm-muted" aria-busy="true">Loading order…</p>;

  const latestV = versions.at(-1);
  const v = versions.find((x) => x.version === pick) || latestV;
  const prev = versions[versions.indexOf(v) - 1];
  const diff = prev ? diffVersions(prev, v) : null;
  const c = v.customer || {};

  if (editing) {
    return (
      <div>
        <button className="adm-btn adm-btn-sm" onClick={() => setEditing(false)}>← Back to the order</button>
        <div className="adm-head adm-order-head"><div><h1>Edit order</h1><p className="adm-muted adm-sub">{c.name} · sent {when(order.created_at)} · editing from Version {latestV.version}</p></div></div>
        <OrderEditor order={order} base={latestV} onCancel={() => setEditing(false)}
          onSaved={async (row) => { setEditing(false); setPick(row.version); await load(); onChanged({ id: order.id, current_version: row.version }); }} />
      </div>
    );
  }

  const download = async () => {
    setSheetBusy(true); setSheetErr('');
    try { await downloadSheet(order, v); } catch (e) { setSheetErr(explain(e)); }
    setSheetBusy(false);
  };

  return (
    <div>
      <button className="adm-btn adm-btn-sm" onClick={onBack}>← All orders</button>
      <div className="adm-head adm-order-head">
        <div>
          <h1>{c.name || '(no name)'} <span className={`adm-badge adm-status-${order.status}`}>{statusLabel(order.status)}</span></h1>
          <p className="adm-muted adm-sub">Sent {when(order.created_at)}{versions.length > 1 ? ` · ${versions.length} versions` : ''}</p>
        </div>
        <div className="adm-head-actions">
          <button className="adm-btn" onClick={download} disabled={sheetBusy}>{sheetBusy ? 'Preparing…' : `Order sheet (v${v.version})`}</button>
          <button className="adm-btn adm-btn-primary" onClick={() => setEditing(true)} disabled={!ready} title={ready ? '' : 'Run migration 35 in Supabase first'}>Edit order</button>
        </div>
      </div>
      {sheetErr && <p className="adm-error" role="alert">{sheetErr}</p>}
      {!ready && <p className="adm-muted adm-small">Editing orders needs migration 35 in Supabase.</p>}

      {versions.length > 1 && (
        <div className="adm-versions" role="group" aria-label="Versions">
          {versions.map((x) => (
            <button key={x.version} className={`adm-version${x.version === v.version ? ' is-current' : ''}`} aria-pressed={x.version === v.version} onClick={() => setPick(x.version)}>
              <strong>Version {x.version}{x.original ? ' · Original' : ''}{x === latestV ? ' · Current' : ''}</strong>
              <span>{whenShort(x.created_at)}{x.created_by ? ` · ${x.created_by}` : ''}</span>
            </button>
          ))}
        </div>
      )}
      {v !== latestV && <p className="adm-callout adm-card">You are looking at Version {v.version}{v.original ? ', the order as the customer sent it' : ''}. The current version is {latestV.version}.</p>}
      {diff && (
        <div className="adm-card adm-changes">
          <h2 className="adm-h2">What changed in Version {v.version}</h2>
          <p className="adm-pre">{v.reason}</p>
          <ul className="adm-small">
            {diff.customer.map((t) => <li key={t}>{t}</li>)}
            {diff.notes && <li>Customer’s notes changed</li>}
            {[...diff.lines.values()].filter((d) => d.added).length > 0 && <li>{[...diff.lines.values()].filter((d) => d.added).length} item(s) added</li>}
            {diff.removed.map((l, i) => <li key={i}>Removed: {l.internalDescription || l.description || l.productName} ({sizeText(l)}, qty {qtyOf(l)})</li>)}
            {[...diff.lines.values()].some((d) => d.changes) && <li>Changed items are marked below</li>}
          </ul>
        </div>
      )}

      <div className="adm-detail-grid">
        <div className="adm-detail-main">
          <ItemsCard v={v} diff={diff} promo={order.promo_code && order.discount > 0 ? { code: order.promo_code, discount: Math.min(order.discount, v.total || 0) } : null} />
        </div>
        <div className="adm-detail-side">
          <StatusCard order={order} onSaved={onChanged} />
          <MoneyCard order={order} current={latestV} onSaved={onChanged} />
          <div className="adm-card">
            <h2 className="adm-h2">Customer</h2>
            <dl className="adm-kv">
              <dt>Email</dt><dd><a href={`mailto:${c.email}`}>{c.email}</a></dd>
              {c.phone && <><dt>Phone</dt><dd><a href={`tel:${c.phone}`}>{c.phone}</a></dd></>}
              <dt>Ship to</dt><dd>{address(c) || '—'}</dd>
              <dt>Confirmation</dt><dd>{order.customer_copy ? 'Sent to the customer' : 'Not sent'}</dd>
              {v.notes && <><dt>Their notes</dt><dd className="adm-pre">{v.notes}</dd></>}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

function ItemsCard({ v, diff, promo }) {
  const lines = v.lines || [];
  const over16 = lines.some((l) => l.remote?.over16);
  const anyRemote = lines.some((l) => l.remote);
  const cost = v.cost_total;
  const net = (v.total || 0) - (promo?.discount || 0);
  const margin = net > 0 && cost > 0 && !v.by_email_count ? net - cost : null;
  return (
    <div className="adm-card">
      <h2 className="adm-h2">Items ({itemCount(lines)})</h2>
      {over16 && <p className="adm-error" role="alert">Over 16 motorized shades in one room: the 16 channel remote is not enough.</p>}
      <table className="adm-table adm-items"><thead><tr><th>Item</th><th>Size</th><th>Qty</th><th>Room</th>{anyRemote && <th>Remote</th>}<th>Price</th><th>Our cost</th></tr></thead><tbody>
        {lines.map((l, i) => {
          const d = diff?.lines.get(uidOf(l, i));
          const unit = unitPrice(l), q = qtyOf(l);
          return (
            <tr key={uidOf(l, i)} className={d ? 'is-changed' : ''}>
              <td data-label="Item"><div>
                {l.internalDescription || l.description || l.productName}
                {l.mechName && <div className="adm-small">Control: {l.mechName}</div>}
                {l.mountId && <div className="adm-small adm-muted">{l.mountId} mount</div>}
                {l.adminNote && <div className="adm-small adm-note">Note: {l.adminNote}</div>}
                {d?.added && <div className="adm-small adm-delta">Added in this version</div>}
                {d?.changes && <div className="adm-small adm-delta">Changed: {d.changes.join('; ')}</div>}
              </div></td>
              <td data-label="Size">{sizeText(l) || '—'}</td>
              <td data-label="Qty">{q}</td>
              <td data-label="Room">{[l.roomLabel, l.windowLabel].filter(Boolean).join(' · ') || '—'}</td>
              {anyRemote && <td data-label="Remote">{l.remote ? <div>{remoteText(l)}<div className="adm-small adm-muted">{l.remote.count} motorized in this room</div></div> : '—'}</td>}
              <td data-label="Price"><div>{unit != null ? (q > 1 ? <>{money(unit)} each<div className="adm-small adm-muted">{money(unit * q)}</div></> : money(unit)) : 'Price by email'}{l.price?.manual && <span className="adm-tag">manual</span>}</div></td>
              <td data-label="Our cost"><div>{l.cost?.unit != null ? money(l.cost.unit, 2) : <span className="adm-muted">—</span>}{l.cost?.manual && <span className="adm-tag">manual</span>}</div></td>
            </tr>
          );
        })}
      </tbody></table>
      <div className="adm-totals">
        {promo && <div><span>Promo code {promo.code}</span><strong>−{money(promo.discount)}</strong></div>}
        <div><span>Estimated total</span><strong>{totalText(net, v.by_email_count)}</strong></div>
        <div><span>Our cost</span><strong>{cost > 0 ? money(cost, 2) : '—'}</strong></div>
        {margin != null && <div><span>Margin (estimate)</span><strong>{money(margin, 2)} · {Math.round((margin / net) * 100)}%</strong></div>}
      </div>
      {cost == null && <p className="adm-muted adm-small">Orders sent before Dec 8 2026 did not save our cost. Edit the order to work it out.</p>}
    </div>
  );
}

function StatusCard({ order, onSaved }) {
  const [status, setStatus] = useState(order.status);
  const [note, setNote] = useState(order.admin_note || '');
  const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const dirty = status !== order.status || note.trim() !== (order.admin_note || '');
  const save = async () => {
    setBusy(true); setErr(''); setMsg('');
    try {
      const row = await updateRow('sent_orders', order.id, { status, admin_note: note.trim() || null });
      onSaved({ id: row.id, status: row.status, admin_note: row.admin_note, updated_at: row.updated_at });
      setNote(row.admin_note || ''); setMsg('Saved.');
    } catch (e) { setErr(/status_check/.test(e?.message || '') ? 'The Cancelled status needs migration 35 in Supabase.' : explain(e)); } finally { setBusy(false); }
  };
  return (
    <div className="adm-card">
      <h2 className="adm-h2">Status and notes</h2>
      <label className="adm-field"><span>Status</span>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setMsg(''); }}>
          {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select></label>
      <label className="adm-field"><span>Our notes (only admins see these)</span>
        <textarea rows={4} maxLength={5000} value={note} onChange={(e) => { setNote(e.target.value); setMsg(''); }} /></label>
      {err && <p className="adm-error" role="alert">{err}</p>}
      {msg && <p className="adm-notice" role="status">{msg}</p>}
      <button className="adm-btn adm-btn-primary" disabled={busy || !dirty} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
    </div>
  );
}

// What was agreed and paid (migration 36). Empty boxes mean "use the estimate / the price-list cost".
const MONEY_FIELDS = [
  ['final_price', 'Agreed price (products)', 'The price you and the customer agreed, after any discount. Empty = the estimate.'],
  ['shipping_charged', 'Shipping charged', ''],
  ['tax', 'Tax collected', ''],
  ['supplier_cost', 'Supplier invoice', 'What the supplier actually charged. Empty = our price-list cost.'],
  ['shipping_cost', 'Shipping we paid', ''],
  ['paid_amount', 'Paid so far', ''],
];
function MoneyCard({ order, current, onSaved }) {
  const has = order.final_price !== undefined;                     // false until migration 36 has been run
  const init = () => Object.fromEntries([...MONEY_FIELDS.map(([k]) => [k, order[k] == null ? '' : String(order[k])]), ['paid_at', order.paid_at ? order.paid_at.slice(0, 10) : ''], ['payment_note', order.payment_note || '']]);
  const [f, setF] = useState(init);
  const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  if (!has) return <div className="adm-card"><h2 className="adm-h2">Money</h2><p className="adm-muted adm-small">Recording the agreed price, shipping and payments needs migration 36 in Supabase.</p></div>;
  const draft = { ...order, ...Object.fromEntries(MONEY_FIELDS.map(([k]) => [k, f[k] === '' ? null : Number(f[k])])) };
  const m = orderMoney(draft, current);
  const dirty = JSON.stringify(f) !== JSON.stringify(init());
  const save = async () => {
    setErr(''); setMsg('');
    const patch = {};
    for (const [k, label] of MONEY_FIELDS) {
      const v = f[k].trim() === '' ? null : Number(f[k].replace(/[$,]/g, ''));
      if (v != null && !(v >= 0)) { setErr(`${label} is not an amount.`); return; }
      patch[k] = v;
    }
    patch.paid_at = f.paid_at ? new Date(`${f.paid_at}T12:00:00`).toISOString() : null;
    patch.payment_note = f.payment_note.trim() || null;
    setBusy(true);
    try { const row = await updateRow('sent_orders', order.id, patch); onSaved({ id: row.id, ...patch }); setMsg('Saved.'); } catch (e) { setErr(explain(e)); }
    setBusy(false);
  };
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setMsg(''); };
  return (
    <div className="adm-card">
      <h2 className="adm-h2">Money</h2>
      <div className="adm-money">
        <div><span>Revenue</span><strong>{money(m.revenue + m.shipping, 2)}</strong>{!m.isFinal && <small>estimate</small>}</div>
        <div><span>Profit</span><strong>{m.profit != null ? money(m.profit, 2) : '—'}</strong>{m.margin != null && <small>{Math.round(m.margin * 100)}% margin</small>}</div>
        <div><span>Still owed</span><strong>{money(m.outstanding, 2)}</strong></div>
      </div>
      <div className="adm-grid2">
        {MONEY_FIELDS.map(([k, label, help]) => (
          <label key={k} className="adm-field"><span>{label}</span><input inputMode="decimal" placeholder={k === 'final_price' ? String(Math.max(0, (current.total ?? 0) - (order.discount || 0)) || '') : k === 'supplier_cost' && current.cost_total ? String(current.cost_total) : ''} value={f[k]} onChange={set(k)} title={help} /></label>
        ))}
        <label className="adm-field"><span>Paid on</span><input type="date" value={f.paid_at} onChange={set('paid_at')} /></label>
        <label className="adm-field"><span>Payment note</span><input maxLength={1000} placeholder="e.g. Zelle, deposit 50%" value={f.payment_note} onChange={set('payment_note')} /></label>
      </div>
      {m.discount > 0 && <p className="adm-small adm-muted">Discount from the estimate: {money(m.discount, 2)}</p>}
      {err && <p className="adm-error" role="alert">{err}</p>}
      {msg && <p className="adm-notice" role="status">{msg}</p>}
      <button className="adm-btn adm-btn-primary" disabled={busy || !dirty} onClick={save}>{busy ? 'Saving…' : 'Save money details'}</button>
    </div>
  );
}
