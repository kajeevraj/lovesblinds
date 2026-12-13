// Writes src/data/fabricParams.json: for every swatch the measurements the generated cloth is drawn from, taken from the classification report
// (docs/texture-types/report.json, made by `node scripts/classify-textures.mjs` from the swatch photos):
//   t  cloth type (the reviewed one, else the measured one)     s  fine contrast of the photo (luminance sd)
//   h  share of the structure that runs horizontally (1 = all horizontal lines, 0 = all vertical)     c  how one-directional it is (1 = one direction, 0 = every direction)
// node scripts/build-fabric-params.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const rows = JSON.parse(readFileSync('docs/texture-types/report.json', 'utf8'));
const out = {};
for (const r of rows) out[r.id] = { t: r.type, s: +(r.features?.sdFine ?? 8).toFixed(1), h: +(r.features?.horiz ?? 0.5).toFixed(2), c: +(r.features?.coherence ?? 0.3).toFixed(2) };
writeFileSync('src/data/fabricParams.json', JSON.stringify(out));
console.log(`${Object.keys(out).length} swatches written`);
