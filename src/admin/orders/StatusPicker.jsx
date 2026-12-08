import { useEffect, useId, useRef, useState } from 'react';
import { STATUSES, statusLabel } from './format.js';

// A status dropdown whose choices are the colored tags themselves. Keyboard: Enter or the arrows open it, the arrows move, Enter picks, Esc closes.
export default function StatusPicker({ value, onChange, label = 'Status' }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef(null); const btn = useRef(null);
  const listId = useId();
  const index = Math.max(0, STATUSES.findIndex((s) => s.id === value));

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!root.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);

  const show = () => { setActive(index); setOpen(true); };
  const pick = (id) => { setOpen(false); btn.current?.focus(); if (id !== value) onChange(id); };
  const onKey = (e) => {
    if (!open) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); show(); } return; }
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % STATUSES.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a + STATUSES.length - 1) % STATUSES.length); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(STATUSES[active].id); }
    else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <div className="adm-field adm-statuspicker" ref={root}>
      <span id={`${listId}-l`}>{label}</span>
      <button ref={btn} type="button" className="adm-statuspicker-btn" aria-haspopup="listbox" aria-expanded={open} aria-labelledby={`${listId}-l ${listId}-b`}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKey}>
        <span id={`${listId}-b`} className={`adm-badge adm-status-${value}`}>{statusLabel(value)}</span>
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <ul className="adm-statuspicker-list" role="listbox" id={listId} aria-labelledby={`${listId}-l`}>
          {STATUSES.map((s, i) => (
            <li key={s.id} role="option" aria-selected={s.id === value} className={i === active ? 'is-active' : ''}
              onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(s.id)}>
              <span className={`adm-badge adm-status-${s.id}`}>{s.label}</span>
              {s.id === value && <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
