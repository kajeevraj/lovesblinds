// Generated cloth for the pictures that show a whole shade at small size (the homepage cards today, a configurator preview later). One function per look,
// all drawn from the fabric's own color (`hex`), tuned to what the supplier swatches really look like (checked against the photos in public/images/swatches):
//
//   roller       a fine, slightly uneven weave: soft horizontal slub streaks, a few lighter and darker threads (linen look), never a visible repeat grid
//   zebra        wide solid bands with a fine horizontal grain, between lighter sheer bands with an even faint mesh
//   roman        linen: the roller weave a little softer; the folds are drawn on top by the style's own overlay
//   cellular     smooth and matte: almost no texture, the pleats carry the look (drawn by the style's overlay)
//   shangri-la   a translucent, pale cloth with fine vertical streaks; the vanes are drawn on top
//
// Texture lives in two noise layers (dark and light) with a LOW alpha, so the cloth reads as cloth at arm's length instead of as a pattern. The noise is stretched
// (high frequency one way, very low the other) so its streaks run along the thread, and it is tiled at a size large enough that no repeat shows.
//
//   fabricArtStyle(styleId, hex) -> { backgroundColor, backgroundImage, backgroundSize }   (inline style for an element)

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

export function fabricArtStyle(styleId, hex) {
  const c = parse(hex), L = lum(c), dark = L < 90;
  // darker cloth shows its light threads more, pale cloth its dark ones
  const dk = dark ? 0.5 : 1, lt = dark ? 0.9 : 0.7;
  if (styleId === 'zebra') {
    const sheer = rgb(mix(c, 0.86)), solid = rgb(c);
    return {
      backgroundColor: solid,
      backgroundImage: [
        // fine horizontal grain over the solid bands, a faint even mesh over the sheer
        `repeating-linear-gradient(180deg, transparent 0 14px, ${sheer} 14px 28px)`,
        noise({ fx: 0.02, fy: 0.5, seed: 5, rgb: '0 0 0', gain: 0.8 * dk, bias: -0.45 * dk }),
        noise({ fx: 0.02, fy: 0.42, seed: 9, rgb: '1 1 1', gain: 0.7 * lt, bias: -0.4 * lt }),
        `linear-gradient(${solid}, ${solid})`,
      ].join(', '),
      backgroundSize: 'auto, 240px 240px, 240px 240px, auto',
    };
  }
  if (styleId === 'cellular') {
    // smooth and matte: a whisper of grain only
    return { backgroundColor: rgb(c), backgroundImage: noise({ fx: 1.1, fy: 1.1, seed: 4, rgb: '0 0 0', gain: 0.25, bias: -0.1, oct: 1 }), backgroundSize: '200px 200px' };
  }
  if (styleId === 'shangri-la') {
    const pale = mix(c, 0.35);
    return {
      backgroundColor: rgb(pale),
      backgroundImage: [
        noise({ fx: 0.5, fy: 0.004, seed: 2, rgb: '0 0 0', gain: 0.6, bias: -0.3 }),
        noise({ fx: 0.45, fy: 0.004, seed: 6, rgb: '1 1 1', gain: 0.6, bias: -0.3 }),
      ].join(', '),
      backgroundSize: '240px 240px, 240px 240px',
    };
  }
  // roller and roman: horizontal slub streaks, plus the lighter/darker thread flecks of a linen weave
  const soft = styleId === 'roman' ? 0.75 : 1;
  return {
    backgroundColor: rgb(c),
    backgroundImage: [
      noise({ fx: 0.02, fy: 0.45, seed: 3, rgb: '0 0 0', gain: 0.8 * dk * soft, bias: -0.45 * dk * soft }),
      noise({ fx: 0.02, fy: 0.38, seed: 7, rgb: '1 1 1', gain: 0.7 * lt * soft, bias: -0.4 * lt * soft }),
      noise({ fx: 0.7, fy: 0.7, seed: 11, rgb: '0 0 0', gain: 0.3 * soft, bias: -0.12 * soft, oct: 1, w: 120, h: 120 }),
    ].join(', '),
    backgroundSize: '240px 240px, 240px 240px, 120px 120px',
  };
}
