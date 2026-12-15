import { useState } from 'react';
import { patch, upsertMarkup, removeMarkup } from './api.js';
import { pct, money, fabricsOf } from './util.js';
import { explain } from '../lib/errors.js';

// Markup and profit margin are two views of the same number: markup m = profit / cost, margin g = profit / price.
// g = m / (1 + m) and m = g / (1 - g). Either box can be typed in; the other follows. Saved as the markup.
const r1 = (v) => Math.round(v * 10) / 10;
export const marginOfMarkup = (m) => (m > -100 ? (m / (100 + m)) * 100 : NaN);      // percent in, percent out
export const markupOfMargin = (g) => (g < 100 ? (g / (100 - g)) * 100 : NaN);
export function MarkupMarginInputs({ markupPct, onMarkup, label }) {
  const [marginTxt, setMarginTxt] = useState(null);        // what the user is typing in the margin box (null = follow the markup)
  const m = Number(markupPct);
  const marginShown = marginTxt ?? (markupPct === '' || !Number.isFinite(m) ? '' : String(r1(marginOfMarkup(m))));
  return (
    <div className="adm-inline adm-mm">
      <label><span className="adm-small adm-muted">Markup</span> <input type="number" step="0.1" min="0" aria-label={`Markup % for ${label}`} value={markupPct} onChange={(e) => { setMarginTxt(null); onMarkup(e.target.value); }} /> %</label>
      <label><span className="adm-small adm-muted">Profit margin</span> <input type="number" step="0.1" min="0" max="99.9" aria-label={`Profit margin % for ${label}`} value={marginShown}
        onChange={(e) => { const t = e.target.value; setMarginTxt(t); const g = Number(t); if (t !== '' && Number.isFinite(g) && g >= 0 && g < 100) onMarkup(String(Math.round(markupOfMargin(g) * 1000) / 1000)); }}
        onBlur={() => setMarginTxt(null)} /> %</label>
    </div>
  );
}

// The 'roman' row prices Standard Roman; Tailored Roman has its own row (migration 40). Shown with plain names.
const LINE_LABEL = { roman: 'Roman (Standard)', 'roman-tailored': 'Roman (Tailored)' };
const LINE_NOTE = {
  roman: 'Standard Roman colors (BLH, SLH, YLH, XL codes): flat fold, X26 price groups.',
  'roman-tailored': 'Tailored Roman colors (SP26 codes): five styles, priced by the supplier tier.',
};

export default function Markups({ data, catalog, reload }) {
  const [edit, setEdit] = useState({});
  const rows = data.markupLines || data.lines;
  const split = rows.some((l) => l.id === 'roman-tailored');           // until migration 40 runs, 'roman' is every Roman
  const labelOf = (l) => (split && LINE_LABEL[l.id]) || l.name;
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const [ovLine, setOvLine] = useState('roller'); const [ovFabric, setOvFabric] = useState(''); const [ovPct, setOvPct] = useState('');
  const nameOf = (id) => catalog.fabrics.find((f) => f.id === id);
  const fabrics = fabricsOf(catalog.fabrics, ovLine);

  const saveLine = async (l) => {
    const v = Number(edit[l.id]); setErr(''); setMsg('');
    if (!Number.isFinite(v) || v < 0 || v > 1000) { setErr('Enter a markup between 0 and 1000 percent.'); return; }
    try { await patch('pricing_lines', { id: l.id }, { markup: v / 100 }); setMsg(`${labelOf(l)}: markup is now ${r1(v)}%, profit margin ${r1(marginOfMarkup(v))}% (price = cost × ${(1 + v / 100).toFixed(2)}).`); setEdit((e) => { const n = { ...e }; delete n[l.id]; return n; }); reload(); } catch (e) { setErr(explain(e)); }
  };
  const addOverride = async () => {
    const v = Number(ovPct); setErr(''); setMsg('');
    if (!ovFabric || !Number.isFinite(v) || v < 0) { setErr('Choose a price group and a percentage.'); return; }
    try { await upsertMarkup(ovFabric, v / 100); setMsg(`${nameOf(ovFabric)?.collection_name}: markup override ${r1(v)}% (profit margin ${r1(marginOfMarkup(v))}%).`); setOvPct(''); reload(); } catch (e) { setErr(explain(e)); }
  };
  return (
    <div>
      {msg && <p className="adm-notice" role="status">{msg}</p>}{err && <p className="adm-error" role="alert">{err}</p>}
      <div className="adm-card">
        <h2>Markup per product line</h2>
        <p className="adm-muted">Customer price = round((cost + adders) × (1 + markup)), in whole dollars. Markup is profit over our cost; profit margin is profit over the customer price. Type either one and the other follows (70% markup = 41.2% margin).</p>
        <table className="adm-table"><thead><tr><th>Line</th><th>Markup and profit margin</th><th>Example: cost $100</th><th /></tr></thead><tbody>
          {rows.map((l) => {
            const val = edit[l.id] ?? String(Math.round(Number(l.markup) * 1000) / 10);
            return (
              <tr key={l.id}><td data-label="Line">{labelOf(l)}{split && LINE_NOTE[l.id] && <div className="adm-small adm-muted">{LINE_NOTE[l.id]}</div>}</td>
                <td data-label="Markup and profit margin"><MarkupMarginInputs label={labelOf(l)} markupPct={val} onMarkup={(v) => setEdit({ ...edit, [l.id]: v })} /></td>
                <td data-label="Example">{money(Math.round(100 * (1 + Number(val) / 100)), 0)} price, {money(Math.round(100 * (1 + Number(val) / 100)) - 100, 0)} profit</td>
                <td className="adm-actions"><button className="adm-btn adm-btn-sm" disabled={edit[l.id] === undefined} onClick={() => saveLine(l)}>Save</button></td></tr>
            );
          })}
        </tbody></table>
      </div>
      <div className="adm-card">
        <h2>Overrides per price group</h2>
        <p className="adm-muted">A price group with an override uses it instead of its line's markup.</p>
        {data.markups.length > 0 && (
          <table className="adm-table"><thead><tr><th>Price group</th><th>Line</th><th>Markup</th><th>Profit margin</th><th /></tr></thead><tbody>
            {data.markups.map((m) => { const f = nameOf(m.fabric_id); return (
              <tr key={m.fabric_id}><td data-label="Price group">{f?.collection_name || m.fabric_id}</td><td data-label="Line">{f?.product_line}</td><td data-label="Markup">{pct(m.markup)}</td><td data-label="Profit margin">{r1(marginOfMarkup(Number(m.markup) * 100))}%</td>
                <td className="adm-actions"><button className="adm-btn adm-btn-sm" onClick={async () => { try { await removeMarkup(m.fabric_id); reload(); } catch (e) { setErr(explain(e)); } }}>Remove</button></td></tr>); })}
          </tbody></table>
        )}
        <div className="adm-grid3">
          <label className="adm-field"><span>Line</span><select value={ovLine} onChange={(e) => { setOvLine(e.target.value); setOvFabric(''); }}>{data.lines.filter((l) => l.id !== 'woven-wood').map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
          <label className="adm-field"><span>Price group</span><select value={ovFabric} onChange={(e) => setOvFabric(e.target.value)}><option value="">Choose…</option>{fabrics.map((f) => <option key={f.id} value={f.id}>{f.collection_name}{f.family ? ` (${f.family})` : ''}</option>)}</select></label>
          <div className="adm-field"><span>Markup or profit margin</span><MarkupMarginInputs label="this price group" markupPct={ovPct} onMarkup={setOvPct} /></div>
        </div>
        <button className="adm-btn adm-btn-primary" onClick={addOverride}>Set override</button>
      </div>
    </div>
  );
}
