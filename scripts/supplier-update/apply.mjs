// --apply of scripts/supplier-update.mjs: writes what the dry run planned. Only INSERTS new rows and new files, plus the owner's code fixes (supplier_code of three colors) and hiding
// five colors (active = false); a color that exists is never changed otherwise (a Dream B style is added to an A color only when it has none), and no photo is replaced. A manifest of every row and file is written FIRST and kept up to date after each step, so --undo works even after a crash.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
const { LINE_ORDER } = await import('./plan.mjs');

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'color';
const rand = () => randomBytes(5).toString('hex');
const NEW_LINES = ['woven-wood', 'wood', 'butterfly'];
const SHOWN_IN = { roller: ['roller'], zebra: ['zebra'], 'shangri-la': ['shangri-la'], cellular: ['cellular'], drapery: ['roman', 'drapery'], 'dream-curtains': ['dream-curtains'], 'woven-wood': ['woven-wood'], wood: ['wood'], butterfly: ['butterfly'] };
export const swatchId = (line, family, code) => (line === 'roller' || line === 'cellular' ? `${line}:${family}:${code}` : `${line}:${code}`);

export async function apply({ plan, target, TARGET, BASE, KEY, rest, MANIFEST_DIR, has, sharp, decodePhoto, makeTextureWebp, DATA }) {
  if (TARGET === 'live' && !has('--confirm-live')) { console.error('STOP: --apply on live needs --confirm-live (only after the owner approved the dry run and staging was checked).'); process.exit(1); }
  const todo = plan.buckets.adds;
  const migrated = target.productLines.some((l) => l.id === 'butterfly');
  const skipped = todo.filter((r) => NEW_LINES.includes(r.line) && !migrated);
  if (skipped.length) console.warn(`migration 29 is not applied on ${TARGET}: ${skipped.length} colors in Woven Wood / Venetian / Butterfly are skipped (apply supabase/migrations/20261204000029_inactive_product_lines.sql first, then run this again; it only adds what is still missing).`);
  const hasTex = target.swatches.some((s) => 'texture_type' in s);
  const at = new Date().toISOString(), file = join(MANIFEST_DIR, `supplier-update-${TARGET}-${at.replace(/[:.]/g, '-')}.json`);
  const manifest = { kind: 'supplier-update', base: BASE, target: TARGET, at, swatches: [], fabrics: [], styleEdits: [], renames: [], hides: [], links: [], storage: [], productLines: [] };
  mkdirSync(MANIFEST_DIR, { recursive: true });
  const save = () => writeFileSync(file, JSON.stringify(manifest, null, 1));
  save();

  const headers = { apikey: KEY, Authorization: `Bearer ${KEY}` };
  const upload = async (path, buf, type) => {
    const r = await fetch(`${BASE}/storage/v1/object/swatches/${path.split('/').map(encodeURIComponent).join('/')}`, { method: 'POST', headers: { ...headers, 'Content-Type': type, 'Cache-Control': 'max-age=86400', 'x-upsert': 'false' }, body: buf });
    if (!r.ok) throw new Error(`upload ${path}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    manifest.storage.push(path); save();
  };
  // the same five files the admin upload makes (src/admin/lib/images.js): full 1000 px JPEG, 320 px thumb, 200 px tile, texflat (what the site reads) and tex256 (the older name)
  const uploadPhoto = async (line, code, buf) => {
    const name = `${slug(code)}-${rand()}`, img = `full/${line}/${name}.jpg`, thumb = `thumb/${line}/${name}.webp`;
    const full = await sharp(buf).rotate().flatten({ background: '#fff' }).resize({ width: 1000, height: 1000, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer();
    const th = await sharp(buf).rotate().resize(320, 320, { fit: 'cover', position: 'centre' }).flatten({ background: '#fff' }).webp({ quality: 62 }).toBuffer();
    const tile = await sharp(buf).rotate().resize(200, 200, { fit: 'cover', position: 'centre' }).flatten({ background: '#fff' }).webp({ quality: 60 }).toBuffer();
    const tex = (await makeTextureWebp(buf)).webp;
    await upload(img, full, 'image/jpeg'); await upload(thumb, th, 'image/webp');
    await upload(thumb.replace(/^thumb\//, 'thumb200/'), tile, 'image/webp');
    await upload(thumb.replace(/^thumb\//, 'texflat/'), tex, 'image/webp'); await upload(thumb.replace(/^thumb\//, 'tex256/'), tex, 'image/webp');
    return { image_path: img, thumb_path: thumb };
  };

  // 0. the owner's code fixes and the colors that leave the order form (each guarded by the updated_at the dry run read: a color edited since is left alone)
  for (const x of plan.renames) {
    if (x.missing || x.clash) { console.warn(`rename ${x.from} -> ${x.to}: ${x.missing ? 'color not found' : `${x.to} already exists`}, skipped`); continue; }
    const cur = (await rest('GET', `swatches?select=id,supplier_code,updated_at&id=eq.${encodeURIComponent(x.id)}`))[0];
    if (!cur || cur.supplier_code === x.to) { if (cur) console.log(`rename ${x.from}: already ${x.to}`); continue; }
    const [made] = await rest('PATCH', `swatches?id=eq.${encodeURIComponent(x.id)}&updated_at=eq.${encodeURIComponent(cur.updated_at)}`, { supplier_code: x.to });
    if (!made) { console.warn(`rename ${x.from}: edited meanwhile, skipped`); continue; }
    manifest.renames.push({ id: x.id, from: x.from, to: x.to, updatedAfter: made.updated_at }); save();
  }
  for (const h of plan.hides) {
    if (h.missing || h.alreadyHidden) continue;
    const cur = (await rest('GET', `swatches?select=id,active,updated_at&id=eq.${encodeURIComponent(h.id)}`))[0];
    if (!cur || !cur.active) continue;
    const [made] = await rest('PATCH', `swatches?id=eq.${encodeURIComponent(h.id)}&updated_at=eq.${encodeURIComponent(cur.updated_at)}`, { active: false });
    if (!made) { console.warn(`hide ${h.code}: edited meanwhile, skipped`); continue; }
    manifest.hides.push({ id: h.id, code: h.code, updatedAfter: made.updated_at }); save();
  }

  // 1. the price groups that do not exist yet (inactive: nothing shows through them)
  const fabrics = new Map(target.fabrics.map((f) => [f.id, f]));
  const wanted = new Map();                                                              // holding key -> { label, line, family, shownIn }
  const want = (key, label, line, family) => { if (!wanted.has(key)) wanted.set(key, { label, line: line === 'roman-plain' ? 'drapery' : line, family: line === 'roller' ? family : null, shownIn: line === 'roman-plain' ? ['roman'] : SHOWN_IN[line], key }); };
  for (const r of todo.filter((x) => !skipped.includes(x))) {
    if (r.group?.holding) want(r.group.holding, r.group.label, r.line, r.family);
    for (const a of r.alsoIn || []) if (a.line !== 'butterfly' || migrated) want(a.holding, a.label, a.line, null);
  }
  const holderId = new Map();
  for (const [key, h] of wanted) {
    const id = `${h.line}:${h.family || '-'}:supplier-update-2026-12-${slug(key)}`;
    if (!fabrics.has(id)) {
      const sort = Math.max(-1, ...[...fabrics.values()].filter((f) => f.product_line === h.line).map((f) => f.sort_order)) + 1;
      const row = { id, product_line: h.line, shown_in: h.shownIn, family: h.family, collection_name: `${h.label} · supplier update 2026-12`, active: false, sort_order: sort, extra_specs: { note: 'Created by the Dec 2026 supplier update: a holder until the price sheet or the right price group is available. Hidden on purpose.' } };
      const [made] = await rest('POST', 'fabrics', row); fabrics.set(id, made); manifest.fabrics.push({ id }); save();
    }
    holderId.set(key, id);
  }
  const fabricFor = (r) => (r.group.holding ? holderId.get(r.group.holding) : r.group.fabricId);

  // 2. the colors
  const sortBy = new Map();
  const nextSort = (line) => { if (!sortBy.has(line)) sortBy.set(line, Math.max(-1, ...target.swatches.filter((s) => s.product_line === line).map((s) => s.sort_order))); sortBy.set(line, sortBy.get(line) + 1); return sortBy.get(line); };
  let added = 0, linked = 0;
  const order = (a, b) => LINE_ORDER.indexOf(a.line) - LINE_ORDER.indexOf(b.line);
  for (const r of todo.filter((x) => !skipped.includes(x)).sort(order)) {
    const fabric = fabrics.get(fabricFor(r));
    const line = fabric.product_line, id = swatchId(line, r.family, r.code);
    if (target.swatches.some((s) => s.id === id)) {
      // already there (a rerun): still make sure its other placements exist (the BF colors need Butterfly once migration 29 is in)
      for (const a of r.alsoIn || []) {
        if (a.line === 'butterfly' && !migrated) continue;
        const have = await rest('GET', `swatch_links?select=id&swatch_id=eq.${encodeURIComponent(id)}&product_line=eq.${a.line}`);
        if (have.length) continue;
        const [lk] = await rest('POST', 'swatch_links', { swatch_id: id, fabric_id: holderId.get(a.holding), sort_order: 0, active: false, family: null });
        manifest.links.push({ id: lk.id, swatch_id: id, line: a.line }); save(); linked++;
      }
      continue;
    }
    let paths = { image_path: '', thumb_path: '' };                                              // a color with no photo yet: empty paths (the admin shows no picture; the site hides it)
    if (r.photo) paths = await uploadPhoto(line, r.code, readFileSync(join(DATA, r.photo.photo)));
    const styles = line === 'dream-curtains' ? [{ code: r.code, style: 'A', ...paths }, ...(r.styleB || []).map((c) => ({ code: c, style: 'B', ...paths }))] : null;
    const row = { id, fabric_id: fabric.id, product_line: line, shown_in: r.shownIn || fabric.shown_in, family: r.family || null, display_name: r.name, supplier_code: r.code, supplier_color_name: r.portalName || null, color_family: r.colorFamily,
      image_path: paths.image_path, thumb_path: paths.thumb_path, image_kind: 'swatch', styles, active: !r.hidden, sort_order: nextSort(line), extra_cost: 0,
      ...(hasTex ? { texture_type: r.textureType || null, texture_source: null } : {}) };
    const [made] = await rest('POST', 'swatches', row);
    manifest.swatches.push({ id, updated_at: made.updated_at, image_path: paths.image_path, thumb_path: paths.thumb_path }); save(); added++;
    // placements in other lines (the BF colors: hidden in Zebra and in the Butterfly line)
    for (const a of r.alsoIn || []) {
      if (a.line === 'butterfly' && !migrated) continue;
      const [lk] = await rest('POST', 'swatch_links', { swatch_id: id, fabric_id: holderId.get(a.holding), sort_order: 0, active: false, family: null });
      manifest.links.push({ id: lk.id, swatch_id: id, line: a.line }); save(); linked++;
    }
    process.stdout.write(`\r${added}/${todo.length - skipped.length} colors`);
  }
  // 3. Dream B styles of colors that were already on the site and have none yet
  for (const b of plan.buckets.attachB.filter((x) => x.aLive)) {
    const a = b.aLive, styles = a.styles || [];
    if (styles.some((s) => s.code === b.e.code)) continue;
    const after = styles.length ? [...styles, { code: b.e.code, style: 'B', image_path: a.image_path, thumb_path: a.thumb_path }] : [{ code: a.supplier_code, style: 'A', image_path: a.image_path, thumb_path: a.thumb_path }, { code: b.e.code, style: 'B', image_path: a.image_path, thumb_path: a.thumb_path }];
    const [made] = await rest('PATCH', `swatches?id=eq.${encodeURIComponent(a.id)}&updated_at=eq.${encodeURIComponent(a.updated_at)}`, { styles: after });
    if (!made) { console.warn(`skip B style of ${a.id}: edited meanwhile`); continue; }
    manifest.styleEdits.push({ id: a.id, before: a.styles, updatedAfter: made.updated_at }); save();
  }
  console.log(`\napplied to ${TARGET}: ${added} colors, ${linked} extra placements, ${manifest.renames.length} code fixes, ${manifest.hides.length} colors hidden, ${manifest.fabrics.length} new price groups, ${manifest.storage.length} files, ${manifest.styleEdits.length} Dream B styles.\nmanifest: ${file}\nto undo:  node scripts/supplier-update.mjs --undo ${file} --target ${TARGET}${TARGET === 'live' ? ' --confirm-live' : ''}`);
  console.log('the catalog edge cache expires on its own within 60 s (the purge endpoint needs an admin sign-in token, which a script does not have).');
}
