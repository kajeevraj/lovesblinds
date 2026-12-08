import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { explain } from '../lib/errors.js';
import { ORIGINAL, statusLabel, whenShort } from '../orders/format.js';
import { orderMoney, summarize, byMonth, byProductLine, rangeFor, inRange, toCsv, COUNTED } from './calc.js';

// Revenue, supplier cost, margin, markup, discounts and what is still owed: per order, per month and per product line.
// Reads sent_orders (with the money columns of migration 36) and the newest version of every edited order (migration 35).
const RANGES = [
  { id: 'this-month', label: 'This month' }, { id: 'last-month', label: 'Last month' }, { id: 'last-30', label: 'Last 30 days' },
  { id: 'last-90', label: 'Last 90 days' }, { id: 'this-year', label: 'This year' }, { id: 'last-year', label: 'Last year' }, { id: 'all', label: 'All time' },
];
const MONEY_COLS = 'final_price,shipping_charged,shipping_cost,tax,supplier_cost,paid_amount,paid_at';
const BASE_COLS = 'id,created_at,customer,lines,total,by_email_count,status,current_version,remote_overrides,qty_overrides';
const usd = (v, dp = 0) => (v == null ? '—' : `${v < 0 ? '−' : ''}$${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })}`);
const pct = (v) => (v == null ? '—' : `${(v * 100).toFixed(1)}%`);
const times = (v) => (v == null ? '—' : `${v.toFixed(2)}×`);
const SERIES = [{ key: 'revenue', label: 'Revenue', color: '#257de0' }, { key: 'cost', label: 'Supplier cost', color: '#f47230' }];

export async function loadMoney() {
  let { data, error } = await supabase.from('sent_orders').select(`${BASE_COLS},${MONEY_COLS}`).order('created_at', { ascending: false }).limit(2000);
  let ready = true;
  if (error && /final_price|shipping|supplier_cost|paid_|tax/.test(error.message || '')) { ready = false; ({ data, error } = await supabase.from('sent_orders').select(BASE_COLS).order('created_at', { ascending: false }).limit(2000)); }
  if (error) throw error;
  const edited = data.filter((o) => o.current_version > 1).map((o) => o.id);
  const latest = {};
  if (edited.length) {
    const { data: vs, error: e2 } = await supabase.from('order_versions').select('order_id,version,total,cost_total,by_email_count,customer,lines').in('order_id', edited);
    if (e2) throw e2;
    for (const v of vs) if (!latest[v.order_id] || latest[v.order_id].version < v.version) latest[v.order_id] = v;
  }
  return { list: data.map((o) => orderMoney(o, latest[o.id] || ORIGINAL(o))), ready };
}

export default function FinancialsSection({ go }) {
  const [all, setAll] = useState(null); const [ready, setReady] = useState(true); const [err, setErr] = useState('');
  const [range, setRange] = useState('this-year');
  const [withNew, setWithNew] = useState(false);
  useEffect(() => { loadMoney().then((r) => { setAll(r.list); setReady(r.ready); }, (e) => setErr(explain(e))); }, []);

  const list = useMemo(() => (all || []).filter((m) => inRange(m.created_at, rangeFor(range)) && (m.counted || (withNew && m.status === 'new'))), [all, range, withNew]);
  const t = useMemo(() => summarize(list), [list]);
  const months = useMemo(() => byMonth(list), [list]);
  const lines = useMemo(() => byProductLine(list), [list]);
  const pending = useMemo(() => summarize((all || []).filter((m) => m.status === 'new' && inRange(m.created_at, rangeFor(range)))), [all, range]);

  if (err) return <div><h1>Financials</h1><p className="adm-error" role="alert">{err}</p></div>;
  if (!all) return <p className="adm-muted" aria-busy="true">Loading financials…</p>;

  const exportCsv = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([toCsv(list)], { type: 'text/csv' }));
    a.download = `lovesblinds-financials-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
  };

  return (
    <div>
      <div className="adm-head">
        <div><h1>Financials</h1><p className="adm-muted adm-sub">Confirmed, ordered and shipped orders{withNew ? ', plus new ones' : ''}, by the date they were sent.</p></div>
        <div className="adm-head-actions"><button className="adm-btn" onClick={exportCsv} disabled={!list.length}>Export CSV</button></div>
      </div>
      {!ready && <p className="adm-callout adm-card">Recording final prices, shipping and payments needs migration 36 in Supabase. Until then everything below uses the estimates.</p>}
      <div className="adm-bar adm-fin-bar">
        <div className="adm-tabs adm-pills" role="group" aria-label="Date range">
          {RANGES.map((r) => <button key={r.id} className={range === r.id ? 'is-current' : ''} aria-pressed={range === r.id} onClick={() => setRange(r.id)}>{r.label}</button>)}
        </div>
        <label className="adm-check"><input type="checkbox" checked={withNew} onChange={(e) => setWithNew(e.target.checked)} /> Include new (unconfirmed) orders</label>
      </div>

      <div className="adm-stats">
        <Stat label="Revenue" value={usd(t.revenue + t.shipping)} note={`${t.orders} order${t.orders === 1 ? '' : 's'} · ${usd(t.average)} average`} />
        <Stat label="Supplier cost" value={usd(t.cost + t.shipCost)} note={t.shipCost ? `incl. ${usd(t.shipCost)} shipping` : 'products at our cost'} />
        <Stat label="Gross profit" value={usd(t.profit)} note={`margin ${pct(t.margin)}`} accent />
        <Stat label="Average markup" value={times(t.markup)} note="revenue ÷ supplier cost" />
        <Stat label="Discounts given" value={usd(t.discount)} note="estimate minus agreed price" />
        <Stat label="Still owed" value={usd(t.outstanding)} note={`${usd(t.paid)} paid so far`} />
        <Stat label="Tax collected" value={usd(t.tax)} note="passed on, not revenue" />
        <Stat label="Waiting to confirm" value={usd(pending.revenue)} note={`${pending.orders} new order${pending.orders === 1 ? '' : 's'} (estimates)`} />
      </div>
      {(t.estimates > 0 || t.withCost < t.orders) && (
        <p className="adm-muted adm-small">
          {t.estimates > 0 && <>{t.estimates} of {t.orders} orders have no final price recorded, so their estimate is used. </>}
          {t.withCost < t.orders && <>{t.orders - t.withCost} order{t.orders - t.withCost === 1 ? ' has' : 's have'} no supplier cost (sent before Dec 8 2026, or priced by email) and {t.orders - t.withCost === 1 ? 'is' : 'are'} left out of profit, margin and markup.</>}
        </p>
      )}

      <div className="adm-card">
        <h2 className="adm-h2">By month</h2>
        {!months.length ? <div className="adm-empty">No orders in this range.</div> : <>
          <MonthChart months={months} />
          <table className="adm-table adm-compact adm-num"><thead><tr><th>Month</th><th>Orders</th><th>Revenue</th><th>Supplier cost</th><th>Profit</th><th>Margin</th><th>Discounts</th></tr></thead><tbody>
            {[...months].reverse().map((m) => (
              <tr key={m.key}><td data-label="Month">{m.label}</td><td data-label="Orders">{m.orders}</td><td data-label="Revenue">{usd(m.revenue + m.shipping)}</td><td data-label="Supplier cost">{usd(m.cost + m.shipCost)}</td><td data-label="Profit">{usd(m.profit)}</td><td data-label="Margin">{pct(m.margin)}</td><td data-label="Discounts">{usd(m.discount)}</td></tr>
            ))}
          </tbody></table>
        </>}
      </div>

      <div className="adm-card">
        <h2 className="adm-h2">By product line</h2>
        {!lines.length ? <div className="adm-empty">No orders in this range.</div> : (
          <table className="adm-table adm-compact adm-num"><thead><tr><th>Line</th><th>Units</th><th>Revenue</th><th>Supplier cost</th><th>Margin</th><th>Markup</th></tr></thead><tbody>
            {lines.map((l) => (
              <tr key={l.key}><td data-label="Line">{l.name}</td><td data-label="Units">{l.units}</td><td data-label="Revenue">{usd(l.revenue)}</td><td data-label="Supplier cost">{usd(l.cost)}</td><td data-label="Margin">{pct(l.margin)}</td><td data-label="Markup">{times(l.markup)}</td></tr>
            ))}
          </tbody></table>
        )}
        <p className="adm-muted adm-small">Shipping and tax are not split by line. An order’s agreed price is shared across its items in proportion to their estimates.</p>
      </div>

      <div className="adm-card">
        <h2 className="adm-h2">Orders</h2>
        {!list.length ? <div className="adm-empty">No orders in this range.</div> : (
          <table className="adm-table adm-compact adm-num adm-table-hover"><thead><tr><th>Date</th><th>Customer</th><th>Status</th><th>Revenue</th><th>Cost</th><th>Profit</th><th>Margin</th><th>Owed</th></tr></thead><tbody>
            {list.map((m) => (
              <tr key={m.id} onClick={() => go('orders', m.id)}>
                <td data-label="Date">{whenShort(m.created_at)}</td>
                <td data-label="Customer" className="adm-name"><button className="adm-link" onClick={(e) => { e.stopPropagation(); go('orders', m.id); }}>{m.name || '(no name)'}</button>{!m.isFinal && <span className="adm-tag adm-tag-quiet">estimate</span>}</td>
                <td data-label="Status"><span className={`adm-badge adm-status-${m.status}`}>{statusLabel(m.status)}</span></td>
                <td data-label="Revenue">{usd(m.revenue + m.shipping)}</td>
                <td data-label="Cost">{m.costKnown ? usd(m.cost + m.shipCost) : '—'}</td>
                <td data-label="Profit">{usd(m.profit)}</td>
                <td data-label="Margin">{pct(m.margin)}</td>
                <td data-label="Owed">{m.outstanding > 0 ? usd(m.outstanding) : <span className="adm-paid">Paid</span>}</td>
              </tr>
            ))}
          </tbody></table>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, note, accent }) {
  return <div className={`adm-stat${accent ? ' is-good' : ''}`}><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>;
}

// Revenue and supplier cost side by side for each month (one axis, dollars), with a hover tooltip. The table below is the table view.
function MonthChart({ months }) {
  const [hover, setHover] = useState(null);
  const W = 720, H = 220, P = { l: 56, r: 8, t: 10, b: 28 };
  const max = Math.max(1, ...months.map((m) => Math.max(m.revenue + m.shipping, m.cost + m.shipCost)));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / step) * step;
  const ticks = [0, top / 2, top];
  const bw = (W - P.l - P.r) / months.length;
  const barW = Math.max(3, Math.min(22, bw / 3));
  const y = (v) => P.t + (H - P.t - P.b) * (1 - v / top);
  const labelEvery = Math.ceil(months.length / 12);
  return (
    <div className="adm-chart">
      <div className="adm-legend">{SERIES.map((s) => <span key={s.key}><i style={{ background: s.color }} />{s.label}</span>)}</div>
      <div className="adm-chart-box">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Revenue and supplier cost by month">
          {ticks.map((t) => <g key={t}><line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} className="adm-grid-line" /><text x={P.l - 8} y={y(t) + 4} textAnchor="end" className="adm-axis">{usd(t)}</text></g>)}
          {months.map((m, i) => {
            const cx = P.l + bw * i + bw / 2;
            const vals = [m.revenue + m.shipping, m.cost + m.shipCost];
            return (
              <g key={m.key} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <rect x={P.l + bw * i} y={P.t} width={bw} height={H - P.t - P.b} fill={hover === i ? 'rgba(44,44,42,.05)' : 'transparent'} />
                {vals.map((v, k) => {
                  const h = Math.max(0, y(0) - y(v)); const x = cx - barW - 1 + k * (barW + 2);
                  return h > 0 && <path key={k} fill={SERIES[k].color} d={`M${x},${y(0)} v${-(h - Math.min(4, h))} q0,-${Math.min(4, h)} ${Math.min(4, barW / 2)},-${Math.min(4, h)} h${barW - 2 * Math.min(4, barW / 2)} q${Math.min(4, barW / 2)},0 ${Math.min(4, barW / 2)},${Math.min(4, h)} v${h - Math.min(4, h)} z`} />;
                })}
                {i % labelEvery === 0 && <text x={cx} y={H - 8} textAnchor="middle" className="adm-axis">{m.label.replace(/ (\d{2})(\d{2})$/, ' ’$2')}</text>}
              </g>
            );
          })}
          <line x1={P.l} x2={W - P.r} y1={y(0)} y2={y(0)} className="adm-base-line" />
        </svg>
        {hover != null && (
          <div className="adm-tip" style={{ left: `${((P.l + bw * hover + bw / 2) / W) * 100}%` }}>
            <strong>{months[hover].label}</strong>
            <div><i style={{ background: SERIES[0].color }} />Revenue {usd(months[hover].revenue + months[hover].shipping)}</div>
            <div><i style={{ background: SERIES[1].color }} />Supplier cost {usd(months[hover].cost + months[hover].shipCost)}</div>
            <div>Profit {usd(months[hover].profit)} · {pct(months[hover].margin)}</div>
          </div>
        )}
      </div>
    </div>
  );
}

export { COUNTED };
