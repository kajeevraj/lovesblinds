// The product page's picture of your shade: a photograph-style window with your fabric in it, drawn at the size you typed.
// The cloth is cut from each color's own supplier photo (scripts/build-fabric-tiles.mjs, the large set), so its color and texture are the real ones; nothing about
// the light is invented on top of it beyond a faint shade at the edges. Your choices show as they would on the real shade: the mount (inside, or outside over the
// trim), the control (handle, chain, cord loop, motor end cap), the rail and cassette colors, a second shade for a double-stack, two cloths for Day & Night.
// It does not move: it is a picture of the finished window, not a toy.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getSwatch } from '../data/swatchData.js';
import TILES from '../data/fabricTilesLg.json';
import { fabricArtStyle, paramsOfSwatch } from '../lib/fabricArt.js';
import { formatInches } from '../lib/inches.js';
import { parseMech } from '../lib/drive.js';
import { chainColorOf, barColorOf, headColorOf, CORD_LOOP_COLORS } from '../lib/choices.js';
import { SimpleRemote } from './remotes.jsx';
import { SHARE_NOTE, WORKS_NOTE } from '../lib/remote.js';
import { useHubPrice } from '../lib/hubPrice.js';
import { zigbeeNote } from '../lib/hub.js';
import { driveNote } from './PreviewPane.jsx';
import { HEAD_WORD } from './shadeKinds.js';

const REF = 130;                  // the width (px) of the small shade the tile sizes were made for: the picture scales every tile by shade width / REF
const noop = () => {};
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const cordColorOf = (id) => CORD_LOOP_COLORS.find((c) => c.id === id) || CORD_LOOP_COLORS[0];

// The cloth of one color: its own tile (exact), else the generated recipe (Roman, and colors with no tile yet) in the color the pickers show.
function cloth(kind, pick, k) {
  const sw = pick ? getSwatch(pick.swatchId, pick.fabricId) : null;
  const t = sw && TILES[sw.id];
  if (t) {
    const st = { backgroundColor: t.c, '--fab': `url(${t.f})`, '--fw': `${t.w * k}px`, '--fh': `${t.h * k}px` };
    if (t.a) { st['--front'] = `url(${t.a})`; st['--zs'] = `${t.s * k}px`; }
    if (t.sf) { st['--face'] = `url(${t.sf})`; st['--vn'] = t.v; st['--vk'] = t.k; }
    return { style: st, hex: t.c };
  }
  const hex = sw?.previewColor || '#d9cdb8';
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

export default function ShadeImage({ kind, picks, double, width, height, mount, mech, cover, style = null, extras = {}, remoteType = 'ch1', shareNote = false, curtain = null, fallback = null }) {
  const hubPrice = useHubPrice();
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
  const g = box.w > 10 && box.h > 10 ? layoutFor(box.w, box.h, wi, hi, kind, mount === 'outside') : null;
  const k = g ? Math.max(0.4, g.shade.w / REF) : 1;
  const px = (v) => `${Math.round(v * 10) / 10}px`;

  const first = cloth(kind, picks[0], k), second = picks[1] ? cloth(kind, picks[1], k) : first;
  const dayNight = kind === 'cellular' && style === 'day-night', tdbu = kind === 'cellular' && style === 'top-down-bottom-up';
  const many = !soft && !curtain && double && picks.length > 1;
  const barHex = soft ? headColorOf(extras.headColor).hex : barColorOf(extras.barColor).hex;
  const chain = extras.cordType === 'cord-loop' ? cordColorOf(extras.cordColor) : chainColorOf(extras.chainColor);
  const chained = drv.movement === 'chain', hasHandle = drv.movement === 'zero-gravity' || drv.movement === 'two-in-one';
  const withRemote = drv.movement === 'motorized' || drv.movement === 'two-in-one';
  const motorEnd = drv.movement === 'motorized' || drv.movement === 'two-in-one';
  const endSide = drv.side === 'left' ? 'left' : 'right';

  // ---- the shade, part by part (all in px, relative to the shade's own box) ----
  const S = g?.shade;
  const headH = g ? clampN(g.s * (kind === 'roman' ? 2.2 : kind === 'cellular' ? 1.3 : 3.1), 10, 46) : 0;
  const barH = g ? clampN(g.s * (soft ? 1.2 : 1.1), 6, 22) : 0;
  const lower = tdbu ? 0.86 : 0.88;
  const top0 = tdbu ? S?.h * 0.2 : 0;
  const clothBottom = S ? S.h * lower : 0;
  const wrapped = (kind === 'roller' || kind === 'zebra') && cover !== 'none';

  const shadeBody = !g ? null : (() => {
    if (g.curtain) return null;
    const headStyle = soft ? { background: headHex(barHex) } : wrapped ? first.style : { background: 'linear-gradient(#f6f3ec,#dcd6c9)' };
    const frontBottom = many ? S.h * 0.62 : clothBottom;
    return (
      <div className={`si-shade si-s-${kind}`} style={{ left: px(S.x), top: px(S.y), width: px(S.w), height: px(S.h) }}>
        {many && <div className={`si-cloth si-k-${kind}`} style={{ ...second.style, top: 0, height: px(S.h * 0.9) }}><i className="si-bar" style={{ background: barHex, height: px(barH) }} /></div>}
        {dayNight ? (
          <>
            <div className={`si-cloth si-k-${kind}`} style={{ ...first.style, top: 0, height: px(S.h * 0.5) }} />
            <div className={`si-cloth si-k-${kind}`} style={{ ...second.style, top: px(S.h * 0.5), height: px(clothBottom - S.h * 0.5) }}><i className="si-bar" style={{ background: barHex, height: px(barH) }} /></div>
            <i className="si-rail" style={{ top: px(S.h * 0.5 - barH / 2), height: px(barH), background: barHex }} />
          </>
        ) : (
          <div className={`si-cloth si-k-${kind}`} style={{ ...first.style, top: px(top0), height: px(frontBottom - top0) }}>
            {!soft && <i className="si-bar" style={{ background: many && extras.bottomWrap !== 'none' ? undefined : barHex, height: px(barH) }} />}
            {soft && kind !== 'roman' && <i className="si-rail" style={{ bottom: 0, top: 'auto', height: px(barH), background: barHex }} />}
            {kind === 'roman' && <i className="si-hem" />}
          </div>
        )}
        {tdbu && <i className="si-rail" style={{ top: px(top0 - barH / 2), height: px(barH), background: barHex }} />}
        <div className={`si-head si-h-${kind}`} style={{ ...headStyle, height: px(headH) }}>{motorEnd && <i className={`si-motor ${endSide}`} />}</div>
        {hasHandle && <i className="si-handle" style={{ top: px((many ? S.h * 0.62 : clothBottom) - barH * 0.5 - 6), width: px(clampN(S.w * 0.1, 26, 54)) }} />}
        {chained && drv.side && (
          <i className={`si-chain ${extras.cordType === 'cord-loop' ? 'cord' : ''} ${endSide}`} style={{ top: px(headH - 2), height: px(Math.min(S.h * 0.62, S.h * lower - headH)), '--chain': chain.hex }} />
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
      {curtain ? '' : <>{driveNote(drv, extras, many, false, HEAD_WORD[kind])}.{chained ? (extras.cordType === 'cord-loop' ? ' Pull the cord to raise or lower.' : ' Pull the chain to raise or lower.') : ''}</>}
    </p>
  );
  const tile = withRemote && (
    <div className="pv-incl pv-incl-under">
      <SimpleRemote type={remoteType} lit={null} onPress={noop} shades={many ? ['Front shade', 'Back shade'] : null} />
      <span className="pv-incl-title">Included: remote</span>
      {drv.movement === 'motorized' && drv.control === 'app-remote' && <div className="pv-works-row"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.2" /><circle cx="12" cy="18.6" r="0.9" /></svg><span>{WORKS_NOTE['app-remote']}</span></div>}
      {drv.movement === 'motorized' && drv.control === 'zigbee' && <div className="pv-works-row"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" /><circle cx="12" cy="12" r="2" /></svg><span>{zigbeeNote(hubPrice)}</span></div>}
      {drv.movement === 'motorized' && drv.control === 'matter' && <div className="pv-works-row"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="3.5" width="11" height="17" rx="5" /><circle cx="12" cy="9" r="1.2" /></svg><span>{WORKS_NOTE.matter}</span></div>}
      {shareNote && <div className="pv-share">{SHARE_NOTE}</div>}
    </div>
  );

  return (
    <div className="pv">
      <div className={`pv-stage ready si-stage${shown ? ' in' : ''}`} ref={ref} role="img" aria-label={`Your ${kind === 'curtains' ? 'curtains' : kind === 'dream' ? 'Dream Curtains' : `${kind} shade`}${w && h ? `, ${formatInches(w)} by ${formatInches(h)} inches` : ''}`}>
        <div className="si-wall" />
        <div className="si-fallback" aria-hidden={!!g}>{!g && fallback}</div>
        {g && (
          <>
            <i className="si-sill" style={{ left: px(o.x - g.c * g.s - 1.4 * g.s), top: px(o.y + o.h + g.c * g.s - 0.2 * g.s), width: px(o.w + 2 * g.c * g.s + 2.8 * g.s), height: px(g.sill * g.s) }} />
            <i className="si-casing" style={{ left: px(o.x - g.c * g.s), top: px(o.y - g.c * g.s), width: px(o.w + 2 * g.c * g.s), height: px(o.h + 2 * g.c * g.s), borderWidth: px(g.c * g.s) }} />
            <i className="si-glass" style={{ left: px(o.x), top: px(o.y), width: px(o.w), height: px(o.h) }} />
            {shadeBody}{curtainBody}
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
