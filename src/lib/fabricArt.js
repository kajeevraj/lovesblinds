// Generated cloth for the pictures that show a whole shade at small size (the homepage cards today, a configurator preview later). Every color is drawn from ITS OWN
// measurements, taken from its supplier photo (scripts/build-fabric-params.mjs -> src/data/fabricParams.json):
//   t  the kind of cloth: linen, slub, mesh, tweed, twill, stripe, smooth, print, motif      s  how strong the photo's fine texture is (luminance sd; the median swatch is ~10)
//   h  how much of the structure runs along the width (1 = horizontal threads and slubs, 0 = vertical)      c  how one-directional it is (1 = a single direction)
// plus its color (`hex`: the same color the pickers and the 3D preview use) and, for a Zebra, the photo's own sheer-band color.
//
//   roller / roman   by type: slub streaks (long, along h), linen (soft slubs and flecks), mesh (crossed fine threads), twill (diagonal ribs), stripe, tweed (mottled), smooth
//   zebra            solid bands in the same kinds of grain, between sheer bands of the photo's sheer color
//   cellular         smooth and matte (the pleats carry the look: the style's overlay)
//   shangri-la       translucent cloth, fine threads; the vane shading is the style's overlay
//
// The texture is two noise layers (dark, light) of LOW alpha, stretched along the thread and tiled large enough that no repeat shows; its strength follows `s`.
//   fabricArtStyle(styleId, hex, { t, s, h, c, sheerHex }) -> { backgroundColor, backgroundImage, backgroundSize }   (inline style for an element)
import PARAMS from '../data/fabricParams.json';

export const paramsOfSwatch = (id) => PARAMS[id] || null;

const svg = (w, h, body) => `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`).replace(/'/g, '%27')}")`;

// one noise layer: `fx`,`fy` the noise frequency across and down (streaks run along the LOW one), `rgb` its color, `gain`/`bias` turn the noise into opacity (0 = none)
function noise({ w = 240, h = 240, fx, fy, seed = 1, rgb = '0 0 0', gain = 1.2, bias = -0.6, oct = 2 }) {
  const [r, g, b] = rgb.split(' ');
  return svg(w, h, `<filter id='f' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${fx} ${fy}' numOctaves='${oct}' seed='${seed}' stitchTiles='stitch'/>`
    + `<feColorMatrix values='0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  ${gain} 0 0 0 ${bias}'/></filter><rect width='${w}' height='${h}' filter='url(#f)'/>`);
}

const clamp = (x) => Math.max(0, Math.min(255, Math.round(x)));
const parse = (hex) => (/^#[0-9a-f]{6}$/i.test(hex) ? [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)) : [217, 205, 184]);
const rgb = (c) => `rgb(${c.map(clamp).join(',')})`;
const mix = (c, t, to = 255) => c.map((v) => v + (to - v) * t);
const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
const lim = (x, a, b) => Math.max(a, Math.min(b, x));

export function fabricArtStyle(styleId, hexIn, p = {}) {
  const hex = /^#[0-9a-f]{6}$/i.test(p.x || '') ? p.x : hexIn;      // the color measured from the photo itself, else the one handed in
  const c = parse(hex), L = lum(c), dark = L < 90;
  const type = p.t || 'linen', k = lim((p.s ?? 10) / 10, 0.25, 2.2), coh = lim(p.c ?? 0.35, 0, 1), horiz = (p.h ?? 0.6) >= 0.5;
  // darker cloth shows its light threads more, pale cloth its dark ones
  const dk = dark ? 0.5 : 1, lt = dark ? 0.9 : 0.7;
  // streaks along the width (horizontal) or down it: swap the noise frequencies
  const streak = (seed, rgbC, amt, slow, fast) => noise({ fx: horiz ? slow : fast, fy: horiz ? fast : slow, seed, rgb: rgbC, gain: 0.8 * amt, bias: -0.45 * amt });
  const slubs = (amt) => [streak(3, '0 0 0', dk * amt, 0.02, 0.45), streak(7, '1 1 1', lt * amt * 0.9, 0.02, 0.38)];
  const fine = (amt) => noise({ fx: 0.7, fy: 0.7, seed: 11, rgb: '0 0 0', gain: 0.3 * amt, bias: -0.12 * amt, oct: 1, w: 120, h: 120 });
  const mottle = (amt) => [
    noise({ fx: 0.5, fy: 0.5, seed: 13, rgb: '0 0 0', gain: 1.0 * dk * amt, bias: -0.5 * dk * amt, oct: 3 }),
    noise({ fx: 0.6, fy: 0.6, seed: 17, rgb: '1 1 1', gain: 0.9 * lt * amt, bias: -0.46 * lt * amt, oct: 3 }),
  ];
  const A = '240px 240px', F = '120px 120px';

  // the grain of a woven cloth, by type, strength from the photo: -> { layers, sizes }
  const woven = (soft = 1) => {
    const kk = k * soft;
    if (type === 'smooth') return { layers: [fine(0.5 * kk)], sizes: [F] };
    if (type === 'slub') return { layers: [...slubs(1.2 * kk * (0.6 + coh)), fine(0.7 * kk)], sizes: [A, A, F] };
    if (type === 'mesh') return { layers: [`repeating-linear-gradient(0deg, rgba(0,0,0,${0.04 * kk}) 0 1px, rgba(255,255,255,${0.04 * kk}) 1px 3px)`, `repeating-linear-gradient(90deg, rgba(0,0,0,${0.04 * kk}) 0 1px, rgba(255,255,255,${0.04 * kk}) 1px 3px)`, fine(0.6 * kk)], sizes: ['auto', 'auto', F] };
    if (type === 'twill') return { layers: [`repeating-linear-gradient(45deg, rgba(0,0,0,${0.04 * kk}) 0 1px, rgba(255,255,255,${0.035 * kk}) 1px 4px)`, fine(0.6 * kk)], sizes: ['auto', F] };
    if (type === 'stripe') return { layers: [`repeating-linear-gradient(90deg, rgba(0,0,0,${0.035 * kk}) 0 2px, rgba(255,255,255,${0.03 * kk}) 2px 7px)`, ...slubs(0.5 * kk)], sizes: ['auto', A, A] };
    if (type === 'tweed' || type === 'print' || type === 'motif') return { layers: [...mottle(0.55 * kk), fine(0.8 * kk)], sizes: [A, A, F] };
    return { layers: [...slubs(0.9 * kk), fine(kk)], sizes: [A, A, F] };    // linen
  };

  if (styleId === 'zebra') {
    const sheer = /^#[0-9a-f]{6}$/i.test(p.y || '') ? p.y : p.sheerHex && /^#[0-9a-f]{6}$/i.test(p.sheerHex) ? p.sheerHex : rgb(mix(c, 0.86)), solid = rgb(c), g = woven(1);
    return {
      backgroundColor: solid,
      backgroundImage: [`repeating-linear-gradient(180deg, transparent 0 14px, ${sheer} 14px 28px)`, ...g.layers, `linear-gradient(${solid}, ${solid})`].join(', '),
      backgroundSize: ['auto', ...g.sizes, 'auto'].join(', '),
    };
  }
  if (styleId === 'cellular') {
    // the cells: a lit top face and a shaded underside, in the two colors the photo shows, with a fine crease between cells
    const lit = c, shade = /^#[0-9a-f]{6}$/i.test(p.y || '') ? parse(p.y) : mix(c, 0.18, 0);
    return {
      backgroundColor: rgb(lit),
      backgroundImage: [`repeating-linear-gradient(180deg, ${rgb(mix(lit, 0.05))} 0, ${rgb(lit)} 18%, ${rgb(mix(lit, 0.04, 0))} 40%, ${rgb(mix(shade, 0.02))} 52%, ${rgb(shade)} 82%, ${rgb(mix(shade, 0.22, 0))} 98%, ${rgb(mix(shade, 0.45, 0))} 100%)`].join(', '),
      backgroundSize: '20px 20px',
    };
  }
  if (styleId === 'shangri-la') {
    // two cloths: the front SHEER veil (color x) lying over the VANE fabric (color y) that shows through it, the vanes open and tilted
    const sheerC = c, vane = /^#[0-9a-f]{6}$/i.test(p.y || '') ? parse(p.y) : mix(c, 0.1, 0);
    const veil = `rgba(${sheerC.map(clamp).join(',')},0.5)`;
    return {
      backgroundColor: rgb(vane),
      backgroundImage: [
        ...(type === 'slub' || type === 'linen' ? [noise({ fx: 0.02, fy: 0.5, seed: 2, rgb: '0 0 0', gain: 0.3 * k, bias: -0.15 * k }), noise({ fx: 0.02, fy: 0.45, seed: 6, rgb: '1 1 1', gain: 0.35 * k, bias: -0.17 * k })] : [fine(0.5)]),
        `linear-gradient(${veil}, ${veil})`,
        `repeating-linear-gradient(180deg, ${rgb(mix(vane, 0.22))} 0, ${rgb(mix(vane, 0.1))} 20%, ${rgb(vane)} 50%, ${rgb(mix(vane, 0.2, 0))} 88%, ${rgb(mix(vane, 0.4, 0))} 100%)`,
      ].join(', '),
      backgroundSize: `${type === 'slub' || type === 'linen' ? `${A}, ${A}` : F}, auto, 30px 30px`,
    };
  }
  const g = woven(styleId === 'roman' ? 0.8 : 1);
  return { backgroundColor: rgb(c), backgroundImage: g.layers.join(', '), backgroundSize: g.sizes.join(', ') };
}
