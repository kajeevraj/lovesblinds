import { useState } from 'react';
import { explain } from '../lib/errors.js';
import { updateRow } from '../lib/db.js';
import { orderMoney } from '../financials/calc.js';
import { lineDetails } from '../../lib/lineDetails.js';
import { money, qtyOf } from './format.js';
import { fillCosts, saveVersion } from './api.js';

// The money side of one order: what the customer pays, what we pay, and what is left (profit, margin, markup), item by item,
// plus the boxes to record the agreed price, shipping and payments (migration 36). Empty boxes mean "use the estimate / the price-list cost".
export const MONEY_FIELDS = [
  ['final_price', 'Agreed price (products)', 'The price you and the customer agreed, after any discount. Empty = the estimate.'],
  ['shipping_charged', 'Shipping charged', 'Shipping we charge the customer.'],
  ['tax', 'Tax collected', 'Sales tax collected. It is passed on, so it is not income.'],
  ['supplier_cost', 'Supplier invoice', 'What the supplier actually charged. Empty = our price-list cost.'],
  ['shipping_cost', 'Shipping we paid', 'What shipping cost us.'],
  ['paid_amount', 'Paid so far', 'What the customer has paid.'],
];
const pct = (x) => (x == null ? '—' : `${(x * 100).toFixed(x * 100 < 10 ? 1 : 0)}%`);

export default function MoneyCard({ order, current, onSaved }) {
  const has = order.final_price !== undefined;                     // false until migration 36 has been run
  const init = () => Object.fromEntries([...MONEY_FIELDS.map(([k]) => [k, order[k] == null ? '' : String(order[k])]), ['paid_at', order.paid_at ? order.paid_at.slice(0, 10) : ''], ['payment_note', order.payment_note || '']]);
  const [f, setF] = useState(init);
  const [filling, setFilling] = useState(false);
  const [typing, setTyping] = useState(null);                       // { kind: 'margin' | 'markup', t }: what is being typed in one of those two boxes
  const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  if (!has) return <div className="adm-card"><h2 className="adm-h2">Money</h2><p className="adm-muted adm-small">Recording the agreed price, shipping and payments needs migration 36 in Supabase.</p></div>;

  const num = (k) => (f[k].trim() === '' ? null : Number(f[k].replace(/[$,]/g, '')));
  const draft = { ...order, ...Object.fromEntries(MONEY_FIELDS.map(([k]) => [k, num(k)])) };
  const m = orderMoney(draft, current);
  const dirty = JSON.stringify(f) !== JSON.stringify(init());
  const gross = Number(current.total) || 0;
  const adjust = m.isFinal ? m.revenue - m.estimate : 0;
  const income = m.revenue + m.shipping;
  const markupPct = m.markup != null ? (m.markup - 1) : null;
  const costTotal = m.costKnown ? m.cost + m.shipCost : null;

  const save = async () => {
    setErr(''); setMsg('');
    const patch = {};
    for (const [k, label] of MONEY_FIELDS) {
      const v = num(k);
      if (v != null && !(v >= 0)) { setErr(`${label} is not an amount.`); return; }
      patch[k] = v;
    }
    patch.paid_at = f.paid_at ? new Date(`${f.paid_at}T12:00:00`).toISOString() : null;
    patch.payment_note = f.payment_note.trim() || null;
    setBusy(true);
    try { const row = await updateRow('sent_orders', order.id, patch); onSaved({ id: row.id, ...patch }); setMsg('Saved.'); } catch (e) { setErr(explain(e)); }
    setBusy(false);
  };
  const needCost = (current.lines || []).filter((l) => l.price?.kind === 'price' && l.cost?.unit == null && l.productName !== 'Zigbee hub').length;
  const fill = async () => {
    setErr(''); setMsg(''); setFilling(true);
    try {
      const r = await fillCosts(current.lines);
      if (!r.filled) { setErr('The price lists have no cost for these items (custom size or price on request). You can type our cost in Edit order.'); setFilling(false); return; }
      const row = await saveVersion(order.id, { customer: current.customer, lines: r.lines, notes: current.notes, totals: r.totals, reason: 'Added our supplier cost from the price lists (customer prices unchanged)' });
      onSaved({ id: order.id, current_version: row.version });
    } catch (e) { setErr(explain(e)); }
    setFilling(false);
  };
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setMsg(''); };
  // Margin and markup are editable: typing either one works out the agreed price for the products (the "Agreed price" box below), and Save keeps it.
  //   markup = agreed price / cost;  margin = profit / (agreed price + shipping charged), profit = agreed price + shipping charged - cost - shipping we paid
  const setRate = (kind) => (e) => {
    const t = e.target.value; setTyping({ kind, t }); setMsg('');
    const v = Number(t) / 100;
    if (t.trim() === '' || !Number.isFinite(v) || !m.costKnown || !(m.cost > 0)) return;
    let price = null;
    if (kind === 'markup' && v >= 0) price = m.cost * (1 + v);
    if (kind === 'margin' && v >= 0 && v < 1) price = (m.cost + m.shipCost) / (1 - v) - m.shipping;
    if (price != null && price >= 0) setF((x) => ({ ...x, final_price: String(Math.round(price * 100) / 100) }));
  };
  const rateShown = (kind, x) => (typing?.kind === kind ? typing.t : x == null ? '' : String(Math.round(x * 1000) / 10));
  const canRate = m.costKnown && m.cost > 0;
  const lines = current.lines || [];

  return (
    <div className="adm-card">
      <h2 className="adm-h2">Money</h2>
      <div className="adm-money adm-money-4">
        <div><span>Profit</span><strong>{m.profit != null ? money(m.profit, 2) : '—'}</strong><small>{m.costKnown ? (m.isFinal ? 'on the agreed price' : 'on the estimate') : 'cost not known'}</small></div>
        <div><span>Margin</span>{canRate ? <strong className="adm-money-edit"><input type="number" step="0.1" min="0" max="99.9" aria-label="Margin %" value={rateShown('margin', m.margin)} onChange={setRate('margin')} onBlur={() => setTyping(null)} />%</strong> : <strong>{pct(m.margin)}</strong>}<small>profit ÷ what they pay</small></div>
        <div><span>Markup</span>{canRate ? <strong className="adm-money-edit"><input type="number" step="0.1" min="0" aria-label="Markup %" value={rateShown('markup', markupPct)} onChange={setRate('markup')} onBlur={() => setTyping(null)} />%</strong> : <strong>{markupPct != null ? pct(markupPct) : '—'}</strong>}<small>{m.markup != null ? `price = ${m.markup.toFixed(2)} × cost` : 'price over cost'}</small></div>
        <div><span>Still owed</span><strong>{money(m.outstanding, 2)}</strong><small>{m.paid > 0 ? `${money(m.paid, 2)} paid` : 'nothing paid yet'}</small></div>
      </div>

      {needCost > 0 && (
        <div className="adm-callout adm-card">
          <p><strong>{needCost} item{needCost === 1 ? ' has' : 's have'} no supplier cost saved.</strong> This order was sent before costs were recorded. Fill them in from the current price lists: the customer's prices stay exactly as they were, and this adds a new version.</p>
          <button className="adm-btn adm-btn-primary" disabled={filling} onClick={fill}>{filling ? 'Working it out…' : 'Fill in our costs'}</button>
        </div>
      )}

      <div className="adm-ledger">
        <table className="adm-table adm-ledger-table"><tbody>
          <tr className="adm-ledger-head"><th colSpan={2}>What the customer pays</th></tr>
          <tr><td>Estimate for the products</td><td>{gross > 0 ? money(gross, 2) : 'by email'}</td></tr>
          {m.promo > 0 && <tr><td>Promo code {m.promoCode}</td><td>−{money(m.promo, 2)}</td></tr>}
          {adjust !== 0 && <tr><td>Agreed price difference</td><td>{adjust < 0 ? '−' : '+'}{money(Math.abs(adjust), 2)}</td></tr>}
          <tr><td>Products ({m.isFinal ? 'agreed' : 'estimate'})</td><td>{money(m.revenue, 2)}</td></tr>
          {m.shipping > 0 && <tr><td>Shipping charged</td><td>{money(m.shipping, 2)}</td></tr>}
          <tr className="adm-ledger-sum"><td>Total we earn</td><td>{money(income, 2)}</td></tr>
          {m.tax > 0 && <tr><td className="adm-muted">Tax collected (passed on, not income)</td><td className="adm-muted">{money(m.tax, 2)}</td></tr>}
          <tr className="adm-ledger-head"><th colSpan={2}>What we pay</th></tr>
          <tr><td>Supplier cost ({order.supplier_cost != null || f.supplier_cost.trim() ? 'invoice' : 'price list'})</td><td>{m.costKnown ? money(m.cost, 2) : 'not known'}</td></tr>
          {m.shipCost > 0 && <tr><td>Shipping we paid</td><td>{money(m.shipCost, 2)}</td></tr>}
          <tr className="adm-ledger-sum"><td>Total cost</td><td>{costTotal != null ? money(costTotal, 2) : 'not known'}</td></tr>
          <tr className="adm-ledger-result"><td>Profit</td><td>{m.profit != null ? money(m.profit, 2) : '—'}</td></tr>
        </tbody></table>
      </div>

      {lines.length > 0 && (
        <>
          <h3 className="adm-h3">Item by item (price list)</h3>
          <table className="adm-table adm-table-flat"><thead><tr><th>Item</th><th>Customer price</th><th>Our cost</th><th>Profit</th><th>Margin</th><th>Markup</th></tr></thead><tbody>
            {lines.map((l, i) => {
              const q = qtyOf(l);
              const price = l.price?.kind === 'price' ? l.price.unit * q : null;
              const cost = l.cost?.unit != null ? l.cost.unit * q : null;
              const profit = price != null && cost != null ? price - cost : null;
              return (
                <tr key={l.uid || i}>
                  <td data-label="Item">{i + 1}. {lineDetails(l).title}<div className="adm-small adm-muted">{q} × {l.productName === 'Zigbee hub' ? 'hub' : 'blind'}{l.roomLabel ? ` · ${l.roomLabel}` : ''}</div></td>
                  <td data-label="Customer price">{price != null ? money(price, 2) : 'by email'}</td>
                  <td data-label="Our cost">{cost != null ? money(cost, 2) : '—'}</td>
                  <td data-label="Profit">{profit != null ? money(profit, 2) : '—'}</td>
                  <td data-label="Margin">{profit != null && price > 0 ? pct(profit / price) : '—'}</td>
                  <td data-label="Markup">{price != null && cost > 0 ? `${(price / cost).toFixed(2)}×` : '—'}</td>
                </tr>
              );
            })}
          </tbody></table>
        </>
      )}

      <h3 className="adm-h3">Record what was agreed and paid</h3>
      <div className="adm-grid3">
        {MONEY_FIELDS.map(([k, label, help]) => (
          <label key={k} className="adm-field"><span>{label}</span><input inputMode="decimal" placeholder={k === 'final_price' ? String(Math.max(0, gross - (order.discount || 0)) || '') : k === 'supplier_cost' && current.cost_total ? String(current.cost_total) : ''} value={f[k]} onChange={set(k)} title={help} /><small className="adm-muted">{help}</small></label>
        ))}
        <label className="adm-field"><span>Paid on</span><input type="date" value={f.paid_at} onChange={set('paid_at')} /></label>
        <label className="adm-field adm-span2"><span>Payment note</span><input maxLength={1000} placeholder="e.g. Zelle, deposit 50%" value={f.payment_note} onChange={set('payment_note')} /></label>
      </div>
      {err && <p className="adm-error" role="alert">{err}</p>}
      {msg && <p className="adm-notice" role="status">{msg}</p>}
      <button className="adm-btn adm-btn-primary" disabled={busy || !dirty} onClick={save}>{busy ? 'Saving…' : 'Save money details'}</button>
    </div>
  );
}
