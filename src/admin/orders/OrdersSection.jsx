import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { explain } from '../lib/errors.js';
import { updateRow, deleteRow } from '../lib/db.js';
import { loadVersions, downloadSheet, selectOrders } from './api.js';
import OrderEditor from './OrderEditor.jsx';
import ItemsCard from './ItemsCard.jsx';
import MoneyCard from './MoneyCard.jsx';
import StatusPicker from './StatusPicker.jsx';
import {
  STATUSES, statusLabel, when, whenShort, itemCount, totalText, sizeText, qtyOf, address, diffVersions,
} from './format.js';

export { STATUSES };

// Deleting an order moves it to Orders > Deleted (migration 39): nothing is erased, and it can be restored.
async function trashOrder(order) {
  const who = order.customer?.name || 'this customer';
  if (!window.confirm(`Delete the order from ${who}?\n\nIt moves to the Deleted list, where you can restore it any time.`)) return null;
  try { return await updateRow('sent_orders', order.id, { deleted_at: new Date().toISOString() }); }
  catch (e) { throw new Error(/deleted_at/.test(e?.message || '') ? 'Deleting needs migration 39 in Supabase (it adds the Deleted list).' : explain(e)); }
}
async function restoreOrder(order) { return updateRow('sent_orders', order.id, { deleted_at: null }); }
async function purgeOrder(order) {
  const who = order.customer?.name || 'this customer';
  if (!window.confirm(`Delete the order from ${who} FOR GOOD?\n\nThe order and all of its saved versions are erased and cannot be brought back.`)) return false;
  await deleteRow('sent_orders', order.id);
  return true;
}
const net = (total, o) => (total > 0 ? Math.max(0, total - (Number(o.discount) || 0)) : total);

// Orders the site accepted (table sent_orders, migration 14). The order as the customer sent it never changes (Version 1);
// an admin's edit is saved as a new version (order_versions, migration 35) and the newest version is the current one.
const LIMIT = 200;
const COLUMNS = 'id,created_at,updated_at,customer,lines,notes,total,by_email_count,customer_copy,status,admin_note,remote_overrides,qty_overrides,current_version';
const DELETED_COLUMNS = 'deleted_at,deleted_by';      // migration 39
const PROMO_COLUMNS = 'promo_code,discount';      // migration 37
const MONEY_COLUMNS = 'final_price,shipping_charged,shipping_cost,tax,supplier_cost,paid_amount,paid_at,payment_note';      // migration 36
const COLUMNS_OLD = 'id,created_at,updated_at,customer,lines,notes,total,by_email_count,customer_copy,status,admin_note,remote_overrides,qty_overrides';   // before migration 35

export default function OrdersSection({ sub, go }) {
  const [orders, setOrders] = useState(null);
  const [trash, setTrash] = useState([]);              // deleted orders (migration 39)
  const [latest, setLatest] = useState({});          // order id -> its newest saved version (total, customer), for the list
  const [error, setError] = useState('');
  const statusSub = sub && sub.startsWith('status:') ? sub.slice(7) : null;       // /admin?s=orders&id=status:new opens the list on that status
  const [filter, setFilter] = useState(statusSub && STATUSES.some((x) => x.id === statusSub) ? statusSub : 'all');
  useEffect(() => { if (statusSub && STATUSES.some((x) => x.id === statusSub)) setFilter(statusSub); }, [statusSub]);
  const [q, setQ] = useState('');
  const [note, setNote] = useState('');

  const reload = useCallback(async () => {
    let data;
    const tiers = [`${COLUMNS},${MONEY_COLUMNS},${PROMO_COLUMNS},${DELETED_COLUMNS}`, `${COLUMNS},${MONEY_COLUMNS},${PROMO_COLUMNS}`, `${COLUMNS},${MONEY_COLUMNS}`, COLUMNS, COLUMNS_OLD];
    try { ({ data } = await selectOrders(tiers, LIMIT)); }
    catch (err) { setError(/sent_orders/.test(err.message || '') ? 'The orders table is not set up yet (run migration 14 in Supabase).' : explain(err)); return; }
    setOrders(data); setError('');
    selectOrders(tiers, LIMIT, undefined, { deleted: true }).then((r) => setTrash(r.data || []), () => setTrash([]));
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
    const c = { all: orders?.length || 0, deleted: trash.length };
    for (const s of STATUSES) c[s.id] = (orders || []).filter((o) => o.status === s.id).length;
    return c;
  }, [orders, trash]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (filter === 'deleted' ? trash : (orders || [])).filter((o) => (filter === 'deleted' || filter === 'all' || o.status === filter)
      && (!needle || `${view(o).customer?.name || ''} ${view(o).customer?.email || ''} ${o.customer?.name || ''}`.toLowerCase().includes(needle)));
  }, [orders, trash, latest, filter, q]);     // eslint-disable-line react-hooks/exhaustive-deps

  if (error && !orders) return <div className="adm-card"><h1>Orders</h1><p className="adm-error" role="alert">{error}</p><button className="adm-btn" onClick={reload}>Try again</button></div>;
  if (!orders) return <p className="adm-muted" aria-busy="true">Loading orders…</p>;

  const current = sub && !statusSub && (orders.find((o) => o.id === sub) || trash.find((o) => o.id === sub));
  if (sub && !statusSub && !current) return <div className="adm-card"><h1>Order not found</h1><p className="adm-muted">It may have been deleted, or it is older than the newest {LIMIT}.</p><button className="adm-btn" onClick={() => go('orders')}>← All orders</button></div>;
  if (current) {
    return <OrderDetail key={current.id} order={current} onBack={() => go('orders')}
      onTrashed={() => { setNote('Order deleted. You can restore it from the Deleted tab.'); reload(); go('orders'); }}
      onRestored={() => { setNote('Order restored.'); setFilter('all'); reload(); go('orders'); }}
      onPurged={(id) => { setTrash((list) => list.filter((o) => o.id !== id)); setNote('Order deleted for good.'); setFilter('deleted'); go('orders'); }}
      onChanged={(row) => { setOrders((list) => list.map((o) => (o.id === row.id ? { ...o, ...row } : o))); if (row.current_version) reload(); }} />;
  }

  return (
    <div>
      <div className="adm-head"><div><h1>Orders</h1><p className="adm-muted adm-sub">Every order sent from the site, newest first. Totals are the estimates; edited orders show their current version.</p></div>
        <div className="adm-head-actions"><a className="adm-btn adm-btn-primary" href="/order?for=customer" target="_blank" rel="noopener" title="Opens the site in a new tab. Add the customer's shades from the product pages, then check out with their details.">New order for a customer</a></div></div>
      {error && <p className="adm-error" role="alert">{error}</p>}
      {note && <p className="adm-notice" role="status">{note}</p>}
      <div className="adm-bar adm-order-bar">
        <div className="adm-tabs adm-pills" role="group" aria-label="Filter by status">
          <button className={filter === 'all' ? 'is-current' : ''} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All ({counts.all})</button>
          {STATUSES.map((s) => <button key={s.id} className={filter === s.id ? 'is-current' : ''} aria-pressed={filter === s.id} onClick={() => setFilter(s.id)}>{s.label} ({counts[s.id]})</button>)}
          <button className={`adm-pill-quiet${filter === 'deleted' ? ' is-current' : ''}`} aria-pressed={filter === 'deleted'} onClick={() => setFilter('deleted')}>Deleted ({counts.deleted})</button>
        </div>
        <label className="adm-field adm-order-search"><span className="adm-sr">Search by name or email</span>
          <input type="search" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      {orders.length >= LIMIT && <p className="adm-muted adm-small">Showing the newest {LIMIT} orders.</p>}
      {!shown.length ? <div className="adm-empty">{filter === 'deleted' ? 'No deleted orders. When you delete an order it waits here, and you can restore it.' : orders.length ? 'No orders match.' : 'No orders yet. Orders sent from the site appear here.'}</div> : (
        <table className="adm-table adm-table-hover"><thead><tr><th>Date</th><th>Customer</th><th>Items</th><th>Estimated total</th><th>{filter === 'deleted' ? 'Deleted' : 'Status'}</th></tr></thead><tbody>
          {shown.map((o) => {
            const v = view(o);
            return (
              <tr key={o.id} onClick={(e) => { if (!e.target.closest('button,a')) go('orders', o.id); }}>
                <td data-label="Date">{whenShort(o.created_at)}</td>
                <td data-label="Customer" className="adm-name"><button className="adm-link" onClick={() => go('orders', o.id)}>{v.customer?.name || '(no name)'}</button><div className="adm-small adm-muted">{v.customer?.email}</div>{o.customer?.enteredBy && <span className="adm-badge adm-badge-quiet" title={`Entered by ${o.customer.enteredBy}`}>Entered by us</span>}</td>
                <td data-label="Items">{itemCount(v.lines)} {itemCount(v.lines) === 1 ? 'blind' : 'blinds'}</td>
                <td data-label="Estimated total">{totalText(net(v.total, o), v.by_email_count)}{o.promo_code && o.discount > 0 && <span className="adm-tag" title={`Promo code ${o.promo_code}`}>{o.promo_code}</span>}{o.current_version > 1 && <span className="adm-tag" title="Edited by us after it was sent">Edited · v{o.current_version}</span>}</td>
                <td data-label={filter === 'deleted' ? 'Deleted' : 'Status'}>{filter === 'deleted' ? <>{whenShort(o.deleted_at)}<div className="adm-small adm-muted">{o.deleted_by || ''}</div></> : <span className={`adm-badge adm-status-${o.status}`}>{statusLabel(o.status)}</span>}</td>
              </tr>
            );
          })}
        </tbody></table>
      )}
    </div>
  );
}

function OrderDetail({ order, onBack, onChanged, onTrashed, onRestored, onPurged }) {
  const trashed = !!order.deleted_at;
  const [versions, setVersions] = useState(null);
  const [ready, setReady] = useState(true);              // false until migration 35 has been run
  const [pick, setPick] = useState(null);                // the version number on screen
  const [editing, setEditing] = useState(false);
  const [editDirty, setEditDirty] = useState(false);
  const leaveEditor = () => { if (editDirty && !window.confirm('Leave without saving? The changes you made to this order will be lost.')) return; setEditDirty(false); setEditing(false); };
  const [loadErr, setLoadErr] = useState('');
  const [sheetBusy, setSheetBusy] = useState(false); const [sheetErr, setSheetErr] = useState('');
  const [delBusy, setDelBusy] = useState(false);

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
        <button className="adm-btn adm-btn-sm" onClick={leaveEditor}>← Back to the order</button>
        <div className="adm-head adm-order-head"><div><h1>Edit order</h1><p className="adm-muted adm-sub">{c.name} · sent {when(order.created_at)} · editing from Version {latestV.version}</p></div></div>
        <OrderEditor order={order} base={latestV} onCancel={leaveEditor} onDirty={setEditDirty}
          onSaved={async (row) => { setEditDirty(false); setEditing(false); setPick(row.version); await load(); onChanged({ id: order.id, current_version: row.version }); }} />
      </div>
    );
  }

  const download = async () => {
    setSheetBusy(true); setSheetErr('');
    try { await downloadSheet(order, v); } catch (e) { setSheetErr(explain(e)); }
    setSheetBusy(false);
  };

  const del = async () => {
    setDelBusy(true); setSheetErr('');
    try { if (await trashOrder(order)) { onTrashed(); return; } } catch (e) { setSheetErr(e.message); }
    setDelBusy(false);
  };
  const restore = async () => {
    setDelBusy(true); setSheetErr('');
    try { await restoreOrder(order); onRestored(); return; } catch (e) { setSheetErr(explain(e)); }
    setDelBusy(false);
  };
  const purge = async () => {
    setDelBusy(true); setSheetErr('');
    try { if (await purgeOrder(order)) { onPurged(order.id); return; } } catch (e) { setSheetErr(explain(e)); }
    setDelBusy(false);
  };

  return (
    <div>
      <button className="adm-btn adm-btn-sm" onClick={onBack}>← All orders</button>
      <div className="adm-head adm-order-head">
        <div>
          <h1>{c.name || '(no name)'} <span className={`adm-badge adm-status-${order.status}`}>{statusLabel(order.status)}</span>{order.customer?.enteredBy && <span className="adm-badge adm-badge-quiet" title={order.customer.enteredBy}>Entered by us</span>}</h1>
          <p className="adm-muted adm-sub">Sent {when(order.created_at)}{versions.length > 1 ? ` · ${versions.length} versions` : ''}</p>
        </div>
        <div className="adm-head-actions">
          <button className="adm-btn" onClick={download} disabled={sheetBusy}>{sheetBusy ? 'Preparing…' : `Order sheet (v${v.version})`}</button>
          {trashed ? <>
            <button className="adm-btn adm-btn-primary" onClick={restore} disabled={delBusy}>{delBusy ? 'Working…' : 'Restore order'}</button>
            <button className="adm-btn adm-btn-danger-quiet" onClick={purge} disabled={delBusy}>Delete for good</button>
          </> : <>
            <button className="adm-btn adm-btn-primary" onClick={() => setEditing(true)} disabled={!ready} title={ready ? '' : 'Run migration 35 in Supabase first'}>Edit order</button>
            <button className="adm-btn adm-btn-danger-quiet" onClick={del} disabled={delBusy}>{delBusy ? 'Deleting…' : 'Delete'}</button>
          </>}
        </div>
      </div>
      {sheetErr && <p className="adm-error" role="alert">{sheetErr}</p>}
      {trashed && <p className="adm-callout adm-card">This order was deleted on {when(order.deleted_at)}{order.deleted_by ? ` by ${order.deleted_by}` : ''}. It is kept as it was. Restore it to work on it again.</p>}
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
          <MoneyCard order={order} current={latestV} onSaved={onChanged} />
        </div>
        <div className="adm-detail-side">
          <StatusCard order={order} onSaved={onChanged} />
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
      <StatusPicker value={status} onChange={(v) => { setStatus(v); setMsg(''); }} />
      <label className="adm-field"><span>Our notes (only admins see these)</span>
        <textarea rows={4} maxLength={5000} value={note} onChange={(e) => { setNote(e.target.value); setMsg(''); }} /></label>
      {err && <p className="adm-error" role="alert">{err}</p>}
      {msg && <p className="adm-notice" role="status">{msg}</p>}
      <button className="adm-btn adm-btn-primary" disabled={busy || !dirty} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
    </div>
  );
}
