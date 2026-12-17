// The page follows the shade: as a shade comes down, the page dims by how much light that fabric keeps out. A blackout shade all the way down
// turns the page to a dark room, its text and choices lit like lamplight; a solar or screen fabric only dims it a little (KAJ, Dec 17 2026).
// Text is always the color with the most contrast against the page at that moment (never below about 4.3:1, and that only for an instant
// as the room passes through the middle), and the muted and accent text are only as soft as their contrast allows.

// How much light a fabric keeps out, 0 to 1, when it covers the window.
export function blockOf(kind, swatch, { lining = null, open = false } = {}) {
  const fam = swatch?.family || null;
  // (light fabrics stop a little short of the middle, where the text has to swap from dark to light, so a lowered light shade never rests there)
  if (kind === 'roller') return fam === 'blackout' ? 0.97 : fam === 'screen-view' ? 0.36 : 0.58;     // solar
  if (kind === 'cellular') return fam === 'blackout' ? 0.95 : 0.44;
  if (kind === 'roman') return lining === 'blackout' ? 0.92 : lining === 'light-filtering' ? 0.44 : 0.32;
  if (kind === 'zebra') return open ? 0.3 : 0.44;                    // bands lined up (see-through) or closed
  if (kind === 'shangri-la') return open ? 0.34 : 0.44;               // the vanes open at the bottom and let a little light back in
  if (kind === 'curtains') return fam === 'blackout' ? 0.9 : 0.4;
  return 0.4;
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
  return Math.max(0, Math.min(1, 1 - light));
}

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

// the softest mix of `color` toward `bg` that still reads at `min`:1 on both page and card
const softest = (color, bg, card, max, min) => {
  for (let t = max; t > 0; t -= 0.02) { const c = mix(color, bg, t); if (contrast(c, bg) >= min && contrast(c, card) >= min) return c; }
  return color;
};

// The page colors for darkness d (0 to 1), as the site's own CSS variables.
export function themeFor(d) {
  d = Math.max(0, Math.min(1, d));
  const warm = Math.sin(Math.PI * d) * 0.022;                            // dusk keeps a little warmth, so the middle reads as lamplit, not grey
  const lab = mix(BG0, BG1, d).map((v, i) => (i === 1 ? v + warm * 0.35 : i === 2 ? v + warm : v));
  const bg = fromLab(lab);
  const night = contrast(INK_NIGHT, bg) > contrast(INK_DAY, bg);
  // cards sit a touch away from the text color, so text on a card always reads a little better than on the page
  const card = fromLab(shift(lab, night ? (lab[0] < 0.42 ? 0.035 : -0.03) : 0.03));
  const ink = night ? INK_NIGHT : INK_DAY;
  const mutedDay = hex2('#5E554B');                                      // the site's own muted text, kept while it still reads
  const muted = !night && contrast(mutedDay, bg) >= 4.6 && contrast(mutedDay, card) >= 4.6 ? mutedDay : softest(ink, bg, card, 0.38, 4.6);
  const accent0 = night ? BRASS_NIGHT : BRASS_DAY;
  const accent = contrast(accent0, bg) >= 4.5 && contrast(accent0, card) >= 4.5 ? accent0 : softest(ink, bg, card, 0.25, 4.5);
  const line = mix(bg, ink, 0.09 + 0.11 * d);
  return {
    night,
    vars: {
      '--s2-cream': toHex(bg), '--cream': toHex(bg), '--warm-white': toHex(bg), '--charcoal': toHex(ink), '--s2-card': toHex(card), '--s2-ink': toHex(ink), '--ink': toHex(ink),
      '--s2-muted': toHex(muted), '--s2-brass-text': toHex(accent), '--s2-line': toHex(line), '--swatch-edge': toHex(mix(bg, ink, 0.25)),
      '--lb-dim': d.toFixed(3),
    },
  };
}

// Moves the page's colors toward `target` darkness over a fraction of a second (so a jump, like choosing another fabric, fades instead of
// snapping), and puts the plain colors back when the product page closes.
let cur = 0, goal = 0, raf = 0, last = 0;
const KEYS = Object.keys(themeFor(0).vars);
function paint() {
  const root = document.documentElement;
  if (cur < 0.004) { KEYS.forEach((k) => root.style.removeProperty(k)); root.classList.remove('lb-dim', 'lb-night'); return; }
  const t = themeFor(cur);
  for (const [k, v] of Object.entries(t.vars)) root.style.setProperty(k, v);
  root.classList.add('lb-dim'); root.classList.toggle('lb-night', t.night);
}
export function setShadeDarkness(target) {
  if (typeof window === 'undefined') return;
  goal = Math.max(0, Math.min(1, target || 0));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { cur = goal; paint(); return; }
  if (raf) return;
  last = performance.now();
  const step = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    cur += (goal - cur) * (1 - Math.exp(-dt / 0.16));
    if (Math.abs(goal - cur) < 0.002) cur = goal;
    paint();
    raf = cur === goal ? 0 : requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}
