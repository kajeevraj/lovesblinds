import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { explain } from '../lib/errors.js';
import { describe, subject, target, tableLabel, FILTERS } from './activity.js';

// Activity: who changed what, newest first (the audit log). Order and promo changes are recorded from migration 38 on.
const PAGE = 50;
export default function ActivitySection({ go }) {
  const [rows, setRows] = useState(null); const [err, setErr] = useState(''); const [filter, setFilter] = useState('all'); const [limit, setLimit] = useState(PAGE);
  const load = useCallback(async () => {
    let q = supabase.from('audit_log').select('id,at,actor_email,action,table_name,row_id,old_row,new_row').order('at', { ascending: false }).limit(limit);
    const tables = FILTERS.find((f) => f.id === filter)?.tables;
    if (tables) q = q.in('table_name', tables);
    const { data, error } = await q;
    if (error) { setErr(explain(error)); return; }
    setRows(data); setErr('');
  }, [filter, limit]);
  useEffect(() => { load(); }, [load]);
  return (
    <div>
      <div className="adm-head"><div><h1>Activity</h1><p className="adm-muted adm-sub">Every change made in the admin, with who made it and when. Changes to orders, promo codes and suppliers are recorded from migration 38 on.</p></div></div>
      <div className="adm-toolbar" role="group" aria-label="Show">
        {FILTERS.map((f) => <button key={f.id} className={`adm-btn adm-btn-sm${filter === f.id ? ' adm-btn-primary' : ''}`} aria-pressed={filter === f.id} onClick={() => { setRows(null); setLimit(PAGE); setFilter(f.id); }}>{f.label}</button>)}
      </div>
      {err && <p className="adm-error" role="alert">{err}</p>}
      {!rows && !err && <p className="adm-muted" aria-busy="true">Loading activity…</p>}
      {rows && !rows.length && <div className="adm-empty">Nothing recorded yet.</div>}
      {rows && rows.length > 0 && (
        <ul className="adm-history adm-activity">
          {rows.map((e) => { const t = target(e); return (
            <li key={e.id}>
              <time dateTime={e.at}>{new Date(e.at).toLocaleString()}</time>
              <span className="adm-muted">{e.actor_email || 'System'}</span>
              <span><strong>{tableLabel(e.table_name)}</strong>{subject(e) && <> {t ? <button className="adm-link" onClick={() => go(t[0], t[1])}>{subject(e)}</button> : subject(e)}</>}: {describe(e)}</span>
            </li>); })}
        </ul>
      )}
      {rows && rows.length >= limit && <button className="adm-btn adm-btn-sm" onClick={() => setLimit((n) => n + PAGE)}>Show more</button>}
    </div>
  );
}
