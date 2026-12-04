// Supplier color update, Dec 2026: add every color the supplier's portal offers that the site does not show, with the right code, a unique customer-facing name and a real swatch photo.
//
//   node scripts/supplier-update.mjs --dry   [--target staging|live]   READ-ONLY. Plans everything and writes the report + contact sheets to docs/supplier-update-2026-12/<target>/. (default)
//   node scripts/supplier-update.mjs --apply [--target staging|live]   Inserts the planned colors (and the price groups / lines they need), uploads their photos through the admin's pipeline
//                                                                      (full, thumb, thumb200, texflat, tex256), stores color family and texture type, writes a manifest to docs/go-live-manifests/.
//                                                                      Live also needs --confirm-live. Never changes a color that exists; never replaces a photo.
//   node scripts/supplier-update.mjs --undo <manifest.json>            Removes exactly what that run added (a color edited since is left alone and reported).
//
// Inputs (on the branch): data/supplier-update-2026-12/{portal-missing-colors-2026-12-03.json, catalog-photos.json, photos/}. Photos of the SITE are read from the local image cache only
// (node scripts/image-cache.mjs fill); this script never downloads a picture from the live project.
// Needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (live) and STAGING_SUPABASE_URL + STAGING_SUPABASE_SERVICE_ROLE_KEY (staging). Dry runs only READ rows.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)('sharp');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'data/supplier-update-2026-12');
const args = process.argv.slice(2), has = (f) => args.includes(f), val = (f) => (has(f) ? args[args.indexOf(f) + 1] : null);
const MODE = has('--undo') ? 'undo' : has('--apply') ? 'apply' : 'dry';
const TARGET = val('--target') || 'staging';
if (!['staging', 'live'].includes(TARGET)) { console.error('--target must be staging or live'); process.exit(1); }
const BASE = TARGET === 'live' ? process.env.SUPABASE_URL : process.env.STAGING_SUPABASE_URL;
const KEY = TARGET === 'live' ? process.env.SUPABASE_SERVICE_ROLE_KEY : process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY;
if (!BASE || !KEY) { console.error(`${TARGET === 'live' ? 'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY' : 'STAGING_SUPABASE_URL and STAGING_SUPABASE_SERVICE_ROLE_KEY'} are needed.`); process.exit(1); }
if (TARGET === 'staging' && process.env.SUPABASE_URL && BASE === process.env.SUPABASE_URL) { console.error('STOP: the staging settings point at the live project.'); process.exit(1); }
const OUT = join(ROOT, 'docs/supplier-update-2026-12', TARGET), MANIFEST_DIR = process.env.GO_LIVE_MANIFEST_DIR || join(ROOT, 'docs/go-live-manifests');
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` }, HJ = { ...H, 'Content-Type': 'application/json' };

const { buildPlan, LINE_LABEL, LINE_ORDER, CELL_COLLECTIONS } = await import('./supplier-update/plan.mjs');
const { rgb2lab, familyFromLab, classifyPixels } = await import('../src/lib/colorFamily.js');
const { deriveHex, previewHex, bandPixels, colorDistance, hexOf } = await import('../src/lib/swatchColor.js');
const { classifyPhoto, defaultSource } = await import('../src/lib/textureType.js');
const { decodePhoto, makeTextureWebp } = await import('./room-lab/texture-node.mjs');
const { readCached } = await import('../supabase/tests/lib/imageCache.mjs');

// ---- REST (reads for the dry run; the same helpers write in --apply) --------------------------------------------------------------------------------------------
const rest = async (method, path, body, extra = {}) => {
  const r = await fetch(`${BASE}/rest/v1/${path}`, { method, headers: { ...HJ, ...(method === 'GET' ? {} : { Prefer: 'return=representation' }), ...extra }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text(); if (!r.ok) throw new Error(`${method} ${path.split('?')[0]}: ${r.status} ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : null;
};
const readAll = async (table, select = '*') => { const out = []; for (let from = 0; ; from += 1000) { const page = await rest('GET', `${table}?select=${select}&order=id&limit=1000&offset=${from}`); out.push(...page); if (page.length < 1000) break; } return out; };
const loadTarget = async () => {
  const [swatches, fabrics, links, productLines] = await Promise.all([readAll('swatches'), readAll('fabrics'), readAll('swatch_links'), readAll('product_lines')]);
  return { swatches, fabrics, links, productLines };
};

// ---- the photo checks (the same decisions the admin and the classify script make) ---------------------------------------------------------------------------------
async function analyze(buf, line) {
  const full = await decodePhoto(buf);
  const thumb = await sharp(buf).rotate().removeAlpha().resize(320, 320, { fit: 'cover' }).raw().toBuffer({ resolveWithObject: true });
  const cls = classifyPixels(thumb.data, thumb.info.width, thumb.info.height, line, 3);
  const band = bandPixels(full.rgb, line), m = [0, 0, 0], n = band.length / 3;
  for (let i = 0; i < band.length; i += 3) for (let c = 0; c < 3; c++) m[c] += band[i + c] / n;
  const lab = rgb2lab(...m), family = cls.family, tex = classifyPhoto(new Uint8ClampedArray(thumb.data), thumb.info.width, thumb.info.height, { line, family });
  const tile = await sharp(buf).rotate().resize(200, 200, { fit: 'cover' }).removeAlpha().resize(64, 64, { fit: 'fill' }).raw().toBuffer();
  const avgHex = hexOf(m), prev = previewHex(null, deriveHex(bandPixels(new Uint8ClampedArray(tile), line), family), family);
  return { L: lab[0], hue: ((Math.atan2(lab[2], lab[1]) * 180) / Math.PI + 360) % 360, chroma: Math.hypot(lab[1], lab[2]), family: family === 'Pattern/Multi' && line === 'zebra' ? familyFromLab(lab) : family, avgHex, previewHex: prev, previewDist: colorDistance(avgHex, prev), textureType: tex.type, textureConfidence: +tex.confidence.toFixed(2) };
}
const px32 = async (b) => (await sharp(b).rotate().removeAlpha().resize(32, 32, { fit: 'fill' }).raw().toBuffer());
async function compare(siteBuf, p) {
  const a = await px32(siteBuf), b = await px32(readFileSync(join(DATA, p.photo)));
  const avg = (d) => { const m = [0, 0, 0]; for (let i = 0; i < d.length; i += 3) for (let c = 0; c < 3; c++) m[c] += d[i + c] / (d.length / 3); return rgb2lab(...m); };
  const A = avg(a), B = avg(b), dL = B[0] - A[0], dA = B[1] - A[1], dB = B[2] - A[2];
  const score = Math.hypot(dL / 2, dA, dB);                       // lightness counts half: printed catalogs are brighter or darker than a studio photo, a changed color is a shift of hue or a lot of lightness
  return { clear: score >= 9 || Math.abs(dL) >= 22, score: +score.toFixed(1), dL: +dL.toFixed(1), dChroma: +Math.hypot(dA, dB).toFixed(1) };
}

// ---- inputs ---------------------------------------------------------------------------------------------------------------------------------------------------------
const portal = JSON.parse(readFileSync(join(DATA, 'portal-missing-colors-2026-12-03.json'), 'utf8'));
const photos = JSON.parse(readFileSync(join(DATA, 'catalog-photos.json'), 'utf8'));
const photoBytes = async (p) => readFileSync(join(DATA, p.photo));
const siteBytes = async (s) => readCached('swatches', s.image_path);

// ---- UNDO -------------------------------------------------------------------------------------------------------------------------------------------------------------
if (MODE === 'undo') {
  const file = val('--undo'); const m = JSON.parse(readFileSync(file, 'utf8'));
  if (m.kind !== 'supplier-update' || m.base !== BASE) { console.error('That manifest is not from this script or is for another project.'); process.exit(1); }
  if (TARGET === 'live' && !has('--confirm-live')) { console.error('Undo on live needs --confirm-live.'); process.exit(1); }
  const removed = [], kept = [];
  for (const row of [...m.swatches].reverse()) {
    const cur = (await rest('GET', `swatches?select=id,updated_at,active&id=eq.${encodeURIComponent(row.id)}`))[0];
    if (!cur) continue;
    if (cur.updated_at !== row.updated_at) { kept.push(`${row.id}: edited since (left alone)`); continue; }
    const n = await rest('POST', 'rpc/swatch_order_count', { p_id: row.id }).catch(() => 0);
    if (Number(n) > 0) { kept.push(`${row.id}: is in ${n} saved order(s) (left alone)`); continue; }
    await rest('DELETE', `swatches?id=eq.${encodeURIComponent(row.id)}&updated_at=eq.${encodeURIComponent(row.updated_at)}`); removed.push(row.id);
  }
  for (const s of m.styleEdits || []) {                             // Dream: B styles added to a color that already existed
    const cur = (await rest('GET', `swatches?select=id,styles,updated_at&id=eq.${encodeURIComponent(s.id)}`))[0];
    if (!cur) continue;
    if (cur.updated_at !== s.updatedAfter) { kept.push(`${s.id}: edited since, its styles are left as they are now`); continue; }
    await rest('PATCH', `swatches?id=eq.${encodeURIComponent(s.id)}`, { styles: s.before });
  }
  for (const f of [...m.fabrics].reverse()) {
    const left = await rest('GET', `swatches?select=id&fabric_id=eq.${encodeURIComponent(f.id)}&limit=1`);
    if (left.length) { kept.push(`price group ${f.id}: still has colors (left)`); continue; }
    await rest('DELETE', `fabrics?id=eq.${encodeURIComponent(f.id)}`);
  }
  for (const pl of m.productLines || []) await rest('DELETE', `product_lines?id=eq.${pl}`).catch((e) => kept.push(`product line ${pl}: ${e.message}`));
  const keep = new Set(); for (const row of m.swatches) if (kept.some((k) => k.startsWith(`${row.id}:`))) for (const p of [row.image_path, row.thumb_path]) { keep.add(p); for (const d of ['thumb200', 'texflat', 'tex256']) keep.add(p.replace(/^thumb\//, `${d}/`).replace(/\.[^./]+$/, '.webp')); }
  const paths = m.storage.filter((p) => !keep.has(p));
  for (let i = 0; i < paths.length; i += 100) await fetch(`${BASE}/storage/v1/object/swatches`, { method: 'DELETE', headers: HJ, body: JSON.stringify({ prefixes: paths.slice(i, i + 100) }) });
  console.log(`undone: ${removed.length} colors removed, ${m.fabrics.length} price groups checked, ${paths.length} files removed.${kept.length ? `\nleft alone:\n- ${kept.join('\n- ')}` : ''}`);
  process.exit(0);
}

// ---- PLAN (dry run and apply both start here) ----------------------------------------------------------------------------------------------------------------
let target;
try { target = await loadTarget(); }
catch (e) {
  console.error(`Could not read the ${TARGET} project: ${e.message}`);
  if (TARGET === 'staging') console.error('A free Supabase project pauses after a week without use: open the staging project in the dashboard and click Restore project, then run again.');
  process.exit(2);
}
console.log(`${TARGET}: ${target.swatches.length} colors, ${target.fabrics.length} price groups, ${target.links.length} links read.`);
const plan = await buildPlan({ portal, photos, target, analyze, siteBytes, photoBytes, compare });
const { buckets, results, differs } = plan;
// photo evidence for the typo candidates: does the catalog photo of the portal code look like the site's photo of the code it resembles?
for (const t of buckets.typos) {
  const ph = photos.find((p) => p.code.toUpperCase() === t.e.code.toUpperCase() && ({ roller: 'roller', zebra: 'zebra', 'shangri-la': 'shangri-la', cellular: 'cellular', drapery: 'drapery', 'roman-plain': 'roman', butterfly: 'zebra' }[t.e.line]) === p.line);
  if (ph) t.photoBuf = await photoBytes(ph);
  const c = t.cands.find((x) => x.code && target.swatches.find((s) => s.product_line === (t.e.line) && s.supplier_code.toUpperCase() === x.code.toUpperCase()));
  const s = c && target.swatches.find((x) => x.product_line === t.e.line && x.supplier_code.toUpperCase() === c.code.toUpperCase());
  if (ph && s) { const sb = await siteBytes(s); if (sb) { const r = await compare(sb, ph); t.e.photoNote = `catalog photo of ${t.e.code} vs the site photo of ${s.supplier_code} "${s.display_name}": score ${r.score}${r.clear ? ' (clearly different: probably a different color)' : ' (looks the same: probably the same color)'}`; } }
  else if (!ph) t.e.photoNote = 'no catalog photo';
}
const gridList = await rest('GET', 'price_grids?select=grid_key,line_id,scope,systems,variant,lining,source_file,source_sheet,source_title&order=line_id,grid_key').catch(() => []);
const lineSwatchCounts = Object.fromEntries(LINE_ORDER.map((l) => [l, 0]));

// ---- the report ----------------------------------------------------------------------------------------------------------------------------------------------------
const thumbB64 = async (buf, size = 120) => `data:image/jpeg;base64,${(await sharp(buf).rotate().resize(size, size, { fit: 'cover' }).jpeg({ quality: 68 }).toBuffer()).toString('base64')}`;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lineName = (l) => LINE_LABEL[l] || l;
const famLabel = (r) => (r.family ? ` · ${r.family}` : '');
const groupText = (r) => (r.group?.fabricId ? `${target.fabrics.find((f) => f.id === r.group.fabricId)?.collection_name || r.group.fabricId}` : r.group?.holding ? `NEW hidden group: ${r.group.label}` : '(none)');

const byLine = (arr, get = (x) => x.line ?? x.e?.line) => LINE_ORDER.map((l) => [l, arr.filter((x) => get(x) === l)]).filter(([, a]) => a.length);
const allNew = [...buckets.adds, ...buckets.held];
const md = [];
md.push(`# Supplier color update, Dec 2026: dry run on ${TARGET.toUpperCase()}`, '',
  `Generated ${new Date().toISOString()} by \`node scripts/supplier-update.mjs --dry --target ${TARGET}\`. **Nothing was written anywhere.** ${TARGET === 'live' ? 'Live was only READ (colors, price groups, links, product lines, price grid list).' : ''}`, '',
  `Inputs: ${plan.portalRows} portal rows = ${plan.uniqueCodes} unique codes; ${photos.length} catalog photos. The ${TARGET} project holds ${target.swatches.length} colors (${target.swatches.filter((s) => !s.active).length} hidden).`, '');

// summary table
const sum = [];
for (const l of LINE_ORDER) {
  const ex = buckets.existing.filter((x) => x.e.line === l), ty = buckets.typos.filter((x) => x.e.line === l), ad = [...buckets.adds, ...buckets.held].filter((r) => r.line === l);
  if (!(ex.length || ty.length || ad.length)) continue;
  sum.push(`| ${lineName(l)} | ${ex.filter((x) => !x.hidden).length} | ${ex.filter((x) => x.hidden).length} | ${ad.filter((r) => r.photo && !r.hidden).length} | ${ad.filter((r) => r.photo && r.hidden && !r.held).length} | ${ad.filter((r) => !r.photo && !r.held).length} | ${ad.filter((r) => r.held).length} | ${ty.length} |`);
}
md.push('## Summary (colors per line)', '', '| Line | (a) on site, visible | (a) on site, HIDDEN | (b) new with photo, shown | (b) new with photo, hidden for another reason | (c) new, no photo (hidden) | held for your decision | (e) typo candidates (not added) |', '|---|---|---|---|---|---|---|---|', ...sum, '');
md.push(`Dream Curtains B styles to attach to a matching A color: **${buckets.attachB.length}** (${buckets.attachB.filter((b) => b.aLive).length} to a color on the site${buckets.attachB.some((b) => b.aLive && !(b.aLive.styles || []).some((s) => s.code === b.e.code)) ? '' : ', all already attached'}, ${buckets.attachB.filter((b) => b.aNew).length} to a new color).`, '');

// why colors would be hidden
const shownN = buckets.adds.filter((r) => !r.hidden).length, why = {};
for (const r of allNew.filter((x) => x.hidden || x.held)) { const k = r.held ? 'held: plain Roman (your decision)' : r.reasons.some((x) => /needs a price group|no fabric collection|needs collection|no collection yet/.test(x)) ? 'needs a price group / collection (code series the site has not seen)' : r.collection || r.reasons.some((x) => /cellular code outside/.test(x)) ? 'new cellular collection: no price table' : ['woven-wood', 'wood', 'butterfly'].includes(r.line) ? 'line not active yet' : r.conflict ? 'photo and portal name disagree' : 'no catalog photo yet'; why[k] = (why[k] || 0) + 1; }
md.push(`**After --apply ${shownN} of the ${allNew.length} new colors would be visible to customers; the other ${allNew.length - shownN} are added hidden (or held), by the first reason that applies:**`, '', ...Object.entries(why).map(([k, v]) => `- ${k}: ${v}`), `- (for reference, new colors with no catalog photo at all, whatever else applies: ${allNew.filter((r) => !r.photo).length}; with a photo: ${allNew.filter((r) => r.photo).length})`, '');
const hiddenOnSite = target.swatches.filter((s) => !s.active);
md.push(`Hidden colors that already exist in the ${TARGET} database: **${hiddenOnSite.length}** (${hiddenOnSite.map((s) => `${s.supplier_code} "${s.display_name}" in ${s.product_line}`).join('; ') || 'none'}). None of the portal codes is on the site as a hidden color; the only possible link is a typo candidate in (e).`, '');
// decisions
md.push('## What I need from you', '');
const decisions = [];
const plainRoman = buckets.held.length;
decisions.push(`**Plain Roman (portal 29, ${plainRoman} fabrics, XL/YLH/SLH/BLH codes): held, not added.** See "Roman" below: the price table cannot tell me whether plain Roman fabrics price like our Roman line.`);
const missingTables = [...new Set(allNew.filter((r) => r.collection).map((r) => r.collection.label))];
decisions.push(`**Cellular price tables missing for: ${missingTables.join(', ') || 'none'}.** Those colors are planned hidden, each collection in its own hidden price group.`);
decisions.push(`**Price groups:** ${allNew.filter((r) => r.group?.holding && !r.collection && !['woven-wood', 'wood', 'butterfly'].includes(r.line) && !r.held).length} new colors are in code series the site has never seen (or whose series is split across groups), so I did not guess a price group: they are planned hidden in a "needs price group" holder. Colors whose series matches existing colors take that group (basis shown in the lists).`);
decisions.push(`**A new migration (28) is needed for Woven Wood, Venetian wood and Butterfly**: the database only accepts six product lines (\`product_line\` and \`shown_in\` checks on fabrics, swatches, swatch_links), and the admin screens know only those six. \`supabase/migrations/20261204000028_inactive_product_lines.sql\` is written but NOT applied anywhere; those ${allNew.filter((r) => ['woven-wood', 'wood', 'butterfly'].includes(r.line)).length} colors cannot be added before you paste it into the SQL Editor (staging first).`);
decisions.push(`**Butterfly:** the 8 BF codes are offered in the portal under Zebra, Shangri-La and Butterfly with the same names. I placed them once, in Butterfly (hidden), and did not add them to Zebra or Shangri-La: tell me if they should also sell as Zebra or Shangri-La colors (their price groups would then have to be chosen).`);
decisions.push(`**Typo candidates (${buckets.typos.length}):** none added. Their listing in (e) says what I think the real code is.`);
decisions.push(`**Catalog photos that differ from the site's (${differs.length}):** side by side in \`side-by-side.html\`; no photo replaced.`);
md.push(...decisions.map((d, i) => `${i + 1}. ${d}`), '');

// per line sections
for (const l of LINE_ORDER) {
  const ex = buckets.existing.filter((x) => x.e.line === l), ty = buckets.typos.filter((x) => x.e.line === l), ad = buckets.adds.filter((r) => r.line === l), hd = buckets.held.filter((r) => r.line === l);
  if (!(ex.length || ty.length || ad.length || hd.length)) continue;
  md.push(`## ${lineName(l)}`, '');
  md.push(`### a) Already on the site (${ex.length})`, '');
  if (ex.length) {
    const hid = ex.filter((x) => x.hidden);
    md.push(`${ex.length - hid.length} visible, ${hid.length} hidden.${hid.length ? ' **Hidden** (you may want them shown): ' + hid.map((x) => `${x.swatch.supplier_code} "${x.swatch.display_name}" (${x.why.join(', ')})`).join('; ') : ''}`, '');
    md.push(`Visible: ${ex.filter((x) => !x.hidden).map((x) => `${x.e.code}${x.kind === 'style' ? ` (style ${x.style} of ${x.swatch.supplier_code})` : ''}`).join(', ') || 'none'}`, '');
  } else md.push('None.', '');
  const withPhoto = ad.filter((r) => r.photo), noPhoto = ad.filter((r) => !r.photo);
  md.push(`### b) New colors with a catalog photo (${withPhoto.length})`, '');
  if (withPhoto.length) md.push('| Code | Proposed name | Portal name | Color family | Texture | Price group | Status |', '|---|---|---|---|---|---|---|', ...withPhoto.map((r) => `| ${r.code} | **${r.name}** (${r.nameBasis}) | ${r.portalName || ''} | ${r.colorFamily} | ${r.textureType} | ${groupText(r)}${r.group?.basis ? ` (${r.group.basis})` : ''} | ${r.status}${r.reasons.length ? `: ${r.reasons.join('; ')}` : ''}${r.notes.length ? ` · note: ${r.notes.join('; ')}` : ''} |`), '');
  else md.push('None.', '');
  md.push(`### c) New colors WITHOUT a photo (${noPhoto.length}), added hidden until a photo exists`, '');
  if (noPhoto.length) md.push('| Code | Proposed name (provisional) | Portal name | Price group | Reason |', '|---|---|---|---|---|', ...noPhoto.map((r) => `| ${r.code}${r.styleB ? ` (+ B ${r.styleB.join(', ')})` : ''} | ${r.name} (${r.nameBasis}) | ${r.portalName || ''} | ${groupText(r)} | ${r.reasons.join('; ')} |`), '');
  else md.push('None.', '');
  if (hd.length) md.push(`### Held for your decision (${hd.length})`, '', hd.map((r) => `${r.code} → "${r.name}"${r.photo ? '' : ' (no photo)'}`).join(', '), '');
  md.push(`### d) Catalog photo differs clearly from the site photo`, '');
  const dl = differs.filter((d) => ({ roller: 'roller', zebra: 'zebra', 'shangri-la': 'shangri-la', cellular: 'cellular', drapery: 'drapery' }[l]) === d.line);
  md.push(dl.length ? `${dl.length}: ${dl.map((d) => `${d.code} "${d.name}" (score ${d.score}, lightness ${d.dL > 0 ? '+' : ''}${d.dL})`).join('; ')}. Images in \`side-by-side.html\`.` : 'None.', '');
  md.push(`### e) Codes that look like supplier typos (listed, NOT added)`, '');
  if (ty.length) md.push('| Portal code | Portal name | Looks like | Why | Evidence |', '|---|---|---|---|---|', ...ty.map((t) => t.cands.map((c) => `| ${t.e.code} | ${t.e.portalName || '(none)'} | ${c.code ? `${c.code}${c.name ? ` "${c.name}"` : ''} (${c.where}${c.onSiteHidden ? ', hidden' : ''})` : '(no match)'} | ${c.kind}${c.verdict ? ` (${c.verdict})` : ''} | ${t.e.photoNote || ''} |`).join('\n')), '');
  else md.push('None.', '');
}

md.push('## Other findings', '');
if (buckets.noDestination.length) md.push(`- Not placeable: ${buckets.noDestination.map((x) => `${x.e.code} (${x.why})`).join('; ')}`);
if (buckets.photoOnly.length) md.push(`- Catalog photos not used (${buckets.photoOnly.length}): ${buckets.photoOnly.map((p) => `${p.line}/${p.code} (${p.why})`).join('; ')}`);
md.push('', '## Roman (plain): what I found', '',
  `Our Roman line today sells the Drapery-line fabrics (SP codes) in five styles (flat, relax, hobble, ribble, plain fold) with a light-filtering or blackout lining. It prices from ${gridList.filter((g) => g.line_id === 'roman').length} grids, all \`scope = line\` (one grid per system x lining, no price group involved): ${gridList.filter((g) => g.line_id === 'roman').map((g) => `${g.systems.join('+')} / ${g.lining}`).join('; ')}, from \`${[...new Set(gridList.filter((g) => g.line_id === 'roman').map((g) => `${g.source_file} / ${g.source_sheet}`))].join(', ')}\`.`,
  `Plain Roman (portal product 29, ${plainRoman} fabrics) is a separate portal product from Tailored Roman (34/41/42, our SP fabrics). The workbook has no sheet or label that says which of the two it prices, and no per-fabric prices, so **I cannot confirm plain Roman fabrics cost the same**. If they do, they could simply be added to the Roman line; if not, they need their own sheet. Nothing was added for them.`, '');
md.push('## Cellular price tables', '', `The cellular price tables are ${gridList.filter((g) => g.line_id === 'cellular').map((g) => `${g.variant}/${g.lining}`).join(', ')} (from \`cellular.xlsx\`), all \`scope = line\`, with no cell-size label. They price our 38 mm line. Nothing in the workbook says they cover 25 mm, 45 mm, 38HS, ZH38 FS/HK, ZH45 HKD or YWC38 ZX, so I treat all of those as **not covered** and add them hidden: ${missingTables.join(', ')}.`, '');

mkdirSync(OUT, { recursive: true });
const serial = (r) => { const { photoBuf, analysis, ...rest } = r; return { ...rest, analysis: analysis ? { ...analysis } : null, photoFile: r.photo?.photo || null }; };
writeFileSync(join(OUT, 'plan.json'), JSON.stringify({ target: TARGET, at: new Date().toISOString(), counts: { portalRows: plan.portalRows, uniqueCodes: plan.uniqueCodes }, adds: buckets.adds.map(serial), held: buckets.held.map(serial), typos: buckets.typos.map((t) => ({ code: t.e.code, line: t.e.line, name: t.e.portalName, candidates: t.cands })), existing: buckets.existing.map((x) => ({ line: x.e.line, code: x.e.code, hidden: x.hidden, why: x.why, swatch: x.swatch.id })), attachB: buckets.attachB.map((b) => ({ code: b.e.code, aCode: b.aCode, onSite: !!b.aLive, newA: !!b.aNew })), differs: differs.map(({ photo, ...d }) => ({ ...d, photo: photo.photo })), photoOnly: buckets.photoOnly }, null, 1));
writeFileSync(join(OUT, 'report.md'), md.join('\n'));
await (await import('./supplier-update/sheets.mjs')).writeSheets({ OUT, TARGET, plan, target, thumbB64, esc, lineName, groupText, siteBytes, photoBytes, DATA, sharp });
console.log(`report: ${join(OUT, 'report.md')}`);
for (const l of LINE_ORDER) { const a = buckets.adds.filter((r) => r.line === l), h = buckets.held.filter((r) => r.line === l), e = buckets.existing.filter((x) => x.e.line === l), t = buckets.typos.filter((x) => x.e.line === l); if (a.length || h.length || e.length || t.length) console.log(`${lineName(l).padEnd(32)} on site ${String(e.length).padStart(3)} (hidden ${e.filter((x) => x.hidden).length}) | new ${String(a.length).padStart(3)} (with photo ${a.filter((r) => r.photo).length}, shown ${a.filter((r) => !r.hidden).length}) | held ${h.length} | typo candidates ${t.length}`); }
console.log(`photos differing clearly: ${differs.length}; dream B attachments: ${buckets.attachB.length}`);
if (MODE === 'dry') { console.log('dry run, nothing written to the project (add --apply)'); process.exit(0); }

// ---- APPLY (step 2: only after the owner says yes to the dry run) -----------------------------------------------------------------------------------------------
await (await import('./supplier-update/apply.mjs')).apply({ plan, target, TARGET, BASE, KEY, rest, MANIFEST_DIR, has, sharp, decodePhoto, makeTextureWebp, DATA });
