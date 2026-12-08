import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { LINE_SCOPE } from '../../data/catalogQuery.js';
import { publishToSite } from '../lib/livecache.js';
import { explain } from '../lib/errors.js';

// Site-wide settings (table site_settings, migration 30). The first one: which color name customers see.
// The change reaches the live site within the catalog cache time (a minute); this page also asks the edge to clear it at once.
const CHOICES = [
  { value: 'book', label: 'Supplier book names', help: 'The name printed in the supplier’s book. A color with no book name shows our name.' },
  { value: 'ours', label: 'Our names', help: 'The display name we gave each color.' },
];

export default function SettingsSection() {
  const [mode, setMode] = useState(null);          // 'book' | 'ours', null while loading
  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let live = true;
    supabase.from('site_settings').select('value').eq('id', 'color_names').maybeSingle().then(({ data, error: e }) => {
      if (!live) return;
      if (e) { setError(/site_settings/.test(e.message || '') ? 'The settings table is not there yet: run migration 30 first.' : explain(e)); return; }
      const v = data?.value === 'ours' ? 'ours' : 'book';
      setMode(v); setSaved(v);
    });
    return () => { live = false; };
  }, []);

  const save = async () => {
    setBusy(true); setError(''); setNotice('');
    try {
      let { data, error: e } = await supabase.from('site_settings').update({ value: mode }).eq('id', 'color_names').select();
      if (e) throw e;
      if (!data?.length) {                          // the row is added by migration 30; if it is missing, add it
        ({ data, error: e } = await supabase.from('site_settings').insert({ id: 'color_names', value: mode }).select());
        if (e) throw e;
      }
      if (!data?.length) throw new Error('Nothing was saved. You may have been signed out.');
      setSaved(mode);
      setNotice(`Saved. ${await publishToSite(Object.keys(LINE_SCOPE))}`);
    } catch (e) { setError(explain(e)); }
    setBusy(false);
  };

  return (
    <div>
      <div className="adm-head"><div><h1>Settings</h1><p className="adm-muted adm-sub">Choices that change how the site and the emails read.</p></div></div>
      <div className="adm-card">
        <h2>Color names shown to customers</h2>
        <p className="adm-muted">Changes only the name. The color families, the order and the codes stay as they are. The picker, the cart, the order email and saved orders all follow this choice (the order email always includes the supplier code).</p>
        {error && <p className="adm-error" role="alert">{error}</p>}
        {mode === null && !error ? <p className="adm-muted" aria-busy="true">Loading…</p> : mode !== null && (
          <fieldset className="adm-field" disabled={busy}>
            <legend className="adm-sr">Color names shown to customers</legend>
            {CHOICES.map((c) => (
              <label key={c.value} className="adm-radio">
                <input type="radio" name="color-names" value={c.value} checked={mode === c.value} onChange={() => { setMode(c.value); setNotice(''); }} />
                <span><strong>{c.label}</strong><br /><small className="adm-muted">{c.help}</small></span>
              </label>
            ))}
            <p><button className="adm-btn adm-btn-primary" onClick={save} disabled={busy || mode === saved}>{busy ? 'Saving…' : 'Save'}</button></p>
          </fieldset>
        )}
        {notice && <p className="adm-notice" role="status">{notice}</p>}
      </div>
    </div>
  );
}
