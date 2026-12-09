import { useEffect, useMemo, useRef, useState } from 'react';
import { getLine } from '../data/lines.js';
import { swatchesFor } from '../data/swatchData.js';
import { defaultMovement } from '../lib/drive.js';
import { useLineCatalog } from '../lib/useCatalog.js';
import { priceRequest, usePriceState } from '../lib/estimate.js';
import { buildSelection } from '../lib/lineSelection.js';
import { saveDraft } from '../lib/drafts.js';
import { resolveLook, lookOfSwatch } from '../room/textureBrowser.js';

// The homepage hero: choose a shade, type a size, and watch a shade resize and the real price appear. The price comes from the same
// database function the product pages use (usePriceState), so what the visitor sees here is what the order page will show.
const STYLES = [
  { id: 'roller', label: 'Roller', catalog: 'roller' },
  { id: 'zebra', label: 'Zebra', catalog: 'zebra' },
  { id: 'roman', label: 'Roman', catalog: 'roman' },
  { id: 'cellular', label: 'Cellular', catalog: 'cellular' },
  { id: 'shangri-la', label: 'Shangri-La', catalog: 'shangri-la' },
];
const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

// counts up (or down) to a number so a new price is noticed
function useCount(target) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (target == null) return undefined;
    const start = from.current ?? target, t0 = performance.now(), dur = 520;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { from.current = target; setV(target); return undefined; }
    let raf = 0;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - (1 - k) ** 3;
      setV(start + (target - start) * e);
      if (k < 1) raf = requestAnimationFrame(step); else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return v;
}

const choiceFor = (id, sw) => {
  if (!sw) return null;
  switch (id) {
    case 'roller': return { mode: 'single', front: sw };
    case 'roman': return { pick: sw, lining: 'light-filtering', romanStyle: 'flat' };
    case 'cellular': return { pick: sw, type: 'standard' };
    default: return { pick: sw };
  }
};

export default function PriceHero({ navigate }) {
  const [styleId, setStyleId] = useState('roller');
  const style = STYLES.find((s) => s.id === styleId);
  const { status } = useLineCatalog(style.catalog);
  const [width, setWidth] = useState('36');
  const [height, setHeight] = useState('60');
  const [pickIdx, setPickIdx] = useState(0);
  const colors = useMemo(() => {
    if (status !== 'ready') return [];
    const all = swatchesFor(style.catalog).filter((s) => s.thumb || s.previewColor);
    const want = style.id === 'roller' ? all.filter((s) => s.family === 'solar' || s.family === 'blackout') : all;
    const list = want.length ? want : all;
    const seen = new Set(), out = [];
    for (const s of list) { const k = s.colorFamily || s.id; if (seen.has(k)) continue; seen.add(k); out.push(s); if (out.length >= 7) break; }
    return out;
  }, [status, style]);
  useEffect(() => { setPickIdx(0); }, [styleId]);
  const sw = colors[pickIdx] || colors[0] || null;

  // what each fabric looks like: the same drawing the color pickers and the 3D preview use (a seamless 256 px tile at the fabric's own color),
  // never the supplier's close-up photo stretched over the window
  const [tiles, setTiles] = useState({});
  useEffect(() => {
    let dead = false;
    for (const c of colors) {
      if (tiles[c.id]) continue;
      resolveLook(lookOfSwatch(c), { small: true }).then((r) => {
        if (dead) return;
        const url = r.canvas.toDataURL('image/png');
        setTiles((t) => (t[c.id] ? t : { ...t, [c.id]: { url, hex: r.hex } }));
      }).catch(() => {});
    }
    return () => { dead = true; };
  }, [colors]); // eslint-disable-line react-hooks/exhaustive-deps
  const tileOf = (c) => (c ? tiles[c.id] : null);

  const line = getLine(styleId);
  const w = parseFloat(width), h = parseFloat(height);
  const req = sw && line && w > 0 && h > 0 ? priceRequest(line, choiceFor(styleId, sw), defaultMovement(styleId), w, h) : null;
  const { loading, result } = usePriceState(req);
  const price = result && result.price != null ? Number(result.price) : null;
  const shown = useCount(price);

  // the picture: a window with the same proportions as the size typed in, and the real fabric lowering over it
  const ratio = Math.min(1.5, Math.max(0.45, (w > 0 && h > 0 ? w / h : 0.6)));
  const tl = tileOf(sw);
  const fabric = { backgroundColor: tl?.hex || sw?.previewColor || '#D9CDB8', backgroundImage: tl ? `url(${tl.url})` : undefined, backgroundSize: styleId === 'zebra' ? '100% 84px' : '96px 96px' };
  const animKey = `${styleId}-${sw ? sw.id : 'x'}-${Math.round(ratio * 20)}`;
  // hand the choices to the product page as its saved draft, so it opens with this style, color and size already in and the price showing
  const go = (e) => {
    e.preventDefault();
    try {
      const ch = sw && line ? choiceFor(styleId, sw) : null;
      const mech = defaultMovement(styleId);
      if (ch && w > 0 && h > 0) {
        const { selection } = buildSelection(line, { ...ch, mech, extras: {} });
        saveDraft(line.id, null, { selection, mech, mount: line.mounts[0], w: String(width), h: String(height), roomLabel: '', windowLabel: '', qty: '1', ui: styleId === 'roller' ? { frontFamily: sw.family, backFamily: 'solar' } : {} });
      }
    } catch { /* the page still opens, just empty */ }
    navigate(`/products/${line?.slug || styleId}`);
  };

  let note = null;
  if (!req) note = status === 'error' ? 'Pick a style to see its price.' : 'Enter a width and height to see your price.';
  else if (result && result.custom_size) note = 'That size needs a custom quote. We reply with a written price within 48 hours.';
  else if (result && result.price_on_request) note = 'We quote this color by email within 48 hours. Try another color to see an instant price.';
  else if (result && result.error) note = 'Could not reach the price list. Try again in a moment.';

  return (
    <div className="ph" role="group" aria-label="Instant price">
      <div className="ph-tabs" role="tablist" aria-label="Shade style">
        {STYLES.map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={s.id === styleId} className={s.id === styleId ? 'on' : ''} onClick={() => setStyleId(s.id)}>{s.label}</button>
        ))}
      </div>
      <div className="ph-body">
        <div className="ph-view" aria-hidden="true">
          <div className="ph-window" style={{ '--r': ratio }}>
            <div className="ph-glass" />
            <div className="ph-shade"><div key={animKey} className={`ph-fabric ph-k-${styleId}`} style={fabric} /></div>
            <div className="ph-bar" />
          </div>
          <div className="ph-dims"><span>{w > 0 ? `${width} in wide` : ''}</span><span>{h > 0 ? `${height} in high` : ''}</span></div>
        </div>
        <div className="ph-form">
          <div className="ph-row">
            <label className="ph-field"><span>Width (inches)</span><input inputMode="decimal" value={width} onChange={(e) => setWidth(e.target.value)} aria-label="Width in inches" /></label>
            <label className="ph-field"><span>Height (inches)</span><input inputMode="decimal" value={height} onChange={(e) => setHeight(e.target.value)} aria-label="Height in inches" /></label>
          </div>
          <div className="ph-colors" aria-label="Color">
            {colors.map((c, i) => (
              <button key={c.key || c.id} type="button" className={i === pickIdx ? 'on' : ''} onClick={() => setPickIdx(i)} aria-label={c.displayName || 'Color'} aria-pressed={i === pickIdx} title={c.displayName}
                style={{ backgroundColor: tileOf(c)?.hex || c.previewColor || '#D9CDB8', backgroundImage: tileOf(c) ? `url(${tileOf(c).url})` : undefined }} />
            ))}
          </div>
          <div className="ph-price" aria-live="polite">
            {price != null && !loading ? (<><span className="ph-amt">{money(shown ?? price)}</span><span className="ph-per">for this shade{sw?.displayName ? `, ${sw.displayName}` : ''}</span></>)
              : loading ? <span className="ph-amt ph-dim">…</span> : <span className="ph-note">{note}</span>}
          </div>
          {price != null && !loading && <p className="ph-fine">Free shipping, ships in 2-3 weeks. Final price confirmed in writing within 48 hours.</p>}
          <a className="s2-btn s2-btn-brass ph-go" href={`/products/${line?.slug || styleId}`} onClick={go}>Build this shade</a>
        </div>
      </div>
    </div>
  );
}
