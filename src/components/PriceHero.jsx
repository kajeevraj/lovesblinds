import { fabricArtStyle, paramsOfSwatch } from '../lib/fabricArt.js';
import FABRIC_TILES from '../data/fabricTiles.json';
import { tileStyle } from '../lib/fabricTileStyle.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getLine } from '../data/lines.js';
import { swatchesFor } from '../data/swatchData.js';
import { defaultMovement } from '../lib/drive.js';
import { useLineCatalog } from '../lib/useCatalog.js';
import { priceRequest, usePriceState } from '../lib/estimate.js';
import { buildSelection } from '../lib/lineSelection.js';
import { saveDraft } from '../lib/drafts.js';
import { resolveLook, lookOfSwatch, typeOfSwatch, zebraInfo } from '../room/textureBrowser.js';
import { makePick } from './SwatchPicker.jsx';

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
// the last real price, kept on screen while the next one loads (no flashing dots)
function useHeld(v) { const r = useRef(null); if (v != null) r.current = v; return v != null ? v : r.current; }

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

// the product pages hold a color as a pick ({ swatchId, fabricId, code ... }), not as the catalog swatch itself
const choiceFor = (id, swatch) => {
  if (!swatch) return null;
  const sw = makePick(swatch, null);
  switch (id) {
    case 'roller': return { mode: 'single', front: sw };
    case 'roman': return { pick: sw, lining: 'light-filtering', romanStyle: 'flat' };
    case 'cellular': return { pick: sw, type: 'standard' };
    default: return { pick: sw };
  }
};

// the colors offered for a style (up to 7 different families; rollers only solar and blackout)
function useStyleColors(style) {
  const { status } = useLineCatalog(style.catalog);
  return useMemo(() => {
    if (status !== 'ready') return [];
    const all = swatchesFor(style.catalog).filter((s) => s.thumb || s.previewColor);
    const want = style.id === 'roller' ? all.filter((s) => s.family === 'solar' || s.family === 'blackout') : all;
    const list = want.length ? want : all;
    const rank = ['White','Cream/Ivory','Beige/Tan','Gray','Blue','Green','Brown','Charcoal/Black'];
    const ord = (s) => { const i = rank.indexOf(s.colorFamily); return i < 0 ? 99 : i; };
    const seen = new Set(), out = [];
    for (const s of list.slice().sort((a, b) => ord(a) - ord(b))) { const k = s.colorFamily || s.id; if (seen.has(k)) continue; seen.add(k); out.push(s); if (out.length >= 7) break; }
    return out;
  }, [status, style]);
}

// what each fabric looks like: the same drawing the color pickers and the 3D preview use (a seamless tile at the fabric's own color),
// never the supplier's close-up photo stretched over the window
function useTiles(colors) {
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
  return tiles;
}

// each style wears its own generated cloth, drawn from the fabric's color (src/lib/fabricArt.js)
// ... and by that color's own measurements (kind of cloth, contrast, direction), taken from its photo; a Zebra also takes the photo's own sheer-band color
const fabricStyle = (styleId, tl, sw, zi) => {
  // the color's own fabric, cut from its supplier photo (scripts/build-fabric-tiles.mjs): its real color and texture
  const t = sw && FABRIC_TILES[sw.id];
  if (t) return tileStyle(t);
  return fabricArtStyle(styleId, tl?.hex || sw?.previewColor || '#D9CDB8', { ...(sw ? paramsOfSwatch(sw.id) : null), t: (sw && (typeOfSwatch(lookOfSwatch(sw)))) || undefined, sheerHex: zi?.sheerHex });
};

// one style: a small window wearing the style, its name and its price for the size typed above
function StyleCard({ style, selected, onSelect, width, height, pickIdx, onSelectedData, playDelay = 0 }) {
  const colors = useStyleColors(style);
  const tiles = useTiles(colors);
  const sw = colors[pickIdx] || colors[0] || null;
  const line = getLine(style.id);
  const w = parseFloat(width), h = parseFloat(height);
  const req = sw && line && w > 0 && h > 0 ? priceRequest(line, choiceFor(style.id, sw), defaultMovement(style.id), w, h) : null;
  const { loading, result } = usePriceState(req);
  const price = result && result.price != null ? Number(result.price) : null;
  const held = useHeld(price), shown = useCount(held);
  useEffect(() => { if (selected) onSelectedData({ colors, tiles, sw, price, loading, result, req, line }); });
  const tl = sw ? tiles[sw.id] : null;
  const [zi, setZi] = useState(null);                         // a Zebra's own sheer-band color, read from its photo
  useEffect(() => { let off = false; if (style.id !== 'zebra' || !sw) { setZi(null); return undefined; } zebraInfo(lookOfSwatch(sw)).then((z) => { if (!off) setZi(z ? { sheerHex: z.sheerHex } : null); }, () => {}); return () => { off = true; }; }, [style.id, sw && sw.id]);
  const st = fabricStyle(style.id, tl, sw, zi), sk = `${sw ? sw.id : 'x'}-${tl ? 't' : 'n'}-${zi && zi.sheerHex || ''}`;
  // crossfade: keep the previous color underneath while the new one fades in over it
  const [layers, setLayers] = useState([{ k: sk, st }]);
  useEffect(() => {
    setLayers((ls) => (ls[ls.length - 1].k === sk ? ls.map((l, i) => (i === ls.length - 1 ? { k: sk, st } : l)) : [...ls.slice(-1), { k: sk, st }]));
  }, [sk, tl && tl.url]);
  useEffect(() => { if (layers.length < 2) return; const t = setTimeout(() => setLayers((ls) => ls.slice(-1)), 500); return () => clearTimeout(t); }, [layers]);
  // the style's own motion (styles.css .ph-play): once when the cards first show (one after another), and again when a card is hovered or chosen
  const [play, setPlay] = useState(0);
  const start = () => setPlay((p) => (p > 0 ? p : 1));
  useEffect(() => { const t = setTimeout(start, 700 + playDelay); return () => clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (selected) start(); }, [selected]);
  const moving = play > 0 && layers.length < 2;
  return (
    <button type="button" className={`ph-card${selected ? ' on' : ''}`} onClick={onSelect} onMouseEnter={start} aria-pressed={selected}>
      <span className="ph-mini" aria-hidden="true">
        <span className="ph-glass" />
        <span className="ph-shade">{layers.map((l, i) => (
          <span key={l.k} className={`ph-fabric ph-k-${style.id}${i === layers.length - 1 && layers.length > 1 ? ' ph-fade' : ''}${moving ? ' ph-play' : ''}`} style={l.st} onAnimationEnd={(e) => { if (e.animationName !== 'ph-fadein') setPlay(0); }}>
            <span className="ph-stack" /><span className="ph-hem" />
          </span>))}</span>
        <span className="ph-bar" />
      </span>
      <span className="ph-card-name">{style.label}</span>
      <span className={`ph-card-price${loading ? ' ph-wait' : ''}`}>{held != null && (loading || price != null) ? money(shown ?? held) : result && (result.custom_size || result.price_on_request) ? 'By quote' : ' '}</span>
    </button>
  );
}

export default function PriceHero({ navigate }) {
  const [styleId, setStyleId] = useState('roller');
  const [width, setWidth] = useState('36');
  const [height, setHeight] = useState('60');
  const [picks, setPicks] = useState({});                       // each style remembers its own color
  const pickIdx = picks[styleId] || 0, setPickIdx = (i) => setPicks((o) => ({ ...o, [styleId]: i }));
  const [sel, setSel] = useState({ colors: [], tiles: {}, sw: null, price: null, loading: false, result: null, req: null, line: null });
  const { colors, tiles, sw, price, loading, result, req, line } = sel;
  const held = useHeld(price), shown = useCount(held);
  const w = parseFloat(width), h = parseFloat(height);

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
  if (!req) note = 'Enter a width and height to see your price.';
  else if (result && result.custom_size) note = 'That size needs a custom quote. We reply with a written price within 48 hours.';
  else if (result && result.price_on_request) note = 'We quote this color by email within 48 hours. Try another color to see an instant price.';
  else if (result && result.error) note = 'Could not reach the price list. Try again in a moment.';
  const styleName = STYLES.find((x) => x.id === styleId)?.label;
  const totalColors = useMemo(() => { const st = STYLES.find((x) => x.id === styleId); if (!st || !colors.length) return 0; return new Set(swatchesFor(st.catalog).filter((x) => x.thumb || x.previewColor).map((x) => x.colorFamily ? x.id : x.id)).size; }, [styleId, colors]);

  return (
    <div className="ph" role="group" aria-label="Instant price">
      <div className="ph-top">
        <div className="ph-row">
          <label className="ph-field"><span>Width (inches)</span><input inputMode="decimal" value={width} onChange={(e) => setWidth(e.target.value)} aria-label="Width in inches" /></label>
          <label className="ph-field"><span>Height (inches)</span><input inputMode="decimal" value={height} onChange={(e) => setHeight(e.target.value)} aria-label="Height in inches" /></label>
        </div>
        <p className="ph-lead">Your size, priced in every style. Tap one to choose it.</p>
      </div>
      <div className="ph-cards" role="group" aria-label="Shade style">
        {STYLES.map((st, i) => (
          <StyleCard key={st.id} playDelay={i * 450} style={st} selected={st.id === styleId} onSelect={() => setStyleId(st.id)} width={width} height={height} pickIdx={picks[st.id] || 0} onSelectedData={st.id === styleId ? setSelIfChanged(setSel) : noop} />
        ))}
      </div>
      <div className="ph-pick">
        <div className="ph-colors" aria-label={`${styleName} color`}>
          {colors.map((c, i) => (
            <button key={c.key || c.id} type="button" className={i === pickIdx ? 'on' : ''} onClick={() => setPickIdx(i)} aria-label={c.displayName || 'Color'} aria-pressed={i === pickIdx} title={c.displayName}
              style={{ backgroundColor: FABRIC_TILES[c.id]?.c || paramsOfSwatch(c.id)?.x || tiles[c.id]?.hex || c.previewColor || '#D9CDB8' }} />
          ))}
          {totalColors > colors.length && <a className="ph-more" href={`/products/${line?.slug || styleId}`} onClick={go}>+{totalColors - colors.length} more</a>}
        </div>
        {totalColors > colors.length && <p className="ph-hint">A small taste: {totalColors} {styleName} colors in all, plus control, mount, motor and more.</p>}
        <div className="ph-price" aria-live="polite">
          {held != null && (loading || price != null) ? (<><span className={`ph-amt${loading ? ' ph-wait' : ''}`}>{money(shown ?? held)}</span><span className="ph-per">{styleName}{sw?.displayName ? `, ${sw.displayName}` : ''}, {width} × {height} in</span></>)
            : <span className="ph-note">{note}</span>}
        </div>
        {held != null && (loading || price != null) && <p className="ph-fine">Free shipping, ships in 2-3 weeks. Final price confirmed in writing within 48 hours.</p>}
        <a className="s2-btn s2-btn-brass ph-go" href={`/products/${line?.slug || styleId}`} onClick={go}>{totalColors ? `Choose from all ${totalColors} colors` : 'Build this shade'}<span aria-hidden="true"> →</span></a>
      </div>
    </div>
  );
}

const noop = () => {};
// the selected card reports its colors and price up; only a real change re-renders the hero
function setSelIfChanged(setSel) {
  return (d) => setSel((o) => (o.sw === d.sw && o.price === d.price && o.loading === d.loading && o.colors === d.colors && o.tiles === d.tiles && o.result === d.result && o.line === d.line && !!o.req === !!d.req ? o : d));
}

// "About $X for a 24 × 36 in window": a style's price at one small size, from the same price function as everything else,
// so the style cards can show a real number. Uses the style's first color (the order the price hero uses).
const START_W = 24, START_H = 36;
export function StartPrice({ lineId }) {
  const style = STYLES.find((s) => s.id === lineId);
  const colors = useStyleColors(style || STYLES[0]);
  const line = getLine(lineId);
  const sw = style ? colors[0] : null;
  const req = sw && line ? priceRequest(line, choiceFor(lineId, sw), defaultMovement(lineId), START_W, START_H) : null;
  const { result } = usePriceState(req);
  const price = result && result.price != null ? Number(result.price) : null;
  if (!style) return <span className="lb-start">Priced to your size</span>;
  return <span className="lb-start">{price != null ? <>About <b>{money(price)}</b> for {START_W} × {START_H} in</> : <span className="lb-start-wait">Pricing…</span>}</span>;
}
