import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { explain } from '../lib/errors.js';
import { insertRow, updateRow, deleteRow } from '../lib/db.js';
import { money, whenShort } from '../orders/format.js';
import { PROMO_LINES, offerText, appliesText, statusOf, STATUS_LABEL, randomCode, rowFromForm, formFromRow, blankForm } from './promo.js';

// Promo codes: made here, entered by customers at checkout (api/promo.js checks them; api/quote.js applies them when the order is sent).
export default function PromosSection({ go }) {
  const [codes, setCodes] = useState(null); const [uses, setUses] = useState({}); const [err, setErr] = useState('');
  const [edit, setEdit] = useState(null);                  // null = list, 'new' or a code row
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('promo_codes').select('*').order('created_at', { ascending: false });
    if (error) { setErr(/promo_codes/.test(error.message || '') ? 'Promo codes are not set up yet. Run migration 37 in Supabase.' : explain(error)); return; }
    const { data: red } = await supabase.from('promo_redemptions').select('code_id,discount').limit(10000);
    const u = {};
    for (const r of red || []) { const x = (u[r.code_id] ||= { n: 0, total: 0 }); x.n += 1; x.total += Number(r.discount) || 0; }
    setCodes(data); setUses(u); setErr('');
  }, []);
  useEffect(() => { load(); }, [load]);

  if (err && !codes) return <div className="adm-card"><h1>Promo codes</h1><p className="adm-error" role="alert">{err}</p></div>;
  if (!codes) return <p className="adm-muted" aria-busy="true">Loading promo codes…</p>;
  if (edit) return <PromoForm key={edit === 'new' ? 'new' : edit.id} promo={edit === 'new' ? null : edit} taken={codes.map((c) => c.code)} onDone={(msg) => { setEdit(null); if (msg) setNote(msg); load(); }} />;

  const toggle = async (p) => {
    setNote('');
    try { await updateRow('promo_codes', p.id, { active: !p.active }); setNote(`${p.code} is now ${p.active ? 'off' : 'on'}.`); load(); } catch (e) { setErr(explain(e)); }
  };
  const total = Object.values(uses).reduce((a, x) => ({ n: a.n + x.n, total: a.total + x.total }), { n: 0, total: 0 });

  return (
    <div>
      <div className="adm-head">
        <div><h1>Promo codes</h1><p className="adm-muted adm-sub">Give a code to a customer. They enter it in the cart and the discount shows right away. {total.n > 0 && <>Used {total.n} time{total.n === 1 ? '' : 's'}, {money(total.total)} given away.</>}</p></div>
        <div className="adm-head-actions"><button className="adm-btn adm-btn-primary" onClick={() => { setNote(''); setEdit('new'); }}>New promo code</button></div>
      </div>
      {note && <p className="adm-notice" role="status">{note}</p>}
      {err && <p className="adm-error" role="alert">{err}</p>}
      {!codes.length ? <div className="adm-empty">No promo codes yet. Make one with “New promo code”.</div> : (
        <table className="adm-table adm-table-hover"><thead><tr><th>Code</th><th>Offer</th><th>Applies to</th><th>When</th><th>Used</th><th>Status</th><th /></tr></thead><tbody>
          {codes.map((p) => {
            const u = uses[p.id] || { n: 0, total: 0 }; const st = statusOf(p, u.n);
            return (
              <tr key={p.id} onClick={(e) => { if (!e.target.closest('button')) setEdit(p); }}>
                <td data-label="Code" className="adm-name"><button className="adm-link" onClick={() => setEdit(p)}><code className="adm-code">{p.code}</code></button>{p.description && <div className="adm-small adm-muted">{p.description}</div>}</td>
                <td data-label="Offer">{offerText(p)}{p.min_order > 0 && <div className="adm-small adm-muted">orders of {money(p.min_order)}+</div>}</td>
                <td data-label="Applies to">{appliesText(p)}</td>
                <td data-label="When">{p.starts_at || p.ends_at ? <>{p.starts_at ? whenShort(p.starts_at) : 'Now'} – {p.ends_at ? whenShort(p.ends_at) : 'no end'}</> : 'Always'}</td>
                <td data-label="Used">{u.n}{p.max_uses != null ? ` of ${p.max_uses}` : ''}{u.total > 0 && <div className="adm-small adm-muted">{money(u.total)} off</div>}</td>
                <td data-label="Status"><span className={`adm-badge adm-promo-${st}`}>{STATUS_LABEL[st]}</span></td>
                <td className="adm-actions"><button className="adm-btn adm-btn-sm" onClick={() => toggle(p)}>{p.active ? 'Turn off' : 'Turn on'}</button></td>
              </tr>
            );
          })}
        </tbody></table>
      )}
      <p className="adm-muted adm-small">Orders that used a code show it on the order page, and the discount counts in Financials. {go && <button className="adm-link" onClick={() => go('financials')}>Open Financials</button>}</p>
    </div>
  );
}

function PromoForm({ promo, taken, onDone }) {
  const [f, setF] = useState(() => (promo ? formFromRow(promo) : blankForm()));
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [orders, setOrders] = useState(null);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  useEffect(() => {
    if (!promo) return;
    supabase.from('sent_orders').select('id,created_at,customer,discount').eq('promo_code', promo.code).order('created_at', { ascending: false }).limit(50)
      .then(({ data }) => setOrders(data || []), () => setOrders([]));
  }, [promo]);
  const toggleLine = (id) => setF((x) => ({ ...x, lines: x.lines.includes(id) ? x.lines.filter((l) => l !== id) : [...x.lines, id] }));

  const save = async () => {
    setErr('');
    const r = rowFromForm(f);
    if (r.error) { setErr(r.error); return; }
    if (!promo && taken.includes(r.row.code)) { setErr(`There is already a code called ${r.row.code}.`); return; }
    setBusy(true);
    try {
      if (promo) await updateRow('promo_codes', promo.id, r.row); else await insertRow('promo_codes', r.row);
      onDone(`${r.row.code} saved.`);
    } catch (e) { setErr(/duplicate|unique/i.test(e?.message || '') ? `There is already a code called ${r.row.code}.` : explain(e)); setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm(`Delete ${promo.code}? It can no longer be used. (Codes that were already used cannot be deleted; turn them off instead.)`)) return;
    setBusy(true); setErr('');
    try { await deleteRow('promo_codes', promo.id); onDone(`${promo.code} deleted.`); } catch (e) { setErr(/violates|foreign|restrict/i.test(e?.message || '') ? 'This code was already used, so it cannot be deleted. Turn it off instead.' : explain(e)); setBusy(false); }
  };
  const preview = useMemo(() => { const r = rowFromForm(f); return r.row ? `${offerText(r.row)} · ${appliesText(r.row)}${r.row.min_order ? ` · orders of ${money(r.row.min_order)}+` : ''}` : ''; }, [f]);

  return (
    <div>
      <button className="adm-btn adm-btn-sm" onClick={() => onDone('')}>← All promo codes</button>
      <div className="adm-head adm-order-head"><div><h1>{promo ? <code className="adm-code adm-code-lg">{promo.code}</code> : 'New promo code'}</h1>{preview && <p className="adm-muted adm-sub">{preview}</p>}</div></div>
      <div className="adm-detail-grid">
        <div className="adm-detail-main">
          <div className="adm-card">
            <h2 className="adm-h2">The code</h2>
            <div className="adm-grid2">
              <label className="adm-field"><span>Code customers type</span>
                <div className="adm-inline"><input value={f.code} maxLength={30} onChange={(e) => setF((x) => ({ ...x, code: e.target.value.toUpperCase() }))} placeholder="WELCOME10" style={{ width: '100%' }} />
                  {!promo && <button type="button" className="adm-btn adm-btn-sm" onClick={() => setF((x) => ({ ...x, code: randomCode() }))}>Make one</button>}</div></label>
              <label className="adm-field"><span>Note to ourselves (optional)</span><input value={f.description} maxLength={300} onChange={set('description')} placeholder="e.g. Home show, October" /></label>
            </div>
            <div className="adm-grid2">
              <label className="adm-field"><span>Type</span><select value={f.kind} onChange={set('kind')}><option value="percent">Percent off</option><option value="amount">Dollars off</option></select></label>
              <label className="adm-field"><span>{f.kind === 'percent' ? 'Percent off' : 'Dollars off'}</span><input inputMode="decimal" value={f.value} onChange={set('value')} /></label>
            </div>
            <fieldset className="adm-field"><legend className="adm-label-legend">Applies to</legend>
              <p className="adm-muted adm-small">Leave all unticked for everything. The Zigbee hub never gets a discount.</p>
              <div className="adm-linepick">{PROMO_LINES.map((l) => <label key={l.id} className="adm-check"><input type="checkbox" checked={f.lines.includes(l.id)} onChange={() => toggleLine(l.id)} /> {l.label}</label>)}</div>
            </fieldset>
          </div>
          <div className="adm-card">
            <h2 className="adm-h2">Limits (all optional)</h2>
            <div className="adm-grid2">
              <label className="adm-field"><span>First day</span><input type="date" value={f.starts_at} onChange={set('starts_at')} /></label>
              <label className="adm-field"><span>Last day</span><input type="date" value={f.ends_at} onChange={set('ends_at')} /></label>
              <label className="adm-field"><span>Minimum order ($, before the discount)</span><input inputMode="decimal" value={f.min_order} onChange={set('min_order')} placeholder="no minimum" /></label>
              <label className="adm-field"><span>Times it can be used in total</span><input inputMode="numeric" value={f.max_uses} onChange={set('max_uses')} placeholder="unlimited" /></label>
              <label className="adm-field"><span>Times per customer (by email)</span><input inputMode="numeric" value={f.max_uses_per_customer} onChange={set('max_uses_per_customer')} placeholder="unlimited" /></label>
            </div>
            <label className="adm-check"><input type="checkbox" checked={f.active} onChange={set('active')} /> Turned on</label>
          </div>
          {err && <p className="adm-error" role="alert">{err}</p>}
          <div className="adm-bar">
            <button className="adm-btn adm-btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save promo code'}</button>
            <button className="adm-btn adm-btn-quiet" disabled={busy} onClick={() => onDone('')}>Cancel</button>
            {promo && <button className="adm-btn adm-btn-danger adm-push-right" disabled={busy} onClick={remove}>Delete</button>}
          </div>
        </div>
        <div className="adm-detail-side">
          <div className="adm-card">
            <h2 className="adm-h2">Orders that used it</h2>
            {!promo ? <p className="adm-muted adm-small">Orders show up here once customers use it.</p> : !orders ? <p className="adm-muted adm-small">Loading…</p> : !orders.length ? <p className="adm-muted adm-small">Not used yet.</p> : (
              <ul className="adm-statuslist">{orders.map((o) => <li key={o.id}><span>{o.customer?.name || '(no name)'}<span className="adm-small adm-muted"> · {whenShort(o.created_at)}</span></span><strong>−{money(o.discount || 0)}</strong></li>)}</ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
