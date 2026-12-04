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
const readAll = async (table, select = '*', order = 'id') => { const out = []; for (let from = 0; ; from += 1000) { const page = await rest('GET', `${table}?select=${select}&order=${order}&limit=1000&offset=${from}`); out.push(...page); if (page.length < 1000) break; } return out; };
const loadTarget = async () => {
  const [swatches, fabrics, links, productLines, grids, gridFabrics] = await Promise.all([readAll('swatches'), readAll('fabrics'), readAll('swatch_links'), readAll('product_lines'),
    readAll('price_grids', 'id,line_id,systems,variant,lining,scope,rows_are,row_axis,col_axis,cost,label,active'), readAll('grid_fabrics', 'grid_id,fabric_id', 'grid_id,fabric_id')]);
  return { swatches, fabrics, links, productLines, grids, gridFabrics };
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
  for (const x of m.renames || []) {                               // the three code fixes
    const cur = (await rest('GET', `swatches?select=id,supplier_code,updated_at&id=eq.${encodeURIComponent(x.id)}`))[0];
    if (!cur) continue;
    if (cur.updated_at !== x.updatedAfter || cur.supplier_code !== x.to) { kept.push(`${x.id}: edited since, its code stays ${cur.supplier_code}`); continue; }
    await rest('PATCH', `swatches?id=eq.${encodeURIComponent(x.id)}`, { supplier_code: x.from });
  }
  for (const x of m.hides || []) {                                  // the colors that were hidden because the order form no longer lists them
    const cur = (await rest('GET', `swatches?select=id,active,updated_at&id=eq.${encodeURIComponent(x.id)}`))[0];
    if (!cur) continue;
    if (cur.updated_at !== x.updatedAfter) { kept.push(`${x.id}: edited since, left as it is now`); continue; }
    await rest('PATCH', `swatches?id=eq.${encodeURIComponent(x.id)}`, { active: true });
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
console.log(`${TARGET}: ${target.swatches.length} colors, ${target.fabrics.length} price groups, ${target.links.length} links, ${target.grids.length} price grids read.`);
const { parseTiers, bare } = await import('./supplier-update/tiers.mjs');
const tiers = parseTiers(readFileSync(join(DATA, 'portal-price-tiers.txt'), 'utf8'));
const plan = await buildPlan({ portal, photos, target, tiers, analyze, siteBytes, photoBytes, compare });
const { buckets, results, differs } = plan;
// photo evidence for the typo candidates: does the catalog photo of the portal code look like the site's photo of the code it resembles?
for (const t of buckets.typos) {
  const ph = photos.find((p) => p.code.toUpperCase() === t.e.code.toUpperCase() && ({ roller: 'roller', zebra: 'zebra', 'shangri-la': 'shangri-la', cellular: 'cellular', drapery: 'drapery', 'roman-plain': 'roman', butterfly: 'zebra' }[t.e.line]) === p.line);
  if (ph) t.photoBuf = await photoBytes(ph);
  const c = t.cands.find((x) => x.code && target.swatches.find((s) => s.product_line === (t.e.line) && s.supplier_code.toUpperCase() === x.code.toUpperCase()));
  const s = c && target.swatches.find((x) => x.product_line === t.e.line && x.supplier_code.toUpperCase() === c.code.toUpperCase());
  if (ph && s) { const sb = await siteBytes(s); if (sb) { const r = await compare(sb, ph); t.e.photoNote = `catalog photo of ${t.e.code} vs the site photo of ${s.supplier_code} "${s.display_name}": score ${r.score}${r.clear ? ' (clearly different: probably a different color)' : ' (looks the same: probably the same color)'}`; } }
  else if (!ph) t.e.photoNote = 'no catalog photo';
  // the portal's price tier is evidence too: the same color is in the same tier as the code it is a typo of
  const pid = t.e.portalProducts[0]?.id, tt = (c0) => (tiers.find((x) => String(x.product) === String(pid) && x.codes.some((y) => bare(y.code) === c0.toUpperCase())));
  if (c) { const a = tt(t.e.code), bb = tt(c.code); if (a && bb) t.e.photoNote = `${t.e.photoNote ? t.e.photoNote + '; ' : ''}price tier of ${t.e.code} ${a === bb ? 'is the same as' : 'differs from'} ${c.code}'s (${a.p36}/${a.p96}${a === bb ? '' : ` vs ${bb.p36}/${bb.p96}`})${a === bb ? '' : ': probably a different color'}`; }
}
const gridList = target.grids.map(({ cost, row_axis, col_axis, ...g }) => g);

// site codes the order form no longer lists (roller, zebra, shangri-la, cellular: the lines the tier file covers completely)
const { cellAlias } = await import('./supplier-update/tiers.mjs');
const onForm = new Set([...tiers.flatMap((t) => t.codes.map((c) => bare(c.code))), ...portal.map((r) => bare(r.code))].flatMap((c) => [c, cellAlias(c)]));
const notOnForm = target.swatches.filter((s) => ['roller', 'zebra', 'shangri-la', 'cellular'].includes(s.product_line) && !onForm.has(plan.renames.find((x) => x.id === s.id)?.to?.toUpperCase() || s.supplier_code.toUpperCase()));
const hideIds = new Set(plan.hides.map((h) => h.id));

// ---- the report ----------------------------------------------------------------------------------------------------------------------------------------------------
const thumbB64 = async (buf, size = 120) => `data:image/jpeg;base64,${(await sharp(buf).rotate().resize(size, size, { fit: 'cover' }).jpeg({ quality: 68 }).toBuffer()).toString('base64')}`;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lineName = (l) => LINE_LABEL[l] || l;
const groupText = (r) => (r.group?.fabricId ? `${target.fabrics.find((f) => f.id === r.group.fabricId)?.collection_name || r.group.fabricId}` : r.group?.holding ? `NEW hidden group: ${r.group.label}` : '(none)');
const allNew = buckets.adds;
const md = [];
const shown = (l) => allNew.filter((r) => r.line === l && !r.hidden), hiddenOf = (l) => allNew.filter((r) => r.line === l && r.hidden);
md.push(`# Supplier color update, Dec 2026: dry run on ${TARGET.toUpperCase()} (round 2, with your answers)`, '',
  `Generated ${new Date().toISOString()} by \`node scripts/supplier-update.mjs --dry --target ${TARGET}\`. **Nothing was written anywhere.** ${TARGET === 'live' ? 'Live was only READ.' : ''}`, '',
  `Inputs: ${plan.portalRows} portal rows = ${plan.uniqueCodes} unique codes; ${photos.length} catalog photos; ${tiers.length} portal price tiers. The ${TARGET} project holds ${target.swatches.length} colors (${target.swatches.filter((s) => !s.active).length} hidden).`, '');

// 1. headline: visible per line
md.push('## 1. How many colors become visible, per line', '', '| Line | New colors | Visible after apply | Hidden: needs price sheet | Hidden: no photo | Hidden: other | Code fixes (existing) |', '|---|---|---|---|---|---|---|');
let totNew = 0, totVis = 0;
for (const l of LINE_ORDER) {
  const ad = allNew.filter((r) => r.line === l); if (!ad.length && !plan.renames.some((x) => x.line === l && !x.missing)) continue;
  const vis = ad.filter((r) => !r.hidden), sheet = ad.filter((r) => r.hidden && r.needsSheet.length), nophoto = ad.filter((r) => r.hidden && !r.needsSheet.length && !r.photo), other = ad.filter((r) => r.hidden && !r.needsSheet.length && r.photo);
  totNew += ad.length; totVis += vis.length;
  md.push(`| ${lineName(l)} | ${ad.length} | **${vis.length}** | ${sheet.length} | ${nophoto.length} | ${other.length} | ${plan.renames.filter((x) => x.line === l && !x.missing).length} |`);
}
md.push(`| **Total** | ${totNew} | **${totVis}** | | | | ${plan.renames.filter((x) => !x.missing).length} |`, '');
md.push(`The 8 BF colors are counted under Shangri-La (visible there); they are also placed hidden in Zebra and in the Butterfly line. Dream Curtains B styles to attach: ${buckets.attachB.length} (${buckets.attachB.filter((b) => b.aLive).length} to colors on the site${buckets.attachB.every((b) => !b.aLive || (b.aLive.styles || []).some((s) => s.code === b.e.code)) ? ', all already attached' : ''}, ${buckets.attachB.filter((b) => b.aNew).length} to new colors).`, '');
const otherHidden = allNew.filter((r) => r.hidden && !r.needsSheet.length && r.photo);
if (otherHidden.length) md.push(`**Hidden for another reason (${otherHidden.length}):** ${otherHidden.map((r) => `${r.code} (${r.reasons.join('; ')})`).join('; ')}`, '');

// 2. code fixes
md.push('## 2. Code fixes on existing colors', '', '| Line | Color | Site code now | Portal code | Result |', '|---|---|---|---|---|', ...plan.renames.map((x) => `| ${lineName(x.line)} | ${x.name ? `"${x.name}"` : ''} | ${x.from} | ${x.to} | ${x.missing ? '**not found on the site, nothing to rename**' : x.clash ? `**blocked: ${x.to} already exists (${x.clash})**` : 'rename; id, name, photo, price group and history unchanged'} |`), '',
  'Orders and carts: the cart and saved orders point at the color\'s **id**, which does not change, and the order email reads the **current** supplier code from the catalog when the order is sent, so a new order carries the new code and old saved orders keep what they sent. (Checked against the code in `api/quote.js` and `src/data/catalogApi.js`; staging is tested after apply.)', '');
md.push('### Hidden because they are not on the supplier order form any more (not deleted)', '', '| Line | Code | Name | State now | Result |', '|---|---|---|---|---|', ...plan.hides.map((h) => `| ${lineName(h.line)} | ${h.code} | ${h.name ? `"${h.name}"` : ''} | ${h.missing ? 'not found' : h.alreadyHidden ? 'already hidden' : 'visible'} | ${h.missing ? '**not found on the site**' : h.alreadyHidden ? 'nothing to do' : 'will be hidden'} |`), '');
const extraGone = notOnForm.filter((s) => !hideIds.has(s.id));
md.push(`Cross-check: the site colors in Roller, Zebra, Shangri-La and Cellular whose code is on neither the portal list nor the price tiers: **${notOnForm.length}**${extraGone.length ? `; besides the five above: ${extraGone.map((s) => `${s.supplier_code} "${s.display_name}" (${s.product_line}, ${s.active ? 'visible' : 'hidden'})`).join('; ')}. I did NOT touch those.` : ' (exactly the five above).'}`, '');

// 3. needs price sheet
const sheetRows = [];
for (const r of allNew) for (const n of r.needsSheet) sheetRows.push({ line: n.line, product: n.product, tier: n.tier || 'not on the price list', note: n.note, code: r.code, name: r.name });
const sheetGroups = new Map(); for (const x of sheetRows) { const k = `${x.line}|${x.product}|${x.tier}`; const a = sheetGroups.get(k) || { ...x, codes: [] }; a.codes.push(x.code); sheetGroups.set(k, a); }
md.push('## 3. Needs a price sheet (colors hidden because no color on the site shares their price tier)', '', `${[...new Set(sheetRows.map((x) => x.code))].length} colors (a BF color appears once for Zebra and once for Butterfly).`, '', '| Line | Portal product | Tier (36x48 / 96x96) | Colors | Codes |', '|---|---|---|---|---|', ...[...sheetGroups.values()].sort((a, b) => LINE_ORDER.indexOf(a.line) - LINE_ORDER.indexOf(b.line)).map((g) => `| ${lineName(g.line)} | ${g.product} | ${g.tier} | ${g.codes.length} | ${g.codes.join(', ')} |`), '');

// 4. tier check
md.push('## 4. Check: do our price groups order the same way as the portal tiers?', '', 'For every tier, the price groups of its starred colors and what **our supplier grid** costs for them at 36x48 and 96x96 (cost, not the portal price: only the order is compared).', '');
for (const pr of plan.tierCheck) {
  md.push(`**${pr.label}** (portal ${pr.product})`, '', '| Portal tier | Colors on site | New | Our price group(s): grid cost 36x48 / 96x96 |', '|---|---|---|---|', ...pr.rows.map((r) => `| ${r.p36 ?? '-'} / ${r.p96 ?? '-'} | ${r.onSite} | ${r.newCount} | ${r.groups.length ? r.groups.map((g) => `${g.name} ${g.c36?.toFixed(2) ?? '-'} / ${g.c96?.toFixed(2) ?? '-'}`).join('; ') : '(none)'} |`), '', pr.flips.length ? `Order differs: ${[...new Set(pr.flips)].join('; ')}` : 'Same order as the portal tiers.', '');
}

// 5. open questions
md.push('## 5. Still open', '');
const openTypos = buckets.typos;
md.push(`- **Typo candidates you have not ruled on (${openTypos.length}, not added):** ${openTypos.map((t) => `${t.e.code} (${t.cands.filter((c) => c.code).map((c) => c.code).join('/') || 'no match'}${t.e.photoNote ? `; ${t.e.photoNote}` : ''})`).join('; ')}`);
md.push(`- **Skipped by your rulings (${buckets.skipped.length}):** ${buckets.skipped.map((x) => `${x.e.code}`).join(', ')}`);
const partial = allNew.filter((r) => r.line === 'cellular' && r.reasons.some((x) => /not offered as/.test(x)));
if (partial.length) md.push(`- **Cellular colors the portal offers only as standard (not top-down/bottom-up or day & night), hidden:** ${partial.length}: ${partial.map((r) => r.code).join(', ')}. Our Cellular line sells all three systems, so I did not show them.`);
md.push(`- **Catalog photos that differ from the site's (${differs.length}):** \`side-by-side.html\`; none replaced.`);
md.push(`- **Migration 29** (Woven Wood, Venetian wood, Butterfly lines) is not applied on ${TARGET}: ${allNew.filter((r) => ['woven-wood', 'wood', 'butterfly'].includes(r.line)).length} colors in those lines (and the BF placement in Butterfly) wait for it. Paste \`supabase/migrations/20261204000029_inactive_product_lines.sql\` into the SQL Editor (staging first).`, '');

// per line sections
for (const l of LINE_ORDER) {
  const ex = buckets.existing.filter((x) => x.e.line === l), ty = buckets.typos.filter((x) => x.e.line === l), ad = buckets.adds.filter((r) => r.line === l);
  if (!(ex.length || ty.length || ad.length)) continue;
  md.push(`## ${lineName(l)}`, '');
  md.push(`### a) Already on the site (${ex.length})`, '');
  if (ex.length) {
    const hid = ex.filter((x) => x.hidden);
    md.push(`${ex.length - hid.length} visible, ${hid.length} hidden.${hid.length ? ' **Hidden** (you may want them shown): ' + hid.map((x) => `${x.swatch.supplier_code} "${x.swatch.display_name}" (${x.why.join(', ')})`).join('; ') : ''}`, '');
    md.push(`Visible: ${ex.filter((x) => !x.hidden).map((x) => `${x.e.code}${x.kind === 'style' ? ` (style ${x.style} of ${x.swatch.supplier_code})` : ''}${x.swatch.renamedFrom ? ` (was ${x.swatch.renamedFrom})` : ''}`).join(', ') || 'none'}`, '');
  } else md.push('None.', '');
  const withPhoto = ad.filter((r) => r.photo), noPhoto = ad.filter((r) => !r.photo);
  md.push(`### b) New colors with a catalog photo (${withPhoto.length})`, '');
  if (withPhoto.length) md.push('| Code | Proposed name | Portal name | Color family | Texture | Price group | Status |', '|---|---|---|---|---|---|---|', ...withPhoto.map((r) => `| ${r.code}${r.alsoIn.length ? ` (also hidden in ${r.alsoIn.map((a) => lineName(a.line)).join(', ')})` : ''} | **${r.name}** (${r.nameBasis}) | ${r.portalName || ''} | ${r.colorFamily} | ${r.textureType} | ${groupText(r)}${r.group?.basis ? ` (${r.group.basis})` : ''} | ${r.status}${r.reasons.length ? `: ${r.reasons.join('; ')}` : ''}${r.notes.length ? ` · note: ${r.notes.join('; ')}` : ''} |`), '');
  else md.push('None.', '');
  md.push(`### c) New colors WITHOUT a photo (${noPhoto.length}), added hidden until a photo exists`, '');
  if (noPhoto.length) md.push('| Code | Proposed name (provisional) | Portal name | Price group | Reason |', '|---|---|---|---|---|', ...noPhoto.map((r) => `| ${r.code}${r.styleB ? ` (+ B ${r.styleB.join(', ')})` : ''} | ${r.name} (${r.nameBasis}) | ${r.portalName || ''} | ${groupText(r)} | ${r.reasons.join('; ')} |`), '');
  else md.push('None.', '');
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
md.push('', '## Roman (plain)', '', `Plain Roman (portal product 29, ${allNew.filter((r) => r.line === 'roman-plain').length} fabrics) is added **hidden**, in the Roman line only, in a hidden holder price group, and is on the needs-price-sheet list: its portal price (about 52 to 75 at 36x48) is far below the tailored Roman tiers (106 and up), so it must not be priced from the tailored grids.`, '');

mkdirSync(OUT, { recursive: true });
const serial = (r) => { const { photoBuf, analysis, ...rest } = r; return { ...rest, analysis: analysis ? { ...analysis } : null, photoFile: r.photo?.photo || null }; };
writeFileSync(join(OUT, 'plan.json'), JSON.stringify({ target: TARGET, at: new Date().toISOString(), counts: { portalRows: plan.portalRows, uniqueCodes: plan.uniqueCodes }, adds: buckets.adds.map(serial), skipped: buckets.skipped.map((x) => ({ code: x.e.code, line: x.e.line, why: x.why })), renames: plan.renames, hides: plan.hides, tierCheck: plan.tierCheck, typos: buckets.typos.map((t) => ({ code: t.e.code, line: t.e.line, name: t.e.portalName, candidates: t.cands })), existing: buckets.existing.map((x) => ({ line: x.e.line, code: x.e.code, hidden: x.hidden, why: x.why, swatch: x.swatch.id })), attachB: buckets.attachB.map((b) => ({ code: b.e.code, aCode: b.aCode, onSite: !!b.aLive, newA: !!b.aNew })), differs: differs.map(({ photo, ...d }) => ({ ...d, photo: photo.photo })), photoOnly: buckets.photoOnly }, null, 1));
writeFileSync(join(OUT, 'report.md'), md.join('\n'));
await (await import('./supplier-update/sheets.mjs')).writeSheets({ OUT, TARGET, plan, target, thumbB64, esc, lineName, groupText, siteBytes, photoBytes, DATA, sharp });
console.log(`report: ${join(OUT, 'report.md')}`);
for (const l of LINE_ORDER) { const a = buckets.adds.filter((r) => r.line === l), e = buckets.existing.filter((x) => x.e.line === l), t = buckets.typos.filter((x) => x.e.line === l); if (a.length || e.length || t.length) console.log(`${lineName(l).padEnd(32)} on site ${String(e.length).padStart(3)} (hidden ${e.filter((x) => x.hidden).length}) | new ${String(a.length).padStart(3)} (with photo ${a.filter((r) => r.photo).length}, shown ${a.filter((r) => !r.hidden).length}) | typo candidates ${t.length}`); }
console.log(`photos differing clearly: ${differs.length}; dream B attachments: ${buckets.attachB.length}`);
if (MODE === 'dry') { console.log('dry run, nothing written to the project (add --apply)'); process.exit(0); }

// ---- APPLY (step 2: only after the owner says yes to the dry run) -----------------------------------------------------------------------------------------------
await (await import('./supplier-update/apply.mjs')).apply({ plan, target, TARGET, BASE, KEY, rest, MANIFEST_DIR, has, sharp, decodePhoto, makeTextureWebp, DATA });
