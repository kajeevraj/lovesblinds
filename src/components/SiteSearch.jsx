import { useMemo, useRef, useState, useEffect } from 'react';
import { activeLines } from '../data/lines.js';
import { MagnifierIcon, XIcon } from '../icons.jsx';

// The header search: styles, needs ("blackout", "patio door", "motorized") and help pages. Everything it can find is listed here,
// so it answers instantly and needs no server. Enter opens the first match.
const WORDS = {
  roller: 'roller roll up blackout solar screen view sun glare uv bedroom nursery theater double stack simple minimal cassette',
  zebra: 'zebra dual banded sheer layered privacy day night stripes light filtering semi blackout',
  'shangri-la': 'shangri la shangrila vanes sheer soft tilt silhouette diffuse glow',
  roman: 'roman fold folds fabric linen tailored flat warm kitchen dining tailored roman lining',
  cellular: 'cellular honeycomb insulate insulating energy saving cold heat winter top down bottom up tdbu day night blackout',
  drapery: 'drapery drapes curtains curtain panels pleat ripple fold sheer dream curtains walk through patio sliding door track',
};
const PAGES = [
  { label: 'Blackout roller shades', sub: 'Darkest option, for bedrooms and theaters', path: '/products/roller?fabric=blackout', words: 'blackout dark darkening sleep nursery bedroom theater media room night shift total darkness' },
  { label: 'How to measure', sub: 'Five minutes with a tape measure', path: '/measure', words: 'measure measuring guide inside outside mount size width height how' },
  { label: 'We measure for you', sub: 'Book an in-person measuring visit', path: '/contact?topic=visit', words: 'in person visit measure for me appointment come to my home installer measuring service book' },
  { label: 'Motorized shades', sub: 'Remote, app and smart-home motors', path: '/products/roller', words: 'motor motorized remote app smart alexa google home matter zigbee battery automatic electric' },
  { label: 'Cordless and kid-safe', sub: 'Zero gravity: no cords at all', path: '/products/zebra', words: 'cordless kid child safe pet no cord cords zero gravity' },
  { label: 'Contact us', sub: 'Questions, trade and orders', path: '/contact', words: 'contact phone call email help question trade wholesale builder' },
  { label: 'My orders', sub: 'Saved and sent orders', path: '/orders', words: 'order orders track status estimate quote saved' },
];

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

export default function SiteSearch({ navigate, autoFocus = false, onDone }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const box = useRef(null);
  const input = useRef(null);
  useEffect(() => { if (autoFocus) input.current?.focus(); }, [autoFocus]);
  useEffect(() => {
    const off = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, []);

  const items = useMemo(() => [
    ...activeLines().map((l) => ({ label: l.name, sub: l.blurb, path: `/products/${l.slug}`, words: `${l.name} ${WORDS[l.slug] || ''}` })),
    ...PAGES,
  ], []);

  const hits = useMemo(() => {
    const t = norm(q);
    if (!t) return [];
    const parts = t.split(' ');
    return items
      .map((it) => {
        const hay = norm(`${it.label} ${it.words}`);
        let score = 0;
        for (const p of parts) {
          if (!hay.includes(p)) return null;
          score += norm(it.label).includes(p) ? 3 : hay.split(' ').some((w) => w.startsWith(p)) ? 2 : 1;
        }
        return { it, score };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((x) => x.it);
  }, [q, items]);

  const go = (it) => { setOpen(false); setQ(''); onDone?.(); navigate(it.path); };
  const key = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi((h) => Math.min(h + 1, hits.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
    else if (e.key === 'Escape') { setOpen(false); }
  };
  const submit = (e) => { e.preventDefault(); if (hits[hi]) go(hits[hi]); else if (hits[0]) go(hits[0]); };
  const showList = open && q.trim().length > 0;

  return (
    <form className="lb-search" role="search" onSubmit={submit} ref={box}>
      <MagnifierIcon size={18} />
      <input ref={input} type="search" value={q} placeholder="Search blackout, zebra, patio door…" aria-label="Search the site"
        role="combobox" aria-expanded={showList} aria-controls="lb-search-list" aria-autocomplete="list"
        aria-activedescendant={showList && hits[hi] ? `lb-hit-${hi}` : undefined}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(0); }} onFocus={() => setOpen(true)} onKeyDown={key} />
      {q && <button type="button" className="lb-search-clear" aria-label="Clear search" onClick={() => { setQ(''); input.current?.focus(); }}><XIcon size={14} /></button>}
      {showList && (
        <ul id="lb-search-list" className="lb-search-list" role="listbox" aria-label="Search results">
          {hits.length ? hits.map((it, i) => (
            <li key={it.path + it.label} id={`lb-hit-${i}`} role="option" aria-selected={i === hi} className={i === hi ? 'on' : ''}
              onMouseEnter={() => setHi(i)} onMouseDown={(e) => { e.preventDefault(); go(it); }}>
              <strong>{it.label}</strong><span>{it.sub}</span>
            </li>
          )) : <li className="lb-search-none" role="option" aria-selected="false">No match. Try a style, a room or "blackout".</li>}
        </ul>
      )}
    </form>
  );
}
