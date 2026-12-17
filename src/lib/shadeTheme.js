import { getFabric } from '../data/swatchData.js';

// The page follows the shade: as a shade comes down, the page dims by how much light that fabric keeps out. A blackout shade all the way down
// turns the page to a dark room, its text and choices lit like lamplight; a solar or screen fabric only dims it a little (KAJ, Dec 17 2026).
// Text is always the color with the most contrast against the page at that moment (never below about 4.3:1, and that only for an instant
// as the room passes through the middle), and the muted and accent text are only as soft as their contrast allows.

// How much light a fabric keeps out, 0 to 1, when it covers the window (KAJ, Dec 17: it depends on the fabric, translucent does less).
// Read from the fabric's own specs where the catalog has them: its opacity class, or for screen and solar fabrics their openness %;
// otherwise from its fabric type. Only real blackout (0.9 and up) also darkens the page; every level dims the room in the picture.
const OPACITY = {
  blackout: 0.97, dimout: 0.82, 'room darkening': 0.82, 'semi-blackout': 0.72,
  'light filtering': 0.5, 'light-filtering': 0.5, translucent: 0.3,
  'semi-transparent': 0.12, 'semi-sheer': 0.1, 'visual contact outside': 0.08, transparent: 0.05, sheer: 0.05,   // KAJ: see-through fabrics barely dim
};
// screen fabrics by openness: 0% (a closed screen) dims the most, 8% and up are nearly see-through
const OPEN = [[0, 0.6], [0.5, 0.52], [1, 0.45], [3, 0.3], [5, 0.2], [8, 0.12], [14, 0.06]];
const byOpenness = (o) => {
  for (let i = 1; i < OPEN.length; i++) if (o <= OPEN[i][0]) { const [a, va] = OPEN[i - 1], [b, vb] = OPEN[i]; return va + ((o - a) / (b - a)) * (vb - va); }
  return OPEN[OPEN.length - 1][1];
};
export function fabricBlock(swatch) {
  const sp = (swatch?.fabricId && getFabric(swatch.fabricId)?.specs) || {};
  const op = String(sp.opacity || '').trim().toLowerCase();
  const o = parseFloat(String(sp.openness || '').replace('%', ''));
  if (Number.isFinite(o) && (swatch?.family === 'screen-view' || swatch?.family === 'solar' || !op)) return byOpenness(o);
  return OPACITY[op] ?? null;
}
export function blockOf(kind, swatch, { lining = null, open = false } = {}) {
  const fam = swatch?.family || null;
  const own = swatch ? fabricBlock(swatch) : null;
  if (kind === 'roller') {
    if (fam === 'blackout') return 0.97;
    const b = own ?? (fam === 'screen-view' ? 0.5 : 0.45);              // screen view and solar fabrics with no specs: typical 3-5% openness
    return fam === 'solar' || fam === 'screen-view' ? Math.min(b, 0.85) : b;   // a "blackout" solar listing is still a solar weave
  }
  if (kind === 'cellular') return fam === 'blackout' ? 0.95 : 0.5;
  if (kind === 'roman') return lining === 'blackout' ? 0.92 : lining === 'light-filtering' ? 0.55 : Math.min(own ?? 0.32, 0.5);   // unlined: the face fabric alone
  if (kind === 'zebra') {
    // the solid bands set the level when the bands are closed; lined up, the sheer bands let about half the light back in
    const solid = own ?? 0.55;
    return open ? solid * 0.5 : solid >= 0.95 ? 0.92 : solid;
  }
  if (kind === 'shangri-la') { const b = own ?? 0.45; return open ? b * 0.7 : b; }   // the vanes open at the bottom and let some light back in
  if (kind === 'curtains') return fam === 'blackout' ? 0.9 : own ?? 0.4;
  return own ?? 0.4;
}

// How dark the room is, 0 to 1: one minus the light that gets through, averaged over the window's height.
// `segs`: [{ from, to, block }] (shares of the drop each fabric covers; two fabrics over the same part multiply).
export function darknessOf(segs) {
  if (!segs?.length) return 0;
  const cuts = [...new Set([0, 1, ...segs.flatMap((s) => [s.from, s.to])])].filter((v) => v >= 0 && v <= 1).sort((a, b) => a - b);
  let light = 0;
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2;
    const t = segs.reduce((acc, s) => (m >= s.from && m <= s.to ? acc * (1 - s.block) : acc), 1);
    light += (b - a) * t;
  }
  const raw = Math.max(0, Math.min(1, 1 - light));
  // KAJ (Dec 17): the first quarter of the way down keeps the page fully light; past that it darkens smoothly (no kink at the quarter mark),
  // reaching the fabric's full darkness when the window is covered. Applied to how much of the window is covered, for any mix of fabrics.
  const cov = cuts.slice(1).reduce((acc, b, i) => { const a = cuts[i], m = (a + b) / 2; return acc + (segs.some((sg) => m >= sg.from && m <= sg.to && sg.block > 0) ? b - a : 0); }, 0);
  return cov <= 0 ? 0 : raw * (coverCurve(cov) / cov);
}

// how much of the full darkening a window covered by `c` (0 to 1) gets: none up to a quarter, then easing in (slope 0 at the quarter) to all of it
export const coverCurve = (c) => (c <= 0.25 ? 0 : Math.min(1, ((c - 0.25) / 0.75) ** 1.5));

const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const Y = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const contrast = (a, b) => { const x = Y(a) + 0.05, y = Y(b) + 0.05; return x > y ? x / y : y / x; };

// OKLab, so the page gets darker by the same amount for each inch the shade comes down (a straight line in how dark it looks, not in RGB)
const toLab = (c) => {
  const [r, g, b] = c.map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const fromLab = ([L, A, B]) => {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const gam = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055);
  return [gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), gam(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
};
const BG0 = toLab(hex2('#F7F2EA')), BG1 = toLab(hex2('#0F0C09'));     // daylight cream, and the dark room
const shift = (lab, dL) => [Math.max(0, Math.min(1, lab[0] + dL)), lab[1], lab[2]];
const INK_DAY = hex2('#0C0906'), INK_NIGHT = hex2('#FFF8EC');          // dark ink, and warm lamplight
const BRASS_DAY = hex2('#6B4F24'), BRASS_NIGHT = hex2('#E6BE78');

// The page colors for darkness d (0 to 1), as the site's own CSS variables.
// the color on the way from `color` toward `toward` that first reads at `min`:1 on both page and card (moves in small steps, so it never jumps)
const readable = (color, toward, bg, card, min) => {
  for (let t = 0; t <= 1.0001; t += 0.02) { const c = mix(color, toward, t); if (contrast(c, bg) >= min && contrast(c, card) >= min) return c; }
  return toward;
};
const INK_SITE = hex2('#1E1A16');                                        // the site's own ink, where the dimming starts from
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// The page colors for darkness d (0 to 1) and how far the text has turned from dark ink to lamplight (n, 0 to 1), as the site's own CSS
// variables. Everything moves continuously with d and n, so nothing on the page ever snaps from one color to another.
export function themeFor(d, n = null) {
  d = clamp01(d);
  const warm = Math.sin(Math.PI * d) * 0.022;                            // dusk keeps a little warmth, so the middle reads as lamplit, not grey
  const lab = mix(BG0, BG1, d).map((v, i) => (i === 1 ? v + warm * 0.35 : i === 2 ? v + warm : v));
  const bg = fromLab(lab);
  if (n == null) n = contrast(INK_NIGHT, bg) > contrast(INK_DAY, bg) ? 1 : 0;
  n = clamp01(n);
  // cards sit a touch away from the text color, so text on a card always reads a little better than on the page
  const nightShift = -0.03 + 0.065 * clamp01((0.5 - lab[0]) / 0.2);
  const card = fromLab(shift(lab, 0.03 * (1 - n) + nightShift * n));
  const dayInk = mix(INK_SITE, INK_DAY, clamp01(d / 0.15));
  const ink = mix(dayInk, INK_NIGHT, n);
  const muted = readable(mix(ink, bg, 0.38), ink, bg, card, 4.6);
  const accent = readable(mix(BRASS_DAY, BRASS_NIGHT, n), ink, bg, card, 4.5);
  const line = mix(bg, ink, 0.09 + 0.11 * d);
  return {
    night: n >= 0.5,
    vars: {
      '--s2-cream': toHex(bg), '--cream': toHex(bg), '--warm-white': toHex(bg), '--charcoal': toHex(ink), '--s2-card': toHex(card), '--s2-ink': toHex(ink), '--ink': toHex(ink),
      '--s2-muted': toHex(muted), '--s2-brass-text': toHex(accent), '--s2-line': toHex(line), '--swatch-edge': toHex(mix(bg, ink, 0.25)),
      '--lb-dim': d.toFixed(3),
    },
  };
}

// Where the text has to swap from dark ink to lamplight (the darkness at which both read equally well), found once.
const SWAP = (() => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (themeFor(m).night) hi = m; else lo = m; } return (lo + hi) / 2; })();

// The page follows `target` darkness smoothly: darkness eases toward it (a fabric change or a page load fades over about a second, a drag is
// followed closely), and when it crosses the swap point the text cross-fades from ink to lamplight over about a fifth of a second, with a little
// slack either side so dragging the shade back and forth around that point doesn't flicker. The plain colors come back when the page closes.
let cur = 0, goal = 0, ink = 0, room = 0, roomGoal = 0, raf = 0, last = 0;
const KEYS = Object.keys(themeFor(0).vars);
function paint() {
  const root = document.documentElement;
  // the room in the builder picture follows every fabric (--lb-room); the page itself only darkens for blackout (KAJ, Dec 17)
  if (room < 0.004) root.style.removeProperty('--lb-room'); else root.style.setProperty('--lb-room', room.toFixed(3));
  if (cur < 0.004 && ink < 0.004) { KEYS.forEach((k) => root.style.removeProperty(k)); root.classList.remove('lb-dim', 'lb-night'); return; }
  const t = themeFor(cur, ink);
  for (const [k, v] of Object.entries(t.vars)) root.style.setProperty(k, v);
  root.classList.add('lb-dim'); root.classList.toggle('lb-night', t.night);
}
const inkGoalOf = (d, n) => (d > SWAP + 0.03 ? 1 : d < SWAP - 0.03 ? 0 : n >= 0.5 ? 1 : 0);
// one frame of the fade: darkness `d` and text `n` move toward `g` over `dt` seconds (exported for the frame-by-frame check)
export function advance(d, n, g, dt) {
  // ease, but never faster than the whole range in 0.9 s, so a sudden change (a new fabric, a page load) is a fade, not a jump
  const want = (g - d) * (1 - Math.exp(-dt / 0.14));
  d += Math.sign(want) * Math.min(Math.abs(want), dt / 0.9);
  if (Math.abs(g - d) < 0.002) d = g;
  const ig = inkGoalOf(d, n);
  n += Math.sign(ig - n) * Math.min(Math.abs(ig - n), dt / 0.22);
  return [d, n, d === g && n === ig];
}
// `target`: how dark the page goes (blackout only); `roomTarget`: how dark the room in the picture goes (every fabric)
export function setShadeDarkness(target, roomTarget = target) {
  if (typeof window === 'undefined') return;
  goal = clamp01(target || 0); roomGoal = clamp01(roomTarget || 0);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { cur = goal; room = roomGoal; ink = inkGoalOf(cur, ink); paint(); return; }
  if (raf) return;
  last = performance.now();
  const step = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    let done, roomDone; [cur, ink, done] = advance(cur, ink, goal, dt); [room, , roomDone] = advance(room, 0, roomGoal, dt);
    done = done && roomDone;
    paint();
    raf = done ? 0 : requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}
