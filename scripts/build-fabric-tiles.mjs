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
const { photoCropTexture, cropResample } = await import('../src/room/textureCore.js');
const { bandsOf } = await import('../src/lib/zebraPhoto.js');
const { zebraColors } = await import('../src/lib/textureType.js');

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
const CARD_TILE_W = 44;          // a woven tile is drawn this wide on a card (CSS px): fine enough to read as cloth, large enough that the repeat does not show

function woven(img) {
  const a = analyzePhoto(img.rgb, img.w, img.h);
  const tile = photoCropTexture(img.rgb, img.w, img.h, a.rect, TILE);
  return { tile, W: TILE, H: TILE, w: CARD_TILE_W, h: CARD_TILE_W, note: a.usable ? 'flat crop' : `best crop (${a.reason})` };
}

function zebra(img, family) {
  const b = bandsOf(img.rgb, img.w, img.h, { family });
  if (!b.banded || !b.solidRows.length || !b.sheerRows.length) {
    // a photo with no bands (a folded sheet): the solid cloth from the photo; the sheer band is the same cloth seen as voile (lifted toward white)
    // (a folded sheet is shaded, so its flat crop reads darker than the cloth: the crop is moved onto the photo's measured cloth color, keeping its texture)
    const s = woven(img), W = TILE, ratio = 0.55, P = 112, sH = Math.round(P * ratio), o = new Uint8ClampedArray(W * P * 3);
    const want = hexRgb(zebraColors(img.rgb, img.w, img.h, family).hex), have = meanRgb(s.tile);
    for (let y = 0; y < P; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { const v = s.tile[((y % TILE) * TILE + x) * 3 + c] - have[c] + want[c]; o[(y * W + x) * 3 + c] = y < sH ? v : v + (255 - v) * 0.78; }
    return { tile: o, W, H: P, w: CARD_TILE_W, h: Math.round((P / W) * CARD_TILE_W), note: 'no bands in photo: sheer made from the solid' };
  }
  const tallest = (rs) => rs.slice().sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0];
  const [s0, s1] = tallest(b.solidRows), [h0, h1] = tallest(b.sheerRows);
  const avg = (rs) => rs.reduce((t, r) => t + (r[1] - r[0]), 0) / rs.length;
  const sAvg = avg(b.solidRows), hAvg = avg(b.sheerRows), ratio = sAvg / (sAvg + hAvg);
  // keep a little away from each band's edges (the boundary rows are a blur of both)
  const inset = (y0, y1) => { const k = Math.max(1, Math.round((y1 - y0) * 0.12)); return [y0 + k, y1 - k]; };
  const [a0, a1] = inset(s0, s1), [c0, c1] = inset(h0, h1);
  const x0 = Math.floor(img.w * 0.1), x1 = Math.ceil(img.w * 0.9), cw = x1 - x0;
  // one band pair in the photo's proportion; the solid and the sheer each resampled from their own rows at the same horizontal scale
  const W = TILE, scale = W / cw, P = Math.max(40, Math.round((sAvg + hAvg) * scale)), sH = Math.round(P * ratio), hH = P - sH;
  const solid = evenColumns(rectResample(img.rgb, img.w, img.h, { x: x0, y: a0, w: cw, h: a1 - a0 }, W, sH), W, sH);
  const sheer = evenColumns(rectResample(img.rgb, img.w, img.h, { x: x0, y: c0, w: cw, h: c1 - c0 }, W, hH), W, hH);
  const o = new Uint8ClampedArray(W * P * 3); o.set(solid, 0); o.set(sheer, W * sH * 3);
  // on a card a band pair is ~26 px tall (the hero's window is a 36 x 60 in shade at about 2.3 px an inch, so real 3 + 2 in bands are drawn a little larger, to read)
  const hCss = 26, wCss = Math.round((W / P) * hCss);
  return { tile: seamlessX(o, W, P), W, H: P, w: wCss, h: hCss, note: `bands ${Math.round(ratio * 100)}% solid` };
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
  const hCss = 2 * 15, wCss = Math.round((W / H) * hCss);          // a cell about 15 px tall on a card
  return { tile: t, W, H, w: wCss, h: hCss, note: `cell ${p.toFixed(1)} px in photo` };
}

function shangri(img) {
  // The photo shows the shade open, from an angle: the FRONT SHEER lying over the VANE fabric (the face you see from the room), and at the bottom the cut ends of the
  // vanes. The face's own texture and color are cut from the photo (turned so its threads run level, away from the cut ends and the table); the vanes behind
  // the sheer are drawn in, in the vane fabric's own color (the darker cloth of the photo), lit on top and in shadow underneath.
  const ang = lineAngle(img.rgb, img.w, img.h, Math.floor(img.w * 0.05), Math.floor(img.h * 0.05), Math.floor(img.w * 0.95), Math.floor(img.h * 0.6));
  let a = ang; while (a > Math.PI / 2) a -= Math.PI; while (a < -Math.PI / 2) a += Math.PI;
  // every Shangri-La photo is taken the same way (vanes rising to the right at about 40 degrees); a reading far from that came from the threads, not the vanes
  const deg = (a * 180) / Math.PI; if (deg < 28 || deg > 55) a = (42 * Math.PI) / 180;
  const r = rotate(img.rgb, img.w, img.h, a), side = Math.round(Math.min(img.w, img.h) * 0.26);
  const face = photoCropTexture(r, img.w, img.h, { x: Math.round(img.w * 0.4 - side / 2), y: Math.round(img.h * 0.2 - side / 2), side }, TILE);
  // the vane fabric's color. A colored vane (khaki, latte, chocolate...) is the most saturated cloth in the photo (the sheers are pale and the table is grey):
  // the most colorful tenth of the fabric. A grey or white vane has no color to find: the darker part of the fabric (the vanes show through as the shaded layer).
  const px = []; for (let y = Math.floor(img.h * 0.05); y < img.h * 0.85; y += 2) for (let x = Math.floor(img.w * 0.05); x < img.w * 0.95; x += 2) { const i = (y * img.w + x) * 3; px.push([img.rgb[i], img.rgb[i + 1], img.rgb[i + 2]]); }
  const chroma = (p) => Math.max(...p) - Math.min(...p), lum = (p) => 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2];
  const byC = px.slice().sort((p, q) => chroma(q) - chroma(p)), topC = byC.slice(0, Math.floor(px.length * 0.1)), avgC = topC.reduce((t, p) => t + chroma(p), 0) / topC.length;
  let vane;
  if (avgC > 22) vane = [0, 1, 2].map((c) => topC.reduce((t, p) => t + p[c], 0) / topC.length);
  else { const sl = px.slice().sort((p, q) => lum(p) - lum(q)).slice(Math.floor(px.length * 0.12), Math.floor(px.length * 0.4)); vane = [0, 1, 2].map((c) => sl.reduce((t, p) => t + p[c], 0) / sl.length); }
  const W = TILE, H = 128, o = new Uint8ClampedArray(W * H * 3), fm = meanRgb(face), vk = avgC > 22 ? 1.5 : 1;
  for (let y = 0; y < H; y++) {
    const t = y / H;                                    // 0 = top of a vane, ~0.78 = its lower edge (a crease), then the gap where only the sheers are
    let shade, tint;
    if (t < 0.78) { const u = t / 0.78; shade = 1.05 - 0.13 * u; tint = (0.22 + 0.1 * u) * vk; }          // the vane: lit at the top, a little darker down to its edge
    else if (t < 0.82) { shade = 0.84; tint = 0.4 * vk; }                                                 // the crease under the vane
    else { shade = 1.07; tint = 0.05; }                                                              // between vanes: the two sheers alone, lighter
    for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
      const f = face[(((y * 2) % TILE) * TILE + x) * 3 + c];
      o[(y * W + x) * 3 + c] = (f * (1 - tint) + vane[c] * tint) * shade;
    }
  }
  const hCss = 30, wCss = Math.round((W / H) * hCss);
  return { tile: o, W, H, w: wCss, h: hCss, note: `turned ${(a * 180 / Math.PI).toFixed(1)} deg; vane ${hexOfRgb(vane)}, face ${hexOfRgb(fm)}` };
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
  const code = r.id.split(':').slice(1).join('_'), dst = `public/images/fabric/${line}/${code}.webp`;
  mkdirSync(dirname(dst), { recursive: true });
  await sharp(Buffer.from(t.tile), { raw: { width: t.W, height: t.H, channels: 3 } }).webp({ quality: 88 }).toFile(dst);
  out[r.id] = { f: '/' + dst.replace(/^public\//, ''), w: t.w, h: t.h, c: hexOfRgb(meanRgb(t.tile)) };
  rows.push({ id: r.id, name: r.name, photo: file, tile: dst, ...t, tile: undefined, dst, note: t.note });
}
if (!ONLY) writeFileSync('src/data/fabricTiles.json', JSON.stringify(out));
console.log(`${Object.keys(out).length} tiles written, ${miss} without a local photo`);
writeFileSync('/tmp/fabric-tiles-rows.json', JSON.stringify(rows));
