import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { explain } from '../lib/errors.js';
import { insertRow, updateRow, deleteRow } from '../lib/db.js';
import { SUPPLIER_LINES, blankSupplier, supplierForm, supplierRow } from './suppliers.js';

// Suppliers: who we buy from. A directory for now (contact, website, lead time, which lines, notes); prices still come from the price lists.
export default function SuppliersSection() {
  const [rows, setRows] = useState(null); const [err, setErr] = useState(''); const [edit, setEdit] = useState(null); const [note, setNote] = useState('');
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('suppliers').select('*').order('name');
    if (error) { setErr(/suppliers/.test(error.message || '') ? 'Suppliers are not set up yet. Run migration 38 in Supabase.' : explain(error)); return; }
    setRows(data); setErr('');
  }, []);
  useEffect(() => { load(); }, [load]);
  if (err && !rows) return <div className="adm-card"><h1>Suppliers</h1><p className="adm-error" role="alert">{err}</p></div>;
  if (!rows) return <p className="adm-muted" aria-busy="true">Loading suppliers…</p>;
  if (edit) return <SupplierForm key={edit === 'new' ? 'new' : edit.id} supplier={edit === 'new' ? null : edit} onDone={(m) => { setEdit(null); if (m) setNote(m); load(); }} />;
  const label = (id) => SUPPLIER_LINES.find((l) => l.id === id)?.label || id;
  return (
    <div>
      <div className="adm-head"><div><h1>Suppliers</h1><p className="adm-muted adm-sub">Who we buy from, and how to reach them. Keep contacts, lead times and notes here.</p></div>
        <div className="adm-head-actions"><button className="adm-btn adm-btn-primary" onClick={() => { setNote(''); setEdit('new'); }}>New supplier</button></div></div>
      {note && <p className="adm-notice" role="status">{note}</p>}
      {!rows.length ? <div className="adm-empty">No suppliers yet. Add one with “New supplier”.</div> : (
        <table className="adm-table adm-table-hover"><thead><tr><th>Supplier</th><th>Contact</th><th>Supplies</th><th>Lead time</th><th>Status</th></tr></thead><tbody>
          {rows.map((s) => (
            <tr key={s.id} onClick={(e) => { if (!e.target.closest('a')) setEdit(s); }}>
              <td data-label="Supplier" className="adm-name"><button className="adm-link" onClick={() => setEdit(s)}>{s.name}</button>{s.website && <div className="adm-small"><a href={s.website} target="_blank" rel="noopener noreferrer">{s.website.replace(/^https?:\/\//, '')}</a></div>}</td>
              <td data-label="Contact">{s.contact_name || '—'}<div className="adm-small adm-muted">{[s.email, s.phone].filter(Boolean).join(' · ')}</div></td>
              <td data-label="Supplies">{s.lines?.length ? s.lines.map(label).join(', ') : '—'}</td>
              <td data-label="Lead time">{s.lead_time || '—'}</td>
              <td data-label="Status"><span className={`adm-badge adm-promo-${s.active ? 'active' : 'off'}`}>{s.active ? 'Active' : 'Not used'}</span></td>
            </tr>
          ))}
        </tbody></table>
      )}
    </div>
  );
}

function SupplierForm({ supplier, onDone }) {
  const [f, setF] = useState(() => (supplier ? supplierForm(supplier) : blankSupplier()));
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const toggle = (id) => setF((x) => ({ ...x, lines: x.lines.includes(id) ? x.lines.filter((l) => l !== id) : [...x.lines, id] }));
  const save = async () => {
    setErr(''); const r = supplierRow(f); if (r.error) { setErr(r.error); return; }
    setBusy(true);
    try { if (supplier) await updateRow('suppliers', supplier.id, r.row); else await insertRow('suppliers', r.row); onDone(`${r.row.name} saved.`); }
    catch (e) { setErr(/duplicate|unique/i.test(e?.message || '') ? `There is already a supplier called ${r.row.name}.` : explain(e)); setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm(`Delete ${supplier.name}? This cannot be undone. (To keep the record, untick “Still used” instead.)`)) return;
    setBusy(true); setErr('');
    try { await deleteRow('suppliers', supplier.id); onDone(`${supplier.name} deleted.`); } catch (e) { setErr(explain(e)); setBusy(false); }
  };
  return (
    <div>
      <button className="adm-btn adm-btn-sm" onClick={() => onDone('')}>← All suppliers</button>
      <div className="adm-head adm-order-head"><div><h1>{supplier ? supplier.name : 'New supplier'}</h1></div></div>
      <div className="adm-card">
        <div className="adm-grid2">
          <label className="adm-field"><span>Name</span><input value={f.name} maxLength={80} onChange={set('name')} /></label>
          <label className="adm-field"><span>Contact person</span><input value={f.contact_name} maxLength={120} onChange={set('contact_name')} /></label>
          <label className="adm-field"><span>Email</span><input type="email" value={f.email} onChange={set('email')} /></label>
          <label className="adm-field"><span>Phone</span><input value={f.phone} maxLength={60} onChange={set('phone')} /></label>
          <label className="adm-field"><span>Website or order portal</span><input value={f.website} onChange={set('website')} placeholder="https://" /></label>
          <label className="adm-field"><span>Lead time</span><input value={f.lead_time} maxLength={120} onChange={set('lead_time')} placeholder="e.g. 2 to 3 weeks" /></label>
        </div>
        <fieldset className="adm-field"><legend className="adm-label-legend">Product lines they supply</legend>
          <div className="adm-linepick">{SUPPLIER_LINES.map((l) => <label key={l.id} className="adm-check"><input type="checkbox" checked={f.lines.includes(l.id)} onChange={() => toggle(l.id)} /> {l.label}</label>)}</div></fieldset>
        <label className="adm-field"><span>Notes</span><textarea rows={4} value={f.notes} maxLength={4000} onChange={set('notes')} /></label>
        <label className="adm-check"><input type="checkbox" checked={f.active} onChange={set('active')} /> Still used</label>
      </div>
      {err && <p className="adm-error" role="alert">{err}</p>}
      <div className="adm-bar">
        <button className="adm-btn adm-btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save supplier'}</button>
        <button className="adm-btn adm-btn-quiet" disabled={busy} onClick={() => onDone('')}>Cancel</button>
        {supplier && <button className="adm-btn adm-btn-danger adm-push-right" disabled={busy} onClick={remove}>Delete</button>}
      </div>
    </div>
  );
}
