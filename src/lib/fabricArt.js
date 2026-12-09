// Generated cloth for the pictures that show a whole shade at small size (the homepage cards today, a configurator preview later). One function per look,
// and, for the woven styles, from the KIND of cloth each color is (`type`: linen, slub, mesh, tweed, twill, stripe, smooth, print, motif: measured per swatch and stored in
// src/data/textureTypes.json, read with typeOfSwatch in src/room/textureBrowser.js), all drawn from the fabric's own color (`hex`), tuned to what the supplier swatches really look like (checked against the photos in public/images/swatches):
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
//   fabricArtStyle(styleId, hex, type) -> { backgroundColor, backgroundImage, backgroundSize }   (inline style for an element)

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

export function fabricArtStyle(styleId, hex, type = 'linen') {
  const c = parse(hex), L = lum(c), dark = L < 90;
  // darker cloth shows its light threads more, pale cloth its dark ones
  const dk = dark ? 0.5 : 1, lt = dark ? 0.9 : 0.7;
  if (styleId === 'zebra') {
    const sheer = rgb(mix(c, 0.86)), solid = rgb(c), zk = type === 'smooth' ? 0.3 : type === 'slub' ? 1.3 : 1;
    return {
      backgroundColor: solid,
      backgroundImage: [
        // fine horizontal grain over the solid bands, a faint even mesh over the sheer
        `repeating-linear-gradient(180deg, transparent 0 14px, ${sheer} 14px 28px)`,
        noise({ fx: 0.02, fy: 0.5, seed: 5, rgb: '0 0 0', gain: 0.8 * dk * zk, bias: -0.45 * dk * zk }),
        noise({ fx: 0.02, fy: 0.42, seed: 9, rgb: '1 1 1', gain: 0.7 * lt * zk, bias: -0.4 * lt * zk }),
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
    // translucent cloth on vanes: the true color (a little lifted), with very fine vertical threads; the vane shading is drawn on top by the style's overlay
    return {
      backgroundColor: rgb(mix(c, 0.18)),
      backgroundImage: [
        noise({ fx: 0.55, fy: 0.006, seed: 2, rgb: '0 0 0', gain: 0.45, bias: -0.2 }),
        noise({ fx: 0.5, fy: 0.006, seed: 6, rgb: '1 1 1', gain: 0.45, bias: -0.2 }),
      ].join(', '),
      backgroundSize: '240px 240px, 240px 240px',
    };
  }
  // roller and roman: by the kind of cloth
  const soft = styleId === 'roman' ? 0.75 : 1;
  const slubs = (k) => [
    noise({ fx: 0.02, fy: 0.45, seed: 3, rgb: '0 0 0', gain: 0.8 * dk * soft * k, bias: -0.45 * dk * soft * k }),
    noise({ fx: 0.02, fy: 0.38, seed: 7, rgb: '1 1 1', gain: 0.7 * lt * soft * k, bias: -0.4 * lt * soft * k }),
  ];
  const fine = (k) => noise({ fx: 0.7, fy: 0.7, seed: 11, rgb: '0 0 0', gain: 0.3 * soft * k, bias: -0.12 * soft * k, oct: 1, w: 120, h: 120 });
  const mottle = (k) => [
    noise({ fx: 0.22, fy: 0.22, seed: 13, rgb: '0 0 0', gain: 1.0 * dk * k, bias: -0.5 * dk * k, oct: 3 }),
    noise({ fx: 0.3, fy: 0.3, seed: 17, rgb: '1 1 1', gain: 0.9 * lt * k, bias: -0.46 * lt * k, oct: 3 }),
  ];
  let layers = [], sizes = [];
  if (type === 'smooth') { layers = [fine(0.6)]; sizes = ['120px 120px']; }
  else if (type === 'slub') { layers = [...slubs(1.35), fine(0.8)]; sizes = ['240px 240px', '240px 240px', '120px 120px']; }
  else if (type === 'mesh') {      // an open, even basket weave: fine threads crossing both ways
    layers = [`repeating-linear-gradient(0deg, rgba(0,0,0,.04) 0 1px, rgba(255,255,255,.04) 1px 3px)`, `repeating-linear-gradient(90deg, rgba(0,0,0,.04) 0 1px, rgba(255,255,255,.04) 1px 3px)`, fine(0.6)];
    sizes = ['auto', 'auto', '120px 120px'];
  } else if (type === 'twill') {   // fine diagonal ribs
    layers = [`repeating-linear-gradient(45deg, rgba(0,0,0,.04) 0 1px, rgba(255,255,255,.035) 1px 4px)`, fine(0.6)]; sizes = ['auto', '120px 120px'];
  } else if (type === 'stripe') {  // fine vertical stripes
    layers = [`repeating-linear-gradient(90deg, rgba(0,0,0,.035) 0 2px, rgba(255,255,255,.03) 2px 7px)`, ...slubs(0.5)]; sizes = ['auto', '240px 240px', '240px 240px'];
  } else if (type === 'tweed' || type === 'print' || type === 'motif') {   // mixed-color threads: soft mottling in every direction
    layers = [...mottle(0.5), fine(0.8)]; sizes = ['240px 240px', '240px 240px', '120px 120px'];
  } else { layers = [...slubs(1), fine(1)]; sizes = ['240px 240px', '240px 240px', '120px 120px']; }   // linen
  return { backgroundColor: rgb(c), backgroundImage: layers.join(', '), backgroundSize: sizes.join(', ') };
}
