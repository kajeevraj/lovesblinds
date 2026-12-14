import { useEffect, useMemo, useState } from 'react';
import { formatInches, parseInches } from '../../lib/inches.js';
import { REMOTE_NAME, REMOTE_TYPES } from '../../lib/remote.js';
import { MAX_QTY } from '../../lib/limits.js';
import { explain } from '../lib/errors.js';
import { priceLines, saveVersion, colorsForLine } from './api.js';
import { money, qtyOf, totalText, uidOf, colorText } from './format.js';
import { optionFields, changeOption } from './options.js';
import { lineDetails } from '../../lib/lineDetails.js';
import { MarkupMarginInputs, marginOfMarkup } from '../pricing/Markups.jsx';

// Edits a copy of the current version and saves it as a new version. Nothing here changes the version it started from.
// Each save works every price and cost out again on the server (api/admin-order.js), with the admin's manual price or cost
// kept where one was typed.
const ADDRESS_FIELDS = [['street', 'Street'], ['apt', 'Apt / suite'], ['city', 'City'], ['state', 'State'], ['zip', 'ZIP / postcode'], ['country', 'Country']];
const blankMoney = (v) => (v == null ? '' : String(v));
const r1 = (v) => Math.round(v * 10) / 10;

export default function OrderEditor({ order, base, onCancel, onSaved, onDirty }) {
  const [customer, setCustomer] = useState(() => structuredClone(base.customer || {}));
  const [notes, setNotes] = useState(base.notes || '');
  const [lines, setLines] = useState(() => base.lines.map((l, i) => ({ ...structuredClone(l), uid: uidOf(l, i), _w: formatInches(l.width), _h: formatInches(l.length), _price: blankMoney(l.priceOverride), _cost: blankMoney(l.costOverride), _mk: blankMoney(l.markupOverride) })));
  // the markup for the whole order: shown when every item has the same one; setting it sets every item's
  const [orderMk, setOrderMk] = useState(() => { const v = [...new Set(base.lines.map((l) => blankMoney(l.markupOverride)))]; return v.length === 1 ? v[0] : ''; });
  const [reason, setReason] = useState('');
  const [preview, setPreview] = useState(null);           // the server's answer for the lines as they are now
  const [busy, setBusy] = useState(''); const [err, setErr] = useState('');

  const touch = () => onDirty?.(true);
  const setLine = (uid, patch) => { touch(); setLines((ls) => ls.map((l) => (l.uid === uid ? { ...l, ...patch } : l))); setPreview(null); };
  const setCust = (patch) => { touch(); setCustomer((c) => ({ ...c, ...patch })); };
  const setAddr = (patch) => { touch(); setCustomer((c) => ({ ...c, address: { ...(c.address || {}), ...patch } })); };

  // the lines as the server gets them (sizes from the boxes, manual amounts as numbers)
  const outgoing = () => {
    const bad = [];
    const out = lines.map((l, i) => {
      const { _w, _h, _price, _cost, _mk, ...rest } = l;
      const w = l.width != null || _w ? parseInches(_w) : null, h = l.length != null || _h ? parseInches(_h) : null;
      if ((l.width != null || _w) && w == null) bad.push(`Item ${i + 1}: the width is not a size.`);
      if ((l.length != null || _h) && h == null) bad.push(`Item ${i + 1}: the length is not a size.`);
      const po = _price === '' ? null : Number(_price), co = _cost === '' ? null : Number(_cost);
      if (po != null && !(po >= 0)) bad.push(`Item ${i + 1}: the manual price is not a number.`);
      if (co != null && !(co >= 0)) bad.push(`Item ${i + 1}: the manual cost is not a number.`);
      const mo = _mk === '' || _mk == null ? null : Number(_mk);
      if (mo != null && !(mo >= 0 && mo <= 1000)) bad.push(`Item ${i + 1}: the markup must be 0 to 1000 percent.`);
      return { ...rest, width: w ?? rest.width, length: h ?? rest.length, priceOverride: po, costOverride: co, markupOverride: mo };
    });
    if (!out.length) bad.push('An order needs at least one item. To drop the whole order, set its status to Cancelled.');
    if (bad.length) throw new Error(bad.join(' '));
    return out;
  };

  const check = async () => {
    setErr(''); setBusy('price');
    try { setPreview(await priceLines(outgoing())); } catch (e) { setErr(explain(e)); }
    setBusy('');
  };

  const save = async () => {
    setErr('');
    if (!reason.trim()) { setErr('Say in a few words what changed and why (for example "Customer asked for 2 in wider").'); return; }
    setBusy('save');
    try {
      const priced = preview || await priceLines(outgoing());
      const row = await saveVersion(order.id, { customer, lines: priced.lines, notes: notes.trim(), totals: priced.totals, reason: reason.trim() });
      onSaved(row);
    } catch (e) { setErr(explain(e)); setBusy(''); }
  };

  const shown = preview ? preview.lines : null;
  const a = customer.address;

  return (
    <div className="adm-editor">
      <div className="adm-card adm-callout">
        <strong>Editing creates Version {Math.max(order.current_version || 1, base.version) + 1}.</strong> The order as the customer sent it (Version 1) and every earlier version stay as they are.
      </div>

      <div className="adm-card">
        <h2 className="adm-h2">Customer</h2>
        <div className="adm-grid3">
          <label className="adm-field"><span>Name</span><input value={customer.name || ''} maxLength={100} onChange={(e) => setCust({ name: e.target.value })} /></label>
          <label className="adm-field"><span>Email</span><input type="email" value={customer.email || ''} maxLength={200} onChange={(e) => setCust({ email: e.target.value })} /></label>
          <label className="adm-field"><span>Phone</span><input value={customer.phone || ''} maxLength={40} onChange={(e) => setCust({ phone: e.target.value })} /></label>
        </div>
        {a ? (
          <div className="adm-grid3">
            {ADDRESS_FIELDS.map(([k, label]) => <label key={k} className="adm-field"><span>{label}</span><input value={a[k] || ''} maxLength={200} onChange={(e) => setAddr({ [k]: e.target.value })} /></label>)}
          </div>
        ) : (
          <label className="adm-field"><span>Ship to</span><input value={customer.shipTo || ''} maxLength={300} onChange={(e) => setCust({ shipTo: e.target.value })} /></label>
        )}
        <label className="adm-field"><span>Customer’s notes</span><textarea rows={3} maxLength={2000} value={notes} onChange={(e) => { touch(); setNotes(e.target.value); }} /></label>
      </div>

      <div className="adm-card">
        <h2 className="adm-h2">Markup for this order</h2>
        <p className="adm-muted adm-small">Change the markup or the profit margin and the other follows. Every item is then priced from its cost (price = cost × (1 + markup), to the whole dollar). Leave it empty to use the price list. An item with a manual price keeps that price, and you can still give one item its own markup below.</p>
        <div className="adm-bar">
          <MarkupMarginInputs markupPct={orderMk} label="this order" onMarkup={(v) => { touch(); setOrderMk(v); setLines((ls) => ls.map((l) => ({ ...l, _mk: v }))); setPreview(null); }} />
          {orderMk !== '' && <button className="adm-btn adm-btn-sm adm-btn-quiet" onClick={() => { touch(); setOrderMk(''); setLines((ls) => ls.map((l) => ({ ...l, _mk: '' }))); setPreview(null); }}>Use the price list</button>}
        </div>
      </div>

      <div className="adm-card">
        <h2 className="adm-h2">Items</h2>
        <p className="adm-muted adm-small">Change anything about an item: size, colors, control, mount and the small options. Prices and costs are worked out again when you press “Check prices” or save. Type a manual price or cost only to override the price list.</p>
        <ol className="adm-edit-lines">
          {lines.map((l, i) => {
            const p = shown?.find((x) => x.uid === l.uid);
            return (
              <li key={l.uid} className="adm-edit-line">
                <div className="adm-edit-line-head">
                  <div><strong>{i + 1}. {lineDetails(l).title}</strong><div className="adm-small adm-muted">{[l.roomLabel, l.windowLabel].filter(Boolean).join(' · ') || 'No room named'}</div></div>
                  <button className="adm-btn adm-btn-sm adm-btn-danger-quiet" onClick={() => { touch(); setLines((ls) => ls.filter((x) => x.uid !== l.uid)); setPreview(null); }} aria-label={`Remove item ${i + 1}`}>Remove item</button>
                </div>
                <h3 className="adm-h3">Size and place</h3>
                <div className="adm-grid4">
                  {l.width != null || l.length != null ? <>
                    <label className="adm-field"><span>Width (in)</span><input value={l._w} onChange={(e) => setLine(l.uid, { _w: e.target.value })} aria-label={`Width of item ${i + 1}`} /></label>
                    <label className="adm-field"><span>Length (in)</span><input value={l._h} onChange={(e) => setLine(l.uid, { _h: e.target.value })} aria-label={`Length of item ${i + 1}`} /></label>
                  </> : null}
                  <label className="adm-field"><span>Quantity</span><input type="number" min="1" max={MAX_QTY} value={l.qty} onChange={(e) => setLine(l.uid, { qty: Math.max(1, Math.min(MAX_QTY, parseInt(e.target.value, 10) || 1)) })} aria-label={`Quantity of item ${i + 1}`} /></label>
                  <label className="adm-field"><span>Room</span><input value={l.roomLabel || ''} maxLength={100} onChange={(e) => setLine(l.uid, { roomLabel: e.target.value })} /></label>
                  <label className="adm-field"><span>Window</span><input value={l.windowLabel || ''} maxLength={100} onChange={(e) => setLine(l.uid, { windowLabel: e.target.value })} /></label>
                  {l.remote && (
                    <label className="adm-field"><span>Remote</span>
                      <select value={l.remoteOverride || ''} onChange={(e) => setLine(l.uid, { remoteOverride: e.target.value || undefined })}>
                        <option value="">Automatic{l.remote.auto || l.remote.name ? ` (${l.remote.auto || l.remote.name})` : ''}</option>
                        {REMOTE_TYPES.map((t) => <option key={t} value={t}>{REMOTE_NAME[t]}</option>)}
                      </select></label>
                  )}
                </div>
                {(l.selection?.picks || []).length > 0 && <>
                  <h3 className="adm-h3">Colors</h3>
                  {l.selection.picks.map((pk, k) => (
                    <ColorPick key={k} line={l} pick={pk} onPick={(sw) => {
                      const picks = l.selection.picks.map((x, j) => (j === k ? { ...x, swatchId: sw.id, code: sw.supplier_code, displayName: sw.display_name } : x));
                      setLine(l.uid, { selection: { ...l.selection, picks } });
                    }} />
                  ))}
                </>}
                {optionFields(l).length > 0 && <>
                  <h3 className="adm-h3">Options</h3>
                  <div className="adm-grid4">
                    {optionFields(l).map((f) => (
                      <label key={f.key} className="adm-field"><span>{f.label}</span>
                        <select value={f.value} onChange={(e) => setLine(l.uid, changeOption(l, f.key, e.target.value))} aria-label={`${f.label} of item ${i + 1}`}>
                          {f.options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                        </select></label>
                    ))}
                  </div>
                </>}
                <h3 className="adm-h3">Price</h3>
                <div className="adm-grid4">
                  <label className="adm-field"><span>Manual price each ($)</span><input inputMode="decimal" placeholder="price list" value={l._price} onChange={(e) => setLine(l.uid, { _price: e.target.value })} /></label>
                  <label className="adm-field"><span>Manual cost each ($)</span><input inputMode="decimal" placeholder="price list" value={l._cost} onChange={(e) => setLine(l.uid, { _cost: e.target.value })} /></label>
                  <div className="adm-field adm-span2"><span>Markup for this item</span><MarkupMarginInputs markupPct={l._mk ?? ''} label={`item ${i + 1}`} onMarkup={(v) => setLine(l.uid, { _mk: v })} /></div>
                  <label className="adm-field adm-span2"><span>Note on this item (admins only)</span><input value={l.adminNote || ''} maxLength={500} onChange={(e) => setLine(l.uid, { adminNote: e.target.value })} /></label>
                </div>
                {p && (
                  <p className="adm-edit-price">
                    Customer price: <strong>{p.price?.kind === 'price' ? `${money(p.price.unit)} each` : 'by email'}</strong>{p.price?.manual && <span className="adm-tag">manual</span>}{p.price?.byMarkup != null && <span className="adm-tag">by markup</span>}
                    {' · '}Our cost: <strong>{p.cost?.unit != null ? `${money(p.cost.unit, 2)} each` : 'check supplier'}</strong>{p.cost?.manual && <span className="adm-tag">manual</span>}
                    {p.price?.kind === 'price' && qtyOf(p) > 1 && <> · Line total {money(p.price.unit * qtyOf(p))}</>}
                    {p.price?.kind === 'price' && p.cost?.unit > 0 && <> · Markup {r1((p.price.unit / p.cost.unit - 1) * 100)}%, margin {r1(marginOfMarkup((p.price.unit / p.cost.unit - 1) * 100))}%</>}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="adm-card adm-savebar">
        {preview && (
          <div className="adm-edit-summary">
            <div><span className="adm-muted adm-small">Customer total</span><strong>{totalText(preview.totals.total, preview.totals.byEmail)}</strong></div>
            <div><span className="adm-muted adm-small">Our cost</span><strong>{preview.totals.costTotal > 0 ? money(preview.totals.costTotal, 2) : '—'}</strong></div>
            {preview.totals.costTotal > 0 && preview.totals.total > 0 && !preview.totals.byEmail && <div><span className="adm-muted adm-small">Profit</span><strong>{money(preview.totals.total - preview.totals.costTotal, 2)} ({r1(((preview.totals.total - preview.totals.costTotal) / preview.totals.total) * 100)}% margin)</strong></div>}
            <div><span className="adm-muted adm-small">Was</span><strong>{totalText(base.total, base.by_email_count)}</strong></div>
          </div>
        )}
        {preview?.warnings?.map((w) => <p key={w} className="adm-error" role="alert">{w}</p>)}
        <label className="adm-field"><span>What changed and why (saved with the version)</span><input value={reason} maxLength={1000} placeholder="e.g. Customer asked to change the living room color to Linen" onChange={(e) => { touch(); setReason(e.target.value); }} /></label>
        {err && <p className="adm-error" role="alert">{err}</p>}
        <div className="adm-bar">
          <button className="adm-btn" disabled={!!busy} onClick={check}>{busy === 'price' ? 'Checking…' : 'Check prices'}</button>
          <button className="adm-btn adm-btn-primary" disabled={!!busy} onClick={save}>{busy === 'save' ? 'Saving…' : 'Save as new version'}</button>
          <button className="adm-btn adm-btn-quiet" disabled={!!busy} onClick={onCancel}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

function ColorPick({ line, pick, onPick }) {
  const [open, setOpen] = useState(false);
  const [colors, setColors] = useState(null); const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const lineId = pick.line || line.category;
  useEffect(() => {
    if (!open || colors) return;
    colorsForLine(lineId).then(async (list) => (list.length || lineId === line.category ? list : colorsForLine(line.category))).then(setColors, (e) => setErr(explain(e)));
  }, [open, colors, lineId, line.category]);
  const found = useMemo(() => {
    const n = q.trim().toLowerCase();
    return (colors || []).filter((c) => !n || `${c.display_name} ${c.supplier_code}`.toLowerCase().includes(n)).slice(0, 40);
  }, [colors, q]);
  const role = pick.role || 'Color';
  return (
    <div className="adm-colorpick">
      <span className="adm-small"><strong>{role}:</strong> {pick.displayName || '—'} <span className="adm-muted">({pick.code || colorText(line)})</span></span>
      <button className="adm-btn adm-btn-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>{open ? 'Close' : 'Change color'}</button>
      {open && (
        <div className="adm-colorpick-panel">
          <label className="adm-field"><span className="adm-sr">Search colors</span><input type="search" autoFocus placeholder="Search name or code" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          {err && <p className="adm-error">{err}</p>}
          {!colors && !err ? <p className="adm-muted adm-small">Loading colors…</p> : (
            <ul className="adm-results">
              {found.map((c) => (
                <li key={c.id}><button className="adm-link" onClick={() => { onPick(c); setOpen(false); }}>{c.display_name} <span className="adm-muted">({c.supplier_code})</span>{!c.active && <span className="adm-tag">hidden</span>}</button></li>
              ))}
              {!found.length && <li className="adm-muted">No colors match.</li>}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
