// Cuts every color's fabric out of ITS OWN supplier photo, as a small repeating tile, so a shade drawn at small size (the homepage cards, later the configurator)
// shows the real cloth: its real color and its real texture, not an imitation.
//
//   node scripts/build-fabric-tiles.mjs [--sheet]
//     reads    public/images/swatches/<line>/<code>.jpg     (the local copies of the swatch photos)
//     writes   public/images/fabric/<line>/<code>.webp       (the tiles)
//              src/data/fabricTiles.json                      id -> { f: url, w, h }   (how big one tile is drawn on a card, in CSS px)
//     --sheet  also writes docs/fabric-tiles/sheet-*.png: every photo beside its tile repeated at card size, for checking by eye
//
// How each style is cut (all from the photo's own pixels; only the lighting is evened out and the edges made to meet):
//   roller, roman, curtains   the flattest square of the photo (analyzePhoto), lighting taken out, cut so it repeats both ways (photoCropTexture)
//   zebra                     the photo's own SOLID band and SHEER band, each cut from the photo, stacked as one band pair (in the photo's own proportion)
//   cellular                  two whole cells straight from the photo (the lit top face and the shaded underside each cell shows), repeated down the shade
//   shangri-la                the photo is turned so the vanes run level, then one whole vane (the front sheer with the vane fabric behind it) is cut out
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
const sharp = createRequire(import.meta.url)('sharp');
const { analyzePhoto } = await import('../src/lib/textureAnalysis.js');
const { photoCropTexture, cropResample, blur, makeTileable, TILE_BAND } = await import('../src/room/textureCore.js');
const { bandsOf } = await import('../src/lib/zebraPhoto.js');
const { zebraColors } = await import('../src/lib/textureType.js');

// LARGE=1 writes the same tiles at 8 px per CSS px (public/images/fabric-lg, src/data/fabricTilesLg.json) for the big product-page picture
const LARGE = process.env.LARGE === '1';
const args = process.argv.slice(2), SHEET = args.includes('--sheet'), ONLY = args.find((a) => a.startsWith('--only='))?.slice(7);
const report = JSON.parse(readFileSync('docs/texture-types/report.json', 'utf8'));
const TILE = 256;
const out = {}, rows = [];

// ---- small helpers on RGB float/byte arrays ----------------------------------------------------------------------------------------------------
const hexRgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
const meanRgb = (t) => { const m = [0, 0, 0], n = t.length / 3; for (let i = 0; i < t.length; i += 3) for (let c = 0; c < 3; c++) m[c] += t[i + c] / n; return m; };
const hexOfRgb = (m) => '#' + m.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const lumAt = (rgb, i) => 0.3 * rgb[i] + 0.59 * rgb[i + 1] + 0.11 * rgb[i + 2];
// resample an axis-aligned rectangle (x, y, w, h in photo px, fractional allowed) to W x H, box-averaging when shrinking
function rectResample(rgb, w, h, r, W, H) {
  const o = new Uint8ClampedArray(W * H * 3), kx = r.w / W, ky = r.h / H;
  const at = (x, y, c) => rgb[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 3 + c];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const x0 = Math.floor(r.x + x * kx), x1 = Math.max(x0 + 1, Math.floor(r.x + (x + 1) * kx)), y0 = Math.floor(r.y + y * ky), y1 = Math.max(y0 + 1, Math.floor(r.y + (y + 1) * ky));
    for (let c = 0; c < 3; c++) { let t = 0, n = 0; for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { t += at(xx, yy, c); n++; } o[(y * W + x) * 3 + c] = t / n; }
  }
  return o;
}
// make a W x H picture repeat left-to-right: each pixel is blended with the one half a width away, favouring itself in the middle and the shifted one at the edges
// (where the shifted picture is continuous across the wrap). Rows are untouched, so bands, cells and vanes keep their shape.
function seamlessX(img, W, H) {
  const o = new Uint8ClampedArray(img.length), half = W >> 1, ramp = (t) => Math.sin(Math.PI * t) ** 2;
  for (let y = 0; y < H; y++) {
    const mean = [0, 0, 0]; for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) mean[c] += img[(y * W + x) * 3 + c] / W;
    for (let x = 0; x < W; x++) {
      const wa = ramp((x + 0.5) / W), wb = 1 - wa, norm = Math.sqrt(wa * wa + wb * wb), x2 = (x + half) % W;
      for (let c = 0; c < 3; c++) { const a = img[(y * W + x) * 3 + c] - mean[c], b = img[(y * W + x2) * 3 + c] - mean[c]; o[(y * W + x) * 3 + c] = mean[c] + (wa * a + wb * b) / norm; }
    }
  }
  return o;
}
// take out a slow left-to-right lighting change (the photo is lit from one side), keeping every row's own structure
function evenColumns(img, W, H) {
  const col = new Float32Array(W), o = new Uint8ClampedArray(img.length);
  for (let x = 0; x < W; x++) { let t = 0; for (let y = 0; y < H; y++) t += lumAt(img, (y * W + x) * 3); col[x] = t / H; }
  const sm = new Float32Array(W), R = Math.max(2, Math.round(W / 6)); for (let x = 0; x < W; x++) { let t = 0, n = 0; for (let k = -R; k <= R; k++) { const j = x + k; if (j >= 0 && j < W) { t += col[j]; n++; } } sm[x] = t / n; }
  const m = sm.reduce((a, b) => a + b, 0) / W;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const f = m / Math.max(1, sm[x]); for (let c = 0; c < 3; c++) o[(y * W + x) * 3 + c] = img[(y * W + x) * 3 + c] * f; }
  return o;
}
// the strongest repeat of a 1D profile between lo and hi samples (autocorrelation), with a sub-sample estimate
function periodOf(p, lo, hi) {
  const n = p.length, m = p.reduce((a, b) => a + b, 0) / n, d = p.map((v) => v - m);
  let best = -Infinity, bk = 0; const ac = [];
  for (let k = lo; k <= Math.min(hi, n - 10); k++) { let t = 0; for (let i = 0; i + k < n; i++) t += d[i] * d[i + k]; ac[k] = t / (n - k); }
  // the first clear peak (a multiple of the true period can score almost as high)
  const peaks = []; for (let k = lo + 1; k < ac.length - 1; k++) if (ac[k] > ac[k - 1] && ac[k] >= ac[k + 1] && ac[k] > 0) peaks.push(k);
  if (!peaks.length) return null;
  const top = Math.max(...peaks.map((k) => ac[k]));
  bk = peaks.find((k) => ac[k] >= 0.6 * top); best = ac[bk];
  const a = ac[bk - 1], b = ac[bk], c = ac[bk + 1], sub = a - 2 * b + c ? (0.5 * (a - c)) / (a - 2 * b + c) : 0;
  return { period: bk + Math.max(-0.5, Math.min(0.5, sub)), strength: best };
}
// rotate the whole picture by `ang` radians about its centre (bilinear); the corners that come from outside take the nearest edge pixel
function rotate(rgb, w, h, ang) {
  const o = new Uint8ClampedArray(rgb.length), cx = w / 2, cy = h / 2, c = Math.cos(ang), s = Math.sin(ang);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x - cx, dy = y - cy, sx = cx + dx * c - dy * s, sy = cy + dx * s + dy * c;
    const x0 = Math.max(0, Math.min(w - 2, Math.floor(sx))), y0 = Math.max(0, Math.min(h - 2, Math.floor(sy))), tx = Math.max(0, Math.min(1, sx - x0)), ty = Math.max(0, Math.min(1, sy - y0));
    for (let k = 0; k < 3; k++) {
      const i = (y0 * w + x0) * 3 + k;
      o[(y * w + x) * 3 + k] = (rgb[i] * (1 - tx) + rgb[i + 3] * tx) * (1 - ty) + (rgb[i + w * 3] * (1 - tx) + rgb[i + w * 3 + 3] * tx) * ty;
    }
  }
  return o;
}
// the direction of the long lines in a region (structure tensor of the gradients): the angle of the LINES, in radians, 0 = level
function lineAngle(rgb, w, h, x0, y0, x1, y1) {
  let jxx = 0, jyy = 0, jxy = 0;
  for (let y = Math.max(1, y0); y < Math.min(h - 1, y1); y++) for (let x = Math.max(1, x0); x < Math.min(w - 1, x1); x++) {
    const gx = lumAt(rgb, (y * w + x + 1) * 3) - lumAt(rgb, (y * w + x - 1) * 3), gy = lumAt(rgb, ((y + 1) * w + x) * 3) - lumAt(rgb, ((y - 1) * w + x) * 3);
    jxx += gx * gx; jyy += gy * gy; jxy += gx * gy;
  }
  return 0.5 * Math.atan2(2 * jxy, jxx - jyy) + Math.PI / 2;      // gradient direction + 90 degrees
}
const rowProfile = (rgb, w, x0, x1, y0, y1) => { const p = []; for (let y = y0; y < y1; y++) { let t = 0; for (let x = x0; x < x1; x++) t += lumAt(rgb, (y * w + x) * 3); p.push(t / (x1 - x0)); } return p; };

// ---- per style --------------------------------------------------------------------------------------------------------------------------------
const CARD_TILE_W = 18;          // a woven tile on a card (CSS px): about real scale, so the cloth reads as a fine, even texture (the magnifier shows it up close)

// take out only the slow lighting (a wide blur), so the cloth keeps its own slubs, heathering and mottling at full strength
function flattenWide(rgb, size, wrap) {
  const soft = blur(rgb, size, size, 3, Math.round(size / 6), wrap), mean = [0, 0, 0], n = size * size;
  for (let i = 0; i < soft.length; i += 3) for (let c = 0; c < 3; c++) mean[c] += soft[i + c] / n;
  const o = new Uint8ClampedArray(rgb.length); for (let i = 0; i < rgb.length; i += 3) for (let c = 0; c < 3; c++) o[i + c] = rgb[i + c] - soft[i + c] + mean[c];
  return o;
}
// the high-frequency strength (std of the picture minus a small blur) of a size x size picture
function detailSd(rgb, size) {
  const soft = blur(rgb, size, size, 3, Math.max(2, Math.round(size / 40)), true); let t = 0;
  for (let i = 0; i < rgb.length; i += 3) { const d = lumAt(rgb, i) - (0.3 * soft[i] + 0.59 * soft[i + 1] + 0.11 * soft[i + 2]); t += d * d; }
  return Math.sqrt(t / (rgb.length / 3));
}
function wovenTile(rgb, w, h, rect) {
  const M = TILE + TILE_BAND, raw = cropResample(rgb, w, h, rect, M);
  let t = flattenWide(makeTileable(flattenWide(raw, M, false), TILE), TILE, true);
  // the cut and blends lose a little of the weave's bite: put the photo's own detail strength back (never more than 1.6x)
  const want = detailSd(cropResample(rgb, w, h, rect, TILE), TILE), have = detailSd(t, TILE), g = Math.max(1, Math.min(1.3, want / Math.max(0.5, have)));
  if (g > 1.02) { const m = meanRgb(t), o = new Uint8ClampedArray(t.length); for (let i = 0; i < t.length; i++) o[i] = m[i % 3] + (t[i] - m[i % 3]) * g; t = o; }
  return t;
}
// the flattest square of the photo that is cloth (not the white table): for photos of folded or curled cloth, where the analysed window can catch a fold
function flattestRect(img, frac) {
  const { rgb, w, h } = img, side = Math.round(Math.min(w, h) * frac), B = 8; let best = null;
  for (let y = 0; y + side <= h; y += Math.round(side / 6)) for (let x = 0; x + side <= w; x += Math.round(side / 6)) {
    const cells = []; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { let t = 0, n = 0; for (let yy = y + Math.floor((j * side) / B); yy < y + Math.floor(((j + 1) * side) / B); yy += 2) for (let xx = x + Math.floor((i * side) / B); xx < x + Math.floor(((i + 1) * side) / B); xx += 2) { t += lumAt(rgb, (yy * w + xx) * 3); n++; } cells.push(t / n); }
    const m = cells.reduce((a, b) => a + b, 0) / cells.length, sd = Math.sqrt(cells.reduce((a, b) => a + (b - m) ** 2, 0) / cells.length);
    const score = sd + (m > 232 ? 100 : 0);
    if (!best || score < best.score) best = { x, y, side, score };
  }
  return best;
}

function woven(img) {
  const a = analyzePhoto(img.rgb, img.w, img.h);
  const tile = wovenTile(img.rgb, img.w, img.h, a.rect);
  return { tile, W: TILE, H: TILE, w: CARD_TILE_W, h: CARD_TILE_W, note: a.usable ? 'flat crop' : `best crop (${a.reason})` };
}

// a Zebra is one loop of cloth: a FRONT layer and a BACK layer, each solid and sheer bands. The card draws the back layer (the opaque tile) and, over it, the
// front layer (the same tile with its sheer rows see-through), and slides the front one to open and close the shade. ZH is a band pair's height on a card.
const ZH = 13, SHEER_ALPHA = 0.35;
function zebraOut(o, W, P, sH, note) {
  const alpha = new Uint8ClampedArray(W * P * 4);
  for (let y = 0; y < P; y++) for (let x = 0; x < W; x++) { const i = y * W + x; for (let c = 0; c < 3; c++) alpha[i * 4 + c] = o[i * 3 + c]; alpha[i * 4 + 3] = y < sH ? 255 : Math.round(255 * SHEER_ALPHA); }
  const hCss = ZH, wCss = Math.round((W / P) * hCss);
  return { tile: o, alpha, W, H: P, w: wCss, h: hCss, sheerPx: +(((P - sH) / P) * hCss).toFixed(2), note };
}
// bands told apart by TEXTURE instead of brightness: in an all-cloth photo with a grey sheer (Black White) the solid and the sheer are about as bright,
// but the solid's rows are streaky and the sheer's are smooth. Returns { banded, solidRows, sheerRows } like bandsOf, or null.
function bandsByTexture(img) {
  const x0 = Math.floor(img.w * 0.1), x1 = Math.floor(img.w * 0.9), sd = [];
  for (let y = 0; y < img.h; y++) { let t = 0, t2 = 0; for (let x = x0; x < x1; x++) { const l = lumAt(img.rgb, (y * img.w + x) * 3); t += l; t2 += l * l; } const n = x1 - x0; sd.push(Math.sqrt(Math.max(0, t2 / n - (t / n) ** 2))); }
  const sm = sd.map((_, y) => { let t = 0, n = 0; for (let k = -3; k <= 3; k++) { const j = y + k; if (j >= 0 && j < img.h) { t += sd[j]; n++; } } return t / n; });
  const sorted = sm.slice().sort((a, b) => a - b), lo = sorted[Math.floor(sm.length * 0.1)], hi = sorted[Math.floor(sm.length * 0.9)];
  if (hi < lo * 1.6) return null;
  const thr = (lo + hi) / 2, runs = []; let st = 0;
  for (let y = 1; y <= img.h; y++) if (y === img.h || (sm[y] > thr) !== (sm[y - 1] > thr)) { runs.push([st, y, sm[st] > thr]); st = y; }
  const big = runs.filter((r) => r[1] - r[0] > img.h * 0.08), solidRows = big.filter((r) => r[2]).map((r) => [r[0], r[1]]), sheerRows = big.filter((r) => !r[2]).map((r) => [r[0], r[1]]);
  return solidRows.length && sheerRows.length ? { banded: true, solidRows, sheerRows } : null;
}
function zebra(img, family) {
  let b = bandsOf(img.rgb, img.w, img.h, { family });
  if (!b.banded || !b.solidRows.length || !b.sheerRows.length) {
    let maxRow = 0; for (let y = 0; y < img.h; y++) { let t = 0; for (let x = 0; x < img.w; x++) t += lumAt(img.rgb, (y * img.w + x) * 3); maxRow = Math.max(maxRow, t / img.w); }
    if (maxRow < 190) { const bt = bandsByTexture(img); if (bt) b = { ...bt, byTexture: true }; }
  }
  if (!b.banded || !b.solidRows.length || !b.sheerRows.length) {
    // a photo with no bands (a folded sheet): the solid cloth from the flattest piece of the photo (away from the folds' highlights); the sheer band is
    // the same cloth seen as voile (lifted toward white). The crop is moved onto the photo's measured cloth color, keeping its texture.
    const r = flattestRect(img, 0.22), cloth = wovenTile(img.rgb, img.w, img.h, r);
    const W = TILE, ratio = 0.58, P = 100, sH = Math.round(P * ratio), o = new Uint8ClampedArray(W * P * 3);
    const want = hexRgb(zebraColors(img.rgb, img.w, img.h, family).hex), have = meanRgb(cloth);   // (adjusted below for an all-cloth photo)
    // most of these zebras have a white or pale sheer, but some have a DARK one (Taupe Gray: a pale solid with a charcoal mesh): when the photo holds a clear
    // share of cloth much darker than the solid, that is the sheer, and its color is taken from those pixels (still drawn see-through on the card)
    const wl = 0.3 * want[0] + 0.59 * want[1] + 0.11 * want[2], dark = [0, 0, 0]; let nd = 0, nAll = 0;
    for (let i = 0; i < img.rgb.length; i += 12) { nAll++; const l = lumAt(img.rgb, i); if (l < wl - 50) { nd++; for (let c = 0; c < 3; c++) dark[c] += img.rgb[i + c]; } }
    let darkSheer = nd > nAll * 0.04 && wl > 120 ? dark.map((v) => v / nd) : null;
    if (darkSheer && 0.3 * darkSheer[0] + 0.59 * darkSheer[1] + 0.11 * darkSheer[2] > wl - 75) darkSheer = null;      // only shadow on a white cloth
    // a dark solid (Black White): its sheer is the lighter cloth of the photo (a mid grey), not white
    // a photo that is ALL cloth (no white table: Black White) has low-contrast bands the band finder misses: the streaky rows are the solid, the smooth
    // rows the sheer. Both colors come from those rows, not from the color guess (which reads such a photo far too dark).
    const rowsSd = []; for (let y = 0; y < img.h; y++) { let t = 0, t2 = 0; const cs = [0, 0, 0]; for (let x = Math.floor(img.w * 0.1); x < img.w * 0.9; x++) { const i = (y * img.w + x) * 3, l = lumAt(img.rgb, i); t += l; t2 += l * l; for (let c = 0; c < 3; c++) cs[c] += img.rgb[i + c]; } const n = Math.floor(img.w * 0.9) - Math.floor(img.w * 0.1); rowsSd.push({ sd: Math.sqrt(Math.max(0, t2 / n - (t / n) ** 2)), m: t / n, c: cs.map((v) => v / n) }); }
    const allCloth = Math.max(...rowsSd.map((r) => r.m)) < 190;          // no light table anywhere in it
    if (allCloth) {
      const bySd = rowsSd.slice().sort((a, b) => a.sd - b.sd), avgC = (rs) => [0, 1, 2].map((c) => rs.reduce((t, r) => t + r.c[c], 0) / rs.length);
      const smooth = avgC(bySd.slice(0, Math.floor(bySd.length * 0.2))), streaky = avgC(bySd.slice(Math.floor(bySd.length * 0.5)));
      for (let c = 0; c < 3; c++) want[c] = streaky[c];
      darkSheer = smooth;
    } else if (wl < 120) { const li = [0, 0, 0]; let nl = 0; for (let i = 0; i < img.rgb.length; i += 12) { const l = lumAt(img.rgb, i); if (l > wl + 40 && l < 235) { nl++; for (let c = 0; c < 3; c++) li[c] += img.rgb[i + c]; } } if (nl > nAll * 0.05) darkSheer = li.map((v) => v / nl); }
    // the cloth is drawn at about a third of the tile's width per band pair height, so its weave reads at the photo's fine scale
    for (let y = 0; y < P; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
      const v = cloth[(((y * 2) % TILE) * TILE + ((x * 2) % TILE)) * 3 + c] - have[c] + want[c];
      o[(y * W + x) * 3 + c] = y < sH ? v : darkSheer ? v - want[c] + darkSheer[c] : v + (255 - v) * 0.8;
    }
    return zebraOut(o, W, P, sH, allCloth ? 'all-cloth photo: streaky rows = solid, smooth rows = sheer' : darkSheer ? `no bands in photo: dark sheer ${hexOfRgb(darkSheer)} from the photo` : 'no bands in photo: flattest cloth, sheer made from it');
  }
  const tallest = (rs) => rs.slice().sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0];
  const [s0, s1] = tallest(b.solidRows), [h0, h1] = tallest(b.sheerRows);
  const avg = (rs) => rs.reduce((t, r) => t + (r[1] - r[0]), 0) / rs.length;
  const sAvg = avg(b.solidRows), hAvg = avg(b.sheerRows), ratio = sAvg / (sAvg + hAvg);
  const inset = (y0, y1) => { const k = Math.max(1, Math.round((y1 - y0) * 0.12)); return [y0 + k, y1 - k]; };
  const [a0, a1] = inset(s0, s1), [c0, c1] = inset(h0, h1);
  const x0 = Math.floor(img.w * 0.1), x1 = Math.ceil(img.w * 0.9), cw = x1 - x0;
  const W = TILE, scale = W / cw, P = Math.max(40, Math.round((sAvg + hAvg) * scale)), sH = Math.round(P * ratio), hH = P - sH;
  // each band's rows: lighting evened left to right, and every row brought to the band's own average brightness band-wide trend removed (no light/dark
  // blotches), keeping the fine streaks of the yarn
  const band = (y0, y1, H) => evenRows(evenColumns(rectResample(img.rgb, img.w, img.h, { x: x0, y: y0, w: cw, h: y1 - y0 }, W, H), W, H), W, H);
  let solidT = band(a0, a1, sH);
  // a heavily flecked solid (Black White): at card size the flecks repeat as blotches, so they are drawn out along each row into the fine horizontal
  // streaks the cloth reads as from a step back
  if (b.byTexture) solidT = streaks(solidT, W, sH);
  const o = new Uint8ClampedArray(W * P * 3); o.set(solidT, 0); o.set(band(c0, c1, hH), W * sH * 3);
  return zebraOut(seamlessX(o, W, P), W, P, sH, `bands ${Math.round(ratio * 100)}% solid${b.byTexture ? ' (told apart by texture)' : ''}`);
}
function streaks(img, W, H) {
  const o = new Uint8ClampedArray(img.length), R = 40;
  for (let y = 0; y < H; y++) for (let c = 0; c < 3; c++) {
    let t = 0; for (let k = -R; k <= R; k++) t += img[(y * W + ((k + W) % W)) * 3 + c];
    for (let x = 0; x < W; x++) {
      const avg = t / (2 * R + 1); o[(y * W + x) * 3 + c] = 0.85 * avg + 0.15 * img[(y * W + x) * 3 + c];
      t += img[(y * W + ((x + R + 1) % W)) * 3 + c] - img[(y * W + ((x - R + W) % W)) * 3 + c];
    }
  }
  return o;
}
// keeps each row's fine difference from its neighbours (the streaks) but removes slow changes down the band (a band lit unevenly top to bottom)
function evenRows(img, W, H) {
  const row = new Float32Array(H); for (let y = 0; y < H; y++) { let t = 0; for (let x = 0; x < W; x++) t += lumAt(img, (y * W + x) * 3); row[y] = t / W; }
  const R = Math.max(2, Math.round(H / 5)), m = row.reduce((a, b) => a + b, 0) / H, o = new Uint8ClampedArray(img.length);
  for (let y = 0; y < H; y++) { let t = 0, n = 0; for (let k = -R; k <= R; k++) { const j = y + k; if (j >= 0 && j < H) { t += row[j]; n++; } } const f = m / Math.max(1, t / n); for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) o[(y * W + x) * 3 + c] = img[(y * W + x) * 3 + c] * f; }
  return o;
}

function cellular(img) {
  const x0 = Math.floor(img.w * 0.18), x1 = Math.ceil(img.w * 0.82), y0 = Math.floor(img.h * 0.08), y1 = Math.ceil(img.h * 0.92);
  const prof = rowProfile(img.rgb, img.w, x0, x1, y0, y1), per = periodOf(prof, 18, 220);
  if (!per) { const t = woven(img); return { ...t, note: 'no cells found: flat crop' }; }
  const p = per.period, n = 2;
  // start at the brightest row of the first cell (the top of a lit face), so the tile's top and bottom meet at the same place of a cell
  let start = 0, bestL = -1; for (let i = 0; i < Math.ceil(p); i++) if (prof[i] > bestL) { bestL = prof[i]; start = i; }
  const cw = x1 - x0, W = TILE, H = Math.max(32, Math.round((W * (n * p)) / cw));
  let t = rectResample(img.rgb, img.w, img.h, { x: x0, y: y0 + start, w: cw, h: n * p }, W, H);
  t = seamlessX(evenColumns(t, W, H), W, H);
  const hCss = 2 * 7, wCss = Math.round((W / H) * hCss);          // a cell about 15 px tall on a card
  return { tile: t, W, H, w: wCss, h: hCss, note: `cell ${p.toFixed(1)} px in photo` };
}

// a sheer seen face-on is fine horizontal threads and a fine grain. A photo of one often also carries moire (the two sheers' meshes beating against each
// other, or against the camera's pixels): broad diamonds and bands that are not in the cloth. Keep the threads (each row's own small difference from its
// neighbours) and the fine grain (detail under ~2 px), and drop everything broader: the moire goes, the cloth stays.
function destripe(img, W, H) {
  const o = new Uint8ClampedArray(img.length), mean = meanRgb(img);
  for (let c = 0; c < 3; c++) {
    const row = new Float32Array(H); for (let y = 0; y < H; y++) { let t = 0; for (let x = 0; x < W; x++) t += img[(y * W + x) * 3 + c]; row[y] = t / W; }
    for (let y = 0; y < H; y++) {
      let t = 0, n = 0; for (let k = -6; k <= 6; k++) { t += row[(y + k + H) % H]; n++; }
      const streak = row[y] - t / n;
      for (let x = 0; x < W; x++) {
        let b = 0; for (let k = -2; k <= 2; k++) b += img[(y * W + ((x + k + W) % W)) * 3 + c]; b /= 5;
        o[(y * W + x) * 3 + c] = mean[c] + 1.15 * streak + 0.6 * (img[(y * W + x) * 3 + c] - b);
      }
    }
  }
  return o;
}
const SL_P = 13;                 // one vane (and the gap under it) on a card, CSS px
function shangri(img) {
  // The photo shows the shade open, from an angle: the FRONT SHEER lying over the VANE fabric, and at the bottom the cut ends of the vanes (the vane cloth
  // itself, seen edge on). The face's own color and threads are cut from the photo (turned so its threads run level) with the moire taken out; the vanes
  // behind the sheer are drawn in, in the vane cloth's own color. On the card the vanes are drawn by CSS over the face, so they can turn (open and close).
  const ang = lineAngle(img.rgb, img.w, img.h, Math.floor(img.w * 0.05), Math.floor(img.h * 0.05), Math.floor(img.w * 0.95), Math.floor(img.h * 0.6));
  let a = ang; while (a > Math.PI / 2) a -= Math.PI; while (a < -Math.PI / 2) a += Math.PI;
  const deg = (a * 180) / Math.PI; if (deg < 28 || deg > 55) a = (42 * Math.PI) / 180;
  const r = rotate(img.rgb, img.w, img.h, a), side = Math.round(Math.min(img.w, img.h) * 0.26);
  const face = destripe(photoCropTexture(r, img.w, img.h, { x: Math.round(img.w * 0.4 - side / 2), y: Math.round(img.h * 0.2 - side / 2), side }, TILE), TILE, TILE);
  // the vane cloth's color: the darkest cloth in the photo is the cut ends of the vanes (2-12% darkest). For a white or pale vane that darkest part is only
  // shadow on the table, so there the vane is taken as a little darker than the face (10-30%), and laid on lightly.
  const px = []; for (let y = Math.floor(img.h * 0.05); y < img.h * 0.95; y += 2) for (let x = Math.floor(img.w * 0.05); x < img.w * 0.95; x += 2) { const i = (y * img.w + x) * 3; px.push([img.rgb[i], img.rgb[i + 1], img.rgb[i + 2]]); }
  const lum = (p) => 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2], chroma = (p) => Math.max(...p) - Math.min(...p);
  const sl = px.slice().sort((p, q) => lum(p) - lum(q)), q = (u, v) => { const part = sl.slice(Math.floor(sl.length * u), Math.floor(sl.length * v)); return [0, 1, 2].map((c) => part.reduce((t, p) => t + p[c], 0) / part.length); };
  const fm = meanRgb(face), d1 = q(0.02, 0.12), strong = (chroma(d1) > 18 || lum(d1) < 122) && lum(d1) < lum(fm) - 25;
  const vane = strong ? d1 : q(0.1, 0.3), k = strong ? 0.46 : 0.34;
  // the still picture (and the color dot's average): the same drawing the card does with CSS, open
  const W = TILE, H = 128, o = new Uint8ClampedArray(W * H * 3);
  for (let y = 0; y < H; y++) {
    const t = y / H; let shade, tint;
    if (t < 0.72) { const u = t / 0.72; shade = 1.04 - 0.1 * u; tint = k * (0.85 + 0.15 * u); }
    else if (t < 0.76) { shade = 0.84; tint = k; }
    else { shade = 1.15; tint = 0; }
    for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) o[(y * W + x) * 3 + c] = (face[(((y * 2) % TILE) * TILE + x) * 3 + c] * (1 - tint) + vane[c] * tint) * shade;
  }
  const hCss = SL_P, wCss = Math.round((W / H) * hCss);
  return { tile: o, W, H, w: wCss, h: hCss, face, vane: vane.map(Math.round), k, note: `turned ${(a * 180 / Math.PI).toFixed(1)} deg; vane ${hexOfRgb(vane)}${strong ? ' (cut ends)' : ' (pale)'}, face ${hexOfRgb(fm)}` };
}

// ---- run --------------------------------------------------------------------------------------------------------------------------------------
function photoOf(id) {
  const parts = id.split(':'), line = parts[0], code = parts[parts.length - 1];
  for (const c of [code, code.replace('LB', 'L'), code.replace(/^(\w+?)B(\d)/, '$1$2')]) { const f = `public/images/swatches/${line}/${c}.jpg`; if (existsSync(f)) return f; }
  return null;
}
let miss = 0;
for (const r of report) {
  if (ONLY && !r.id.startsWith(ONLY)) continue;
  const file = photoOf(r.id); if (!file) { miss++; continue; }
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const img = { rgb: data, w: info.width, h: info.height }, line = r.line;
  const t = line === 'zebra' ? zebra(img, r.colorFamily) : line === 'cellular' ? cellular(img) : line === 'shangri-la' ? shangri(img) : woven(img);
  const code = r.id.split(':').slice(1).join('_'), dst = `public/images/${LARGE ? 'fabric-lg' : 'fabric'}/${line}/${code}.webp`;
  mkdirSync(dirname(dst), { recursive: true });
  const px2 = (v) => Math.max(4, Math.round(v * (LARGE ? 8 : 2)));
  await sharp(Buffer.from(t.tile), { raw: { width: t.W, height: t.H, channels: 3 } }).resize(px2(t.w), px2(t.h), { fit: 'fill', kernel: 'lanczos3' }).webp({ quality: 92 }).toFile(dst);
  out[r.id] = { f: '/' + dst.replace(/^public\//, ''), w: t.w, h: t.h, c: hexOfRgb(meanRgb(t.tile)) };
  if (t.alpha) {          // zebra: the front layer, sheer rows see-through
    const da = dst.replace(/\.webp$/, '-front.webp');
    await sharp(Buffer.from(t.alpha), { raw: { width: t.W, height: t.H, channels: 4 } }).resize(px2(t.w), px2(t.h), { fit: 'fill', kernel: 'lanczos3' }).webp({ quality: 88, alphaQuality: 100 }).toFile(da);
    Object.assign(out[r.id], { a: '/' + da.replace(/^public\//, ''), s: t.sheerPx });
  }
  if (t.face) {           // shangri-la: the face sheer alone, and the vane cloth's color and strength
    const df = dst.replace(/\.webp$/, '-face.webp');
    await sharp(Buffer.from(t.face), { raw: { width: TILE, height: TILE, channels: 3 } }).resize(px2(t.w), px2(t.h), { fit: 'fill', kernel: 'lanczos3' }).webp({ quality: 88 }).toFile(df);
    Object.assign(out[r.id], { sf: '/' + df.replace(/^public\//, ''), v: t.vane.join(','), k: t.k });
  }
  rows.push({ id: r.id, name: r.name, photo: file, w: t.w, h: t.h, dst, note: t.note });
}
if (!ONLY) writeFileSync(LARGE ? 'src/data/fabricTilesLg.json' : 'src/data/fabricTiles.json', JSON.stringify(out));
console.log(`${Object.keys(out).length} tiles written, ${miss} without a local photo`);
writeFileSync('/tmp/fabric-tiles-rows.json', JSON.stringify(rows));
