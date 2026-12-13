// Measures, from each swatch photo, the EXACT colors the generated cloth is drawn in, and merges them into src/data/fabricParams.json:
//   x  the cloth's body color (the flat middle of the photo)                      roller, roman, curtains
//   x,y  Zebra: the SOLID band color and the SHEER band color
//   x,y  Cellular: the lit top face of a cell and its shaded underside
//   x,y  Shangri-La: the front SHEER veil and the VANE fabric seen through it
// node scripts/measure-fabric-colors.mjs        (reads public/images/swatches, writes src/data/fabricParams.json)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)('sharp');
const { patchOfPhoto, zebraColors } = await import('../src/lib/textureType.js');
const P = JSON.parse(readFileSync('src/data/fabricParams.json', 'utf8')), report = JSON.parse(readFileSync('docs/texture-types/report.json', 'utf8')), fam = Object.fromEntries(report.map((r) => [r.id, r.colorFamily]));
const hx = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const lumOf = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
async function load(id) {
  const [line, , code0] = id.split(':').length === 3 ? id.split(':') : [id.split(':')[0], '', id.split(':')[1]];
  for (const code of [code0, code0.replace('LB', 'L'), code0.replace(/^(\w+?)B(\d)/, '$1$2')]) {
    const f = `public/images/swatches/${line}/${code}.jpg`;
    if (existsSync(f)) { const { data, info } = await sharp(f).resize(256, 256, { fit: 'inside' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { rgb: data, w: info.width, h: info.height }; }
  }
  return null;
}
const region = (img, x0, y0, x1, y1) => { const px = []; for (let y = Math.floor(y0 * img.h); y < Math.floor(y1 * img.h); y++) for (let x = Math.floor(x0 * img.w); x < Math.floor(x1 * img.w); x++) { const i = (y * img.w + x) * 3; px.push([img.rgb[i], img.rgb[i + 1], img.rgb[i + 2]]); } return px; };
const mean = (px) => px.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]).map((v) => v / (px.length || 1));
const quant = (px, lo, hi) => { const s = px.slice().sort((a, b) => lumOf(...a) - lumOf(...b)); return mean(s.slice(Math.floor(s.length * lo), Math.max(Math.floor(s.length * lo) + 1, Math.floor(s.length * hi)))); };
let miss = 0;
for (const id of Object.keys(P)) {
  const line = id.split(':')[0], img = await load(id);
  if (!img) { miss++; continue; }
  const p = P[id];
  if (line === 'zebra') { const z = zebraColors(img.rgb, img.w, img.h, fam[id]); p.x = z.hex; if (z.sheerHex) p.y = z.sheerHex; }
  else if (line === 'cellular') {
    // rows of the photo alternate between the lit top face and the shaded underside of each cell: average the brightest and the darkest rows
    const rows = []; for (let y = 0; y < img.h; y++) { const px = region(img, 0.1, y / img.h, 0.9, (y + 1) / img.h); rows.push({ c: mean(px), l: lumOf(...mean(px)) }); }
    const s = rows.slice().sort((a, b) => a.l - b.l), n = s.length, lo = s.slice(Math.floor(n * 0.1), Math.floor(n * 0.35)), hi = s.slice(Math.floor(n * 0.65), Math.floor(n * 0.9));
    p.x = hx(mean(hi.map((r) => r.c))); p.y = hx(mean(lo.map((r) => r.c)));
  } else if (line === 'shangri-la') {
    const px = region(img, 0.04, 0.04, 0.96, 0.78);          // the fabric (the table shows at the bottom and the right edge)
    p.x = hx(quant(px, 0.55, 0.9)); p.y = hx(quant(px, 0.12, 0.4));   // the sheer veil is the lighter, the vane fabric behind it the darker
  } else {
    const r = patchOfPhoto(img.rgb, img.w, img.h, { line, n: 64, family: fam[id] }); const m = [0, 0, 0]; for (let i = 0; i < r.patch.length; i += 3) { m[0] += r.patch[i]; m[1] += r.patch[i + 1]; m[2] += r.patch[i + 2]; }
    p.x = hx(m.map((v) => v / (r.patch.length / 3)));
  }
}
writeFileSync('src/data/fabricParams.json', JSON.stringify(P));
console.log(`done, ${miss} without a local photo`);
