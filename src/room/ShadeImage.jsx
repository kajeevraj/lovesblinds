// The product page's picture of your shade: a photograph-style window with your fabric in it, drawn at the size you typed.
// The cloth is cut from each color's own supplier photo (scripts/build-fabric-tiles.mjs, the large set), so its color and texture are the real ones; nothing about
// the light is invented on top of it beyond a faint shade at the edges. Your choices show as they would on the real shade: the mount (inside, or outside over the
// trim), the control (handle, chain, cord loop, motor end cap), the rail and cassette colors, a second shade for a double-stack, two cloths for Day & Night.
// It moves the way the chosen control moves the real shade: a handle to drag (Zero gravity), a chain or cord loop to pull, a remote to press (Motorized).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getSwatch } from '../data/swatchData.js';
import TILES from '../data/fabricTilesLg.json';
import { fabricArtStyle, paramsOfSwatch } from '../lib/fabricArt.js';
import { familyHex, isHex } from '../lib/swatchColor.js';
import { resolveLook, lookOfSwatch } from './textureBrowser.js';
import { formatInches } from '../lib/inches.js';
import { parseMech } from '../lib/drive.js';
import { chainColorOf, barColorOf, headColorOf, CORD_LOOP_COLORS } from '../lib/choices.js';
import { HandRemote } from './remotes.jsx';
import { SHARE_NOTE, WORKS_NOTE } from '../lib/remote.js';
import { useHubPrice } from '../lib/hubPrice.js';
import { zigbeeNote } from '../lib/hub.js';
import { driveNote } from './PreviewPane.jsx';
import { HEAD_WORD } from './shadeKinds.js';

const REF = 130;                  // the width (px) of the small shade the tile sizes were made for: the picture scales every tile by shade width / REF
const ROMAN_R = 0.2;              // a Roman's folds stack tight to this share of the cloth each takes in (so the fully raised stack is about a fifth of the drop)
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const cordColorOf = (id) => CORD_LOOP_COLORS.find((c) => c.id === id) || CORD_LOOP_COLORS[0];

// The cloth of one color: its own tile (exact), else the generated recipe (Roman, and colors with no tile yet) in the color the pickers show.
function cloth(kind, pick, k, seen = {}) {
  const sw = pick ? getSwatch(pick.swatchId, pick.fabricId) : null;
  const t = sw && TILES[sw.id];
  if (t) {
    const st = { backgroundColor: t.c, '--fab': `url(${t.f})`, '--fw': `${t.w * k}px`, '--fh': `${t.h * k}px` };
    if (t.a) { st['--front'] = `url(${t.a})`; st['--zs'] = `${t.s * k}px`; }
    if (t.sf) { st['--face'] = `url(${t.sf})`; st['--vn'] = t.v; st['--vk'] = t.k; }
    return { style: st, hex: t.c };
  }
  // a color with no cut tile: the color its own photo reads as (the same one its swatch in the picker shows), else its color family's,
  // never one fixed beige (that made e.g. White DTL1002 show as khaki)
  const hex = (sw && (seen[sw.id] || (isHex(sw.previewColor) ? sw.previewColor : familyHex(sw.colorFamily)))) || '#d9cdb8';
  const art = fabricArtStyle(kind === 'curtains' || kind === 'dream' ? 'roller' : kind, hex, sw ? paramsOfSwatch(sw.id) || {} : {});
  return { style: { ...art, '--fw': '120px', '--fh': '120px' }, hex };
}

// Where everything goes (px inside the stage). `ow`, `oh`: the glass opening in inches; the shade rectangle is what was typed.
function layoutFor(W, H, wi, hi, kind, outside) {
  const curtain = kind === 'curtains' || kind === 'dream';
  const c = 3.5, sill = 2.2;                                                    // trim and sill, inches
  let ow = wi, oh = hi, sx = 0, sy = 0;                                         // opening size, and the shade's offset from the opening's top left (inches)
  if (curtain) { ow = wi * 0.62; oh = hi * 0.62; sx = -(wi - ow) / 2; sy = -hi * 0.26; }
  else if (outside) { ow = Math.max(8, wi - 6); oh = Math.max(8, hi - 5); sx = -3; sy = -3; }
  const left = Math.min(-c, sx), right = Math.max(ow + c, sx + wi), top = Math.min(-c, sy - (curtain ? 3 : 0)), bottom = Math.max(oh + c + sill, sy + hi);
  const totW = right - left, totH = bottom - top;
  const padB = 34, padL = 30;                                                   // room for the size lines
  const s = Math.max(1.2, Math.min((W - padL - 24) / totW, (H - padB - 24) / totH));
  const ox = padL + (W - padL - totW * s) / 2 - left * s, oy = (H - padB - totH * s) / 2 - top * s + 4;
  return { s, ow, oh, c, sill, open: { x: ox, y: oy, w: ow * s, h: oh * s }, shade: { x: ox + sx * s, y: oy + sy * s, w: wi * s, h: hi * s }, curtain };
}

export default function ShadeImage({ kind, picks, double, width, height, mount, mech, cover, style = null, extras = {}, remoteType = 'ch1', shareNote = false, curtain = null, fallback = null, onCover = null }) {
  const hubPrice = useHubPrice();
  // the photo color of each picked color that has no cut tile (read once per color, as the picker does)
  const [seen, setSeen] = useState({});
  const pickIds = picks.map((p) => p?.swatchId || '').join('|');
  useEffect(() => {
    let dead = false;
    for (const p of picks) {
      const sw = p ? getSwatch(p.swatchId, p.fabricId) : null;
      if (!sw || TILES[sw.id] || isHex(sw.previewColor) || seen[sw.id]) continue;
      resolveLook(lookOfSwatch(sw), { small: true }).then((r) => { if (!dead && isHex(r?.hex)) setSeen((m) => ({ ...m, [sw.id]: r.hex })); }).catch(() => {});
    }
    return () => { dead = true; };
  }, [pickIds]); // eslint-disable-line react-hooks/exhaustive-deps
  const ref = useRef(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const read = () => { const r = el.getBoundingClientRect(); setBox((b) => (Math.abs(b.w - r.width) < 1 && Math.abs(b.h - r.height) < 1 ? b : { w: r.width, h: r.height })); };
    read();
    const ro = new ResizeObserver(read); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [shown, setShown] = useState(false);
  useEffect(() => { setShown(true); }, []);

  const w = Number(width) > 0 ? Number(width) : null, h = Number(height) > 0 ? Number(height) : null;
  const wi = clampN(w || 36, 12, 300), hi = clampN(h || 60, 12, 300);
  const sample = !picks.some(Boolean);
  const drv = parseMech(kind === 'curtains' || kind === 'dream' ? 'drapery' : kind, mech, { double });
  const soft = kind === 'cellular' || kind === 'roman' || kind === 'shangri-la';
  // the remote sits on the wall to the right of the window: keep that strip clear so it never covers the shade
  const remoteRoom = (drv.movement === 'motorized' || drv.movement === 'two-in-one') && kind !== 'curtains' && kind !== 'dream'
    ? ((kind === 'cellular' && (style === 'top-down-bottom-up' || style === 'day-night')) || (double && kind !== 'cellular' && kind !== 'roman' && kind !== 'shangri-la') ? 108 : 64) : 0;
  const g = box.w > 10 && box.h > 10 ? layoutFor(box.w - remoteRoom, box.h, wi, hi, kind, mount === 'outside') : null;
  const k = g ? Math.max(0.4, g.shade.w / REF) : 1;
  const px = (v) => `${Math.round(v * 10) / 10}px`;

  const first = cloth(kind, picks[0], k, seen), second = picks[1] ? cloth(kind, picks[1], k, seen) : first;
  const dayNight = kind === 'cellular' && style === 'day-night', tdbu = kind === 'cellular' && style === 'top-down-bottom-up';
  const many = !soft && !curtain && double && picks.length > 1;
  const barHex = soft ? headColorOf(extras.headColor).hex : barColorOf(extras.barColor).hex;
  const chain = extras.cordType === 'cord-loop' ? cordColorOf(extras.cordColor) : chainColorOf(extras.chainColor);
  const chained = drv.movement === 'chain', hasHandle = drv.movement === 'zero-gravity' || drv.movement === 'two-in-one';
  const withRemote = drv.movement === 'motorized' || drv.movement === 'two-in-one';
  const motorEnd = drv.movement === 'motorized' || drv.movement === 'two-in-one';
  const endSide = drv.side === 'left' ? 'left' : 'right';

  // ---- where the shade is, and moving it the way the chosen control moves it ----
  // Each part that moves keeps its bottom edge as a share of the shade's height (0 top, 1 the full drop): one shade; a double-stack's front and
  // back shades; a top-down/bottom-up's top and bottom rails; day & night's middle and bottom rails.
  //   Zero gravity (and 2 in 1): drag the handle on the bottom bar (or rail). Chain / cord loop: pull a strand of the loop (one raises, one lowers).
  //   Motorized (and 2 in 1): the remote in the corner of the picture runs the motor up or down until Stop or the end of its travel.
  // Every control also answers the arrow keys (Home and End go all the way).
  const rails = tdbu || dayNight;
  const start = curtain ? [] : many ? [0.62, 0.9] : tdbu ? [0.2, 0.86] : dayNight ? [0.5, 0.88] : kind === 'shangri-la' ? [1] : [0.88];   // Shangri-La starts down, vanes open
  const shapeKey = `${kind}|${many}|${tdbu}|${dayNight}|${!!curtain}`;
  const [posState, setPos] = useState({ key: shapeKey, p: start });
  const P = posState.key === shapeKey ? posState.p : start;                       // a new shape (double-stack, another cellular style) starts at its own default
  const posRef = useRef(P); posRef.current = P;
  const S = g?.shade;
  const headH = g ? clampN(g.s * (kind === 'roman' ? 2.2 : kind === 'cellular' ? 1.3 : 3.1), 10, 46) : 0;
  const barH = g ? clampN(g.s * (soft ? 1.2 : 1.1), 6, 22) : 0;
  // how far each part can go: up to the headrail (with the bar or rail under it), down to the full drop; two rails never pass each other
  // the least a compressed shade can be: cellular cells flatten to about a tenth of the drop, Roman folds stack to about a sixth
  const minShare = kind === 'cellular' ? 0.1 : kind === 'roman' ? ROMAN_R : 0;
  const limits = (i, p) => {
    if (!S) return [0, 1];
    const top = (headH + barH) / S.h, gap = (barH * 1.4) / S.h;
    if (rails) return i === 0 ? [(headH + barH * 0.5) / S.h, Math.max((headH + barH * 0.5) / S.h, p[1] - gap)] : [Math.min(1, p[0] + gap), 1];
    return [Math.min(Math.max(top, minShare ? (headH + minShare * (0.88 * S.h - headH)) / S.h : 0), 0.5), 1];   // a cellular or Roman never vanishes: it stacks up under the headrail and stays there
  };
  const limRef = useRef(limits); limRef.current = limits;
  const setAt = (i, v) => {
    const p = posRef.current.slice(); const [a, b] = limRef.current(i, p);
    p[i] = clampN(v, a, b); posRef.current = p; setPos({ key: shapeKey, p });
    return p[i] <= a + 1e-4 ? -1 : p[i] >= b - 1e-4 ? 1 : 0;                    // -1 or 1: it reached the top or the bottom
  };

  // the motor: a steady travel (about 4 seconds top to bottom) until Stop, or until it reaches the end
  const motor = useRef({ dir: [0, 0], raf: 0, t: 0 });
  const stopMotor = (i = null) => { const m = motor.current; if (i == null) m.dir = [0, 0]; else m.dir[i] = 0; };
  useEffect(() => () => cancelAnimationFrame(motor.current.raf), []);
  useEffect(() => { stopMotor(); }, [shapeKey, drv.movement]);                  // eslint-disable-line react-hooks/exhaustive-deps
  const runMotor = (i, dir) => {
    const m = motor.current;
    if (dir && matchMedia('(prefers-reduced-motion: reduce)').matches) { setAt(i, dir < 0 ? 0 : 1); return; }
    m.dir[i] = dir;
    if (!dir || m.raf) return;
    m.t = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - m.t) / 1000); m.t = now;
      m.dir.forEach((d, k) => { if (d && setAt(k, (posRef.current[k] ?? 0) + d * 0.24 * dt) === d) m.dir[k] = 0; });
      m.raf = m.dir.some(Boolean) ? requestAnimationFrame(step) : 0;
    };
    m.raf = requestAnimationFrame(step);
  };
  const [lit, setLit] = useState(null);
  const litTimer = useRef(0);
  useEffect(() => () => clearTimeout(litTimer.current), []);
  const press = (key) => {
    const two = /^(top|bot)(Up|Down|Stop)$/.exec(String(key));                 // a two-motor cellular: a column for each rail
    const [who, what] = two ? [two[1] === 'top' ? 'front' : 'back', two[2].toLowerCase()] : String(key).includes(':') ? String(key).split(':') : ['front', key];
    const i = who === 'back' ? 1 : 0;
    if (i < P.length) runMotor(i, what === 'up' ? -1 : what === 'down' ? 1 : 0);
    setLit(key); clearTimeout(litTimer.current); litTimer.current = setTimeout(() => setLit(null), 320);
  };

  // dragging a handle (or a strand of the chain): the part follows the finger
  const drag = useRef(null);
  const [pulling, setPulling] = useState(null);                                 // the chain strand being pulled ('raise' or 'lower')
  const onDown = (i, sign = 1) => (e) => {
    if (!S) return;
    stopMotor(i);
    drag.current = { i, sign, y0: e.clientY, p0: posRef.current[i] ?? 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId); e.preventDefault();
    setPulling(e.currentTarget.dataset.strand || null);
  };
  const onMove = (e) => { const d = drag.current; if (!d || !S) return; setAt(d.i, d.p0 + d.sign * (e.clientY - d.y0) / S.h); };
  const onUp = (e) => { drag.current = null; setPulling(null); e.currentTarget.releasePointerCapture?.(e.pointerId); };
  const onKey = (i) => (e) => {
    const cur = posRef.current[i] ?? 0, step = e.shiftKey ? 0.09 : 0.03;
    const v = { ArrowUp: cur - step, ArrowLeft: cur - step, ArrowDown: cur + step, ArrowRight: cur + step, PageUp: cur - 0.1, PageDown: cur + 0.1, Home: 0, End: 1 }[e.key];
    if (v == null) return;
    e.preventDefault(); stopMotor(i); setAt(i, v);
  };
  const slider = (i, label) => ({
    role: 'slider', tabIndex: 0, 'aria-label': label, 'aria-orientation': 'vertical', 'aria-valuemin': 0, 'aria-valuemax': 100,
    'aria-valuenow': Math.round((P[i] ?? 0) * 100), 'aria-valuetext': `${Math.round((P[i] ?? 0) * 100)}% lowered`, onKeyDown: onKey(i),
  });

  // ---- the shade, part by part (all in px, relative to the shade's own box) ----
  const top0 = tdbu && S ? S.h * P[0] : 0;                                      // top-down/bottom-up: the top rail
  const mid = dayNight && S ? S.h * P[0] : 0;                                   // day & night: the middle rail
  const clothBottom = S ? S.h * (rails ? P[1] : P[0]) : 0;
  const wrapped = (kind === 'roller' || kind === 'zebra') && cover !== 'none';
  // Shangri-La: the vanes open only once the shade is all the way down, and turn shut again as soon as it starts to rise (as the real shade does)
  const vanesOpen = kind === 'shangri-la' && (P[0] ?? 0) >= 0.985;
  // which part of the window each fabric covers right now (shares of the drop, by pick), for the page theme that follows the shade
  // a zebra is see-through while its sheer bands line up (the two layers' slip is near a whole band pitch), and closed when solid sits over sheer
  const zebraOpen = kind === 'zebra' && S && (() => { const pitch = parseFloat(first?.style?.['--fh']) || 28, rel = ((((0.88 * S.h - (rails ? 0 : S.h * P[0])) % pitch) + pitch) % pitch) / pitch; return Math.min(rel, 1 - rel) < 0.2; })();
  const coverSig = curtain ? '' : `${P.map((v) => v.toFixed(3)).join(',')}|${many}|${tdbu}|${dayNight}|${vanesOpen}|${!!zebraOpen}`;
  useEffect(() => {
    if (!onCover || curtain) return;
    onCover(many ? [{ from: 0, to: P[0], i: 0 }, { from: 0, to: P[1], i: 1 }]
      : dayNight ? [{ from: 0, to: P[0], i: 0 }, { from: P[0], to: P[1], i: 1 }]
        : tdbu ? [{ from: P[0], to: P[1], i: 0 }]
          : [{ from: 0, to: P[0], i: 0, open: vanesOpen || !!zebraOpen }]);
  }, [coverSig]); // eslint-disable-line react-hooks/exhaustive-deps
  // How each cloth behaves as the shade rises (so it is never just cropped):
  //   Roller, Zebra, Shangri-La: the cloth rolls up into the head, so its weave travels up with the bottom bar (pinned to the bar, not to the top) and a soft curl shows where it goes round the roll.
  //   Cellular: the pleats squeeze together as the bottom rail rises.   Roman: the flat cloth lifts and the folds stack up at the bottom, under the flat part.
  const pin = kind === 'roman' ? 'left top' : kind === 'shangri-la' ? 'left bottom, left bottom, left bottom' : 'left bottom';
  const restDrop = 0.88 * (S?.h || 0);
  const clothLook = (st, vis, rest, extra = {}) => {
    let o = { ...st, backgroundPosition: pin, ...extra };
    // Cellular: the cells are real, so the same number of them squash together toward the headrail as the bottom rail rises (nothing wraps; the cloth just compresses).
    if (kind === 'cellular' && rest > 0) {
      const hh = rails ? 0 : headH, restV = Math.max(1, rest - hh), sc = clampN((vis - hh) / restV, 0.05, 1);
      if (st['--fab']) o = { ...o, '--fh': `${parseFloat(st['--fh']) * sc}px` };
      else o = { ...o, backgroundSize: `100% ${26 * sc}px` };
    }
    // Roman (flat fold): rings sewn on the back every `s` of cloth (about 9 in, adjusted so a whole number fit the drop) hold the cloth; the cords lift the bottom rail.
    // The cloth above stays flat and still. The bottom rail lifts the pleats under it, each stacked tight to a fifth of the ring spacing. The one pleat being formed
    // sits between the flat cloth and the stack: it is `s` tall while flat, then bows out and closes up (its height and its shading change smoothly) until it
    // lies on the stack and the next one starts. Lowering runs the same thing backwards.
    if (kind === 'roman' && rest > 0 && S) {
      const hh = rails ? 0 : headH, restV = Math.max(1, rest - hh), lift = clampN(restV - (vis - hh), 0, restV);
      const N = Math.max(2, Math.round(restV / (9 * (S.h / hi)))), sp = restV / N, p0 = ROMAN_R * sp;
      const n = clampN(lift / (sp - p0), 0, N), whole = Math.min(N, Math.floor(n + 1e-6)), f = whole >= N ? 0 : n - whole;
      const hf = whole >= N ? 0 : sp - f * (sp - p0), bow = f * f * (3 - 2 * f);                  // the forming pleat: its height, and how far it has bowed
      o = { ...o, '--p0': px(p0), '--full': px(whole * p0), '--part': px(hf), '--pf': bow.toFixed(3) };
    }
    return o;
  };
  const curlOf = (vis, rest) => (kind === 'roller' || kind === 'zebra' || kind === 'shangri-la') && rest > 0 ? clampN((1 - vis / rest) * 22, 0, 16) : 0;
  const gripW = S ? clampN(S.w * 0.1, 26, 54) : 30;
  // which part the chain moves (the bottom one), and which parts get a handle: Zero gravity and 2 in 1 every part; a chain-pulled two-rail shade its top rail
  const chainPart = rails ? 1 : 0;
  const handleParts = curtain ? [] : hasHandle ? P.map((_, i) => i) : chained && rails ? [0] : [];
  const partName = (i) => (many ? ['Front shade', 'Back shade'][i] : tdbu ? ['Top rail', 'Bottom rail'][i] : dayNight ? ['Middle rail', 'Bottom rail'][i] : 'Shade');

  // A zebra is two layers of cloth, each a run of solid and sheer bands, hung one behind the other. Moving the shade turns the roller, and the layers slip past
  // each other in OPPOSITE directions (the front layer one way, the back layer the other, the same amount each). Where a solid band of one layer meets a sheer band of
  // the other the shade is closed; where solid meets solid (and sheer meets sheer) it is open. The bands repeat every `pitch`, so the slip repeats too.
  const zebraLayers = (vis) => {
    const st = first.style, tiled = !!st['--front'];
    const pitch = tiled ? parseFloat(st['--fh']) : 28;
    const sh = ((((restDrop - vis) * 0.5) % pitch) + pitch) % pitch;                    // each layer moves half of the relative slip
    if (tiled) {
      // both layers are the same cloth: solid bands (with the weave) and sheer bands you can see through. Each layer carries its own weave, so the texture moves with its layer.
      const layer = (pos) => ({ '--front': st['--front'], '--fw': st['--fw'], '--fh': st['--fh'], backgroundColor: 'transparent', backgroundImage: 'var(--front)', backgroundSize: 'var(--fw) var(--fh)', backgroundRepeat: 'repeat', backgroundPosition: pos });
      return { back: layer(`0 calc(100% - ${px(sh)})`), front: layer(`0 calc(100% + ${px(sh)})`) };
    }
    const solid = st.backgroundColor || '#d9cdb8';                                      // a color with no photo yet: plain bands of its solid and sheer colors
    const sheer = (String(st.backgroundImage || '').match(/(rgba?\([^)]*\)|#[0-9a-f]{6})\s+14px/i) || [])[1] || solid;
    const alpha = (c, a) => (c.startsWith('#') ? `rgba(${[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join(',')},${a})` : c.replace(/^rgb\(/, 'rgba(').replace(/\)$/, `,${a})`));
    const bands = (top, bottom) => `repeating-linear-gradient(180deg, ${top} 0 14px, ${bottom} 14px 28px)`;
    return {
      back: { backgroundColor: 'transparent', backgroundImage: bands(solid, alpha(sheer, 0.35)), backgroundSize: '100% 28px', backgroundRepeat: 'repeat', backgroundPosition: `0 calc(100% - ${px(sh)})` },
      front: { backgroundColor: 'transparent', backgroundImage: bands(solid, alpha(sheer, 0.35)), backgroundSize: '100% 28px', backgroundRepeat: 'repeat', backgroundPosition: `0 calc(100% + ${px(sh)})` },
    };
  };

  const shadeBody = !g ? null : (() => {
    if (g.curtain) return null;
    const headStyle = soft ? { background: headHex(barHex) } : wrapped ? first.style : { background: 'linear-gradient(#f6f3ec,#dcd6c9)' };
    const frontBottom = clothBottom;
    const loopLen = Math.min(S.h * 0.62, S.h * 0.88 - headH), travel = S.h;      // the loop hangs the same length wherever the shade is; its beads run as it moves
    const chainPos = (P[chainPart] ?? 0) * travel;
    return (
      <div className={`si-shade si-s-${kind}`} style={{ left: px(S.x), top: px(S.y), width: px(S.w), height: px(S.h) }}>
        {many && <div className={`si-cloth si-k-${kind}`} style={{ ...clothLook(second.style, S.h * P[1], restDrop), top: 0, height: px(S.h * P[1]) }}>{curlOf(S.h * P[1], restDrop) > 0.5 && <i className="si-curl" style={{ height: px(curlOf(S.h * P[1], restDrop)) }} />}<i className="si-bar" style={{ background: barHex, height: px(barH) }} /></div>}
        {dayNight ? (
          <>
            <div className={`si-cloth si-k-${kind}`} style={{ ...clothLook(first.style, mid, 0.5 * S.h), top: 0, height: px(mid) }} />
            <div className={`si-cloth si-k-${kind}`} style={{ ...clothLook(second.style, clothBottom - mid, 0.38 * S.h), top: px(mid), height: px(Math.max(0, clothBottom - mid)) }}><i className="si-bar" style={{ background: barHex, height: px(barH) }} /></div>
            <i className="si-rail" style={{ top: px(mid - barH / 2), height: px(barH), background: barHex }} />
          </>
        ) : kind === 'zebra' ? (() => {
          const z = zebraLayers(frontBottom - top0), box = { top: px(top0), height: px(Math.max(0, frontBottom - top0)) };
          return (
            <>
              <div className="si-cloth si-zb" style={{ ...z.back, ...box }} />
              <div className="si-cloth si-zl" style={{ ...z.front, ...box }}>
                {curlOf(frontBottom - top0, restDrop) > 0.5 && <i className="si-curl" style={{ height: px(curlOf(frontBottom - top0, restDrop)) }} />}
                <i className="si-bar" style={{ background: barHex, height: px(barH) }} />
              </div>
            </>
          );
        })() : (
          <div className={`si-cloth si-k-${kind}${vanesOpen ? ' vanes-open' : ''}`} style={{ ...clothLook(first.style, frontBottom - top0, tdbu ? 0.66 * S.h : restDrop, kind === 'shangri-la' ? { '--o': vanesOpen ? 0.72 : 1, '--gap': vanesOpen ? 0.5 : 0, '--barh': px(barH), ...(first.style['--fab'] ? {} : { '--fh': '30px' }) } : {}), top: px(top0), height: px(Math.max(0, frontBottom - top0)) }}>
            {curlOf(frontBottom - top0, restDrop) > 0.5 && <i className="si-curl" style={{ height: px(curlOf(frontBottom - top0, restDrop)) }} />}
            {!soft && <i className="si-bar" style={{ background: many && extras.bottomWrap !== 'none' ? undefined : barHex, height: px(barH) }} />}
            {soft && kind !== 'roman' && <i className="si-rail" style={{ bottom: 0, top: 'auto', height: px(barH), background: barHex }} />}
            {kind === 'roman' && <i className="si-hem" />}
          </div>
        )}
        {tdbu && <i className="si-rail" style={{ top: px(top0 - barH / 2), height: px(barH), background: barHex }} />}
        {(kind === 'roller' || kind === 'zebra') && !wrapped && curlOf(frontBottom - top0, restDrop) > 0.5 && (
          <div className="si-cloth si-roll" style={{ ...first.style, top: px(headH - 3), height: px(3 + curlOf(frontBottom - top0, restDrop) * 0.9) }} />
        )}
        <div className={`si-head si-h-${kind}`} style={{ ...headStyle, height: px(headH) }}>{motorEnd && <i className={`si-motor ${endSide}`} />}</div>
        {handleParts.map((i) => {
          const y = (rails && i === 0 ? (tdbu ? top0 : mid) : S.h * P[i]) - (rails && i === 0 ? 0 : barH * 0.5);
          const x = handleParts.length > 1 ? (i === 0 ? 0.4 : 0.6) : 0.5;      // two handles sit a little apart so both can be reached
          return (
            <button key={i} type="button" className={`si-grip${many && i === 1 && P[1] < P[0] ? ' behind' : ''}`} data-part={i} {...slider(i, `${partName(i)} handle. Drag it, or use the arrow keys, to raise or lower`)}
              style={{ top: px(y), left: `${x * 100}%`, '--gw': px(gripW) }} onPointerDown={onDown(i)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}><i /></button>
          );
        })}
        {chained && drv.side && (
          <div className={`si-chain-loop ${endSide}${extras.cordType === 'cord-loop' ? ' cord' : ''}${pulling ? ` pulling-${pulling}` : ''}`} style={{ top: px(headH - 2), height: px(loopLen), '--chain': chain.hex, '--run': px(chainPos) }}
            {...slider(chainPart, extras.cordType === 'cord-loop' ? 'Cord loop. Pull a cord, or use the arrow keys, to raise or lower the shade' : 'Chain. Pull a strand, or use the arrow keys, to raise or lower the shade')}>
            <i className="si-strand a" /><i className="si-strand b" />
            <span className="si-strand-hit" data-strand="raise" onPointerDown={onDown(chainPart, -1)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
            <span className="si-strand-hit" data-strand="lower" onPointerDown={onDown(chainPart, 1)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
            {/* the grab handle on the loop: pull it down to lower the shade, push it up to raise it; it stays wherever it is left, like the chain itself */}
            <span className={`si-chain-grip${pulling ? ' tugging' : ''}`} data-grab="1" aria-hidden="true" style={{ '--tug': px(clampN(((P[chainPart] ?? 0) - 0.88) * S.h, -loopLen * 0.5, 44)) }}
              onPointerDown={onDown(chainPart, 1)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}><i /></span>
          </div>
        )}
      </div>
    );
  })();

  // curtains: a rod or track, and panels that hang from it; dream curtains: narrow panels on a ceiling track
  const curtainBody = !g || !g.curtain ? null : (() => {
    const dream = kind === 'dream';
    const full = String(curtain?.fullness || '2x').replace(/x.*/, '');
    const dens = clampN(parseFloat(full) || 2, 1, 3);
    const pleat = clampN(S.w * 0.075 / (dens * 0.6), 6, 40);
    const grommet = curtain?.styleId === 'grommet', ripple = /ripple/.test(curtain?.styleId || '');
    const panelW = S.w * (curtain?.panels === 'pair' ? 0.3 : 0.36);
    const panels = dream
      ? Array.from({ length: 8 }, (_, i) => ({ x: (S.w / 8) * i + 2, w: S.w / 8 - 4 }))
      : curtain?.panels === 'pair' ? [{ x: 0, w: panelW }, { x: S.w - panelW, w: panelW }] : [{ x: curtain?.stack === 'right' ? S.w - panelW : 0, w: panelW }];
    const railH = clampN(g.s * 1.1, 4, 12);
    return (
      <div className="si-shade si-s-curtains" style={{ left: px(S.x), top: px(S.y), width: px(S.w), height: px(S.h) }}>
        {panels.map((p, i) => (
          <div key={i} className={`si-cloth si-panel${dream ? ' si-dream' : ''}${grommet ? ' si-grommet' : ''}${ripple ? ' si-ripple' : ''}`}
            style={{ ...first.style, left: px(p.x), width: px(p.w), top: px(railH), height: px(S.h - railH), '--pp': px(dream ? p.w / 2.4 : pleat) }} />
        ))}
        <i className={`si-rod${dream ? ' track' : ''}`} style={{ height: px(railH) }} />
        {!dream && <><i className="si-finial l" style={{ width: px(railH * 1.9), height: px(railH * 1.9) }} /><i className="si-finial r" style={{ width: px(railH * 1.9), height: px(railH * 1.9) }} /></>}
      </div>
    );
  })();

  const o = g?.open;
  const note = (
    <p className="pv-note">
      {sample ? 'Showing a sample color. Pick yours to see it here. ' : ''}{!w || !h ? 'Showing a typical window. Enter your size to see yours to scale. ' : ''}
      {curtain ? '' : <>{driveNote(drv, extras, many, false, HEAD_WORD[kind])}.{chained ? (extras.cordType === 'cord-loop' ? ' Pull the cord to raise or lower.' : ' Pull the chain to raise or lower.') : ''}{withRemote ? ' Use the remote in the picture to raise or lower.' : ''}{kind === 'zebra' ? ' Raising or lowering slides the two layers past each other, so the sheer and solid bands open and close.' : ''}{kind === 'shangri-la' ? ' The vanes open when the shade reaches the bottom, and close before it rises.' : ''}</>}
    </p>
  );
  const tile = withRemote && (
    <div className="pv-incl pv-incl-under pv-incl-text">
      <span className="pv-incl-title">Included: remote</span>
      {drv.movement === 'motorized' && drv.control === 'app-remote' && <div className="pv-works-row"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.2" /><circle cx="12" cy="18.6" r="0.9" /></svg><span>{WORKS_NOTE['app-remote']}</span></div>}
      {drv.movement === 'motorized' && drv.control === 'zigbee' && <div className="pv-works-row"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" /><circle cx="12" cy="12" r="2" /></svg><span>{zigbeeNote(hubPrice)}</span></div>}
      {drv.movement === 'motorized' && drv.control === 'matter' && <div className="pv-works-row"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="3.5" width="11" height="17" rx="5" /><circle cx="12" cy="9" r="1.2" /></svg><span>{WORKS_NOTE.matter}</span></div>}
      {shareNote && <div className="pv-share">{SHARE_NOTE}</div>}
    </div>
  );

  return (
    <div className="pv">
      <div className={`pv-stage ready si-stage${shown ? ' in' : ''}`} ref={ref} role="group" aria-label={`Your ${kind === 'curtains' ? 'curtains' : kind === 'dream' ? 'Dream Curtains' : `${kind} shade`}${w && h ? `, ${formatInches(w)} by ${formatInches(h)} inches` : ''}`}>
        <div className="si-wall" />
        <div className="si-fallback" aria-hidden={!!g}>{!g && fallback}</div>
        {g && (
          <>
            <i className="si-sill" style={{ left: px(o.x - g.c * g.s - 1.4 * g.s), top: px(o.y + o.h + g.c * g.s - 0.2 * g.s), width: px(o.w + 2 * g.c * g.s + 2.8 * g.s), height: px(g.sill * g.s) }} />
            <i className="si-casing" style={{ left: px(o.x - g.c * g.s), top: px(o.y - g.c * g.s), width: px(o.w + 2 * g.c * g.s), height: px(o.h + 2 * g.c * g.s), borderWidth: px(g.c * g.s) }} />
            <i className="si-glass" style={{ left: px(o.x), top: px(o.y), width: px(o.w), height: px(o.h) }} />
            {shadeBody}{curtainBody}
            {withRemote && !g.curtain && <HandRemote type={remoteType} lit={lit} onPress={press} shades={many ? ['Front shade', 'Back shade'] : null} upperLabel={dayNight ? 'Middle rail' : null} />}
            {w && h && (
              <>
                <span className="si-dim si-dim-w" style={{ left: px(g.shade.x), width: px(g.shade.w), top: px(Math.min(box.h - 26, Math.max(g.shade.y + g.shade.h, o.y + o.h + g.c * g.s + g.sill * g.s) + 12)) }}><b>{formatInches(w)} in</b></span>
                <span className="si-dim si-dim-h" style={{ top: px(g.shade.y), height: px(g.shade.h), left: px(Math.max(8, Math.min(g.shade.x, o.x - g.c * g.s) - 22)) }}><b>{formatInches(h)} in</b></span>
              </>
            )}
          </>
        )}
      </div>
      {tile}
      {note}
    </div>
  );
}

// a head color as a rail: the flat color with a soft round-over, so a white rail is not a flat white bar
function headHex(hex) { return `linear-gradient(180deg, rgba(255,255,255,.55), rgba(255,255,255,0) 35%, rgba(0,0,0,.14)), ${hex}`; }
