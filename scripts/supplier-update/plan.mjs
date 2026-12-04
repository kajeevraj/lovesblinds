// The Dec 2026 supplier update, planned (no I/O besides the callbacks it is given): which portal codes are already on the site, which are new and where they go,
// which look like supplier typos, which catalog photos differ from the site's, and what every new color is called.
//   buildPlan({ portal, photos, target, analyze, photoBytes, siteBytes, compare }) -> plan
// `target` = { swatches, fabrics, links, productLines }  (every row, hidden ones too: read with the service role, READ-ONLY).
import { familyFromName } from '../../src/data/colorFamilyList.js';
import { tidyPortalName, judgePortalName, nameFromPhoto, hintFromPortalName, disambiguate, wordsOf } from './names.mjs';
import { RENAMES, HIDE, SKIP, REAL_COLORS } from './decisions.mjs';
import { bare, tiersByCode, inRange, cellAlias, up as upc } from './tiers.mjs';
import { PRODUCT_SCOPE, fabricCost, verifyTiers } from './tier-check.mjs';

export const norm = (c) => String(c).trim();
const up = (c) => norm(c).toUpperCase();

// ------------------------------------------------------------------------------------------------------------------------------------------------------------
// where a portal row goes
export const PORTAL_PRODUCT = {
  19: { line: 'roller', family: 'solar', label: 'Solar' }, 20: { line: 'roller', family: 'blackout', label: 'Blackout' }, 21: { line: 'roller', family: 'screen-view', label: 'Screen View' },
  22: { line: 'zebra', label: 'Zebra' }, 26: { line: 'cellular', label: 'Cellular' }, 29: { line: 'roman-plain', label: 'Roman (plain)' }, 30: { line: 'shangri-la', label: 'Shangri-La' },
  32: { line: 'woven-wood', label: 'Woven Wood' }, 33: { line: 'dream-curtains', label: 'Dream Curtain' }, 34: { line: 'drapery', label: 'Tailored Roman' }, 39: { line: 'wood', label: 'Venetian (wood)' },
  40: { line: 'butterfly', label: 'Butterfly' }, drapery: { line: 'drapery', label: 'Drapery' },
};
export const LINE_LABEL = { roller: 'Roller', zebra: 'Zebra', 'shangri-la': 'Shangri-La', cellular: 'Cellular', drapery: 'Drapery & Tailored Roman', 'dream-curtains': 'Dream Curtains',
  'roman-plain': 'Roman (plain)', 'woven-wood': 'Woven Wood (inactive line)', wood: 'Venetian wood (inactive line)', butterfly: 'Butterfly (inactive line)' };
export const LINE_ORDER = ['roller', 'zebra', 'shangri-la', 'cellular', 'drapery', 'dream-curtains', 'roman-plain', 'woven-wood', 'wood', 'butterfly'];
const INACTIVE_NEW_LINES = ['woven-wood', 'wood', 'butterfly'];
// which catalog-photo line a destination reads from
const PHOTO_LINE = { roller: 'roller', zebra: 'zebra', 'shangri-la': 'shangri-la', cellular: 'cellular', 'roman-plain': 'roman', drapery: 'drapery', butterfly: 'zebra' };

// the new cellular collections: not our 38 mm line. The price tables (cellular.xlsx: standard / top-down-bottom-up / day-night x light-filtering / blackout) are not labelled by cell size
export const CELL_COLLECTIONS = [
  { id: '25mm', label: '25 mm cells', re: /^(YHC25|YRC25)/ }, { id: '45mm', label: '45 mm cells', re: /^(YRC45|45HS)/ }, { id: '38hs', label: '38HS', re: /^38HS/ },
  { id: 'zh38fs', label: 'ZH38 FS', re: /^ZH38FS/ }, { id: 'zh38hk', label: 'ZH38 HK', re: /^ZH38HK/ }, { id: 'zh45hkd', label: 'ZH45 HKD', re: /^ZH45HKD/ }, { id: 'ywc38zx', label: 'YWC38 ZX', re: /^YWC38ZX/ },
];
const cellFamilyOf = (code, prefix) => (prefix === 'BO' || /(LB\d|HSLB|FSB\d|HKB\d|HKDB\d|ZXB\d)/.test(code) ? 'blackout' : 'light-filtering');

// ------------------------------------------------------------------------------------------------------------------------------------------------------------
// typo rules
const key = (c) => up(c).replace(/[^A-Z0-9]/g, '');
const collapse = (s) => s.replace(/(.)\1+/g, '$1');
const transposed = (a, b) => { if (a.length !== b.length) return false; const d = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d.push(i); return d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]; };
const dropOne = (long, short, only) => { if (long.length !== short.length + 1) return false; for (let i = 0; i < long.length; i++) if ((!only || only.includes(long[i])) && long.slice(0, i) + long.slice(i + 1) === short) return true; return false; };
const oneSubstitution = (a, b) => { if (a.length !== b.length) return false; let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && ++n > 1) return false; return n === 1; };
// how two codes (already upper-case, punctuation removed) can be a typo of each other, or null
export function typoKind(a, b) {
  if (a === b) return null;
  if (transposed(a, b)) return 'two characters swapped';
  if (dropOne(a, b, '0') || dropOne(b, a, '0')) return 'a zero missing or extra';
  if (a.length !== b.length && Math.abs(a.length - b.length) <= 2 && collapse(a) === collapse(b)) return 'a repeated digit missing or extra';
  return null;
}

// ------------------------------------------------------------------------------------------------------------------------------------------------------------
const COMPAT = { 'White': ['White', 'Cream/Ivory', 'Beige/Tan', 'Gray'], 'Cream/Ivory': ['Cream/Ivory', 'White', 'Beige/Tan'], 'Beige/Tan': ['Beige/Tan', 'Cream/Ivory', 'White', 'Brown', 'Gray'],
  'Gray': ['Gray', 'White', 'Charcoal/Black', 'Beige/Tan'], 'Charcoal/Black': ['Charcoal/Black', 'Gray', 'Brown'], 'Brown': ['Brown', 'Beige/Tan', 'Charcoal/Black'] };
const seriesKey = (code, digits) => { const m = /^([A-Z]+[-A-Z]*?)-?(\d+)/.exec(up(code)); return m ? `${m[1]}${m[2].slice(0, digits)}` : null; };

export async function buildPlan({ portal, photos, target: rawTarget, tiers = [], analyze, siteBytes, photoBytes, compare, log = () => {} }) {
  // the owner's code fixes are applied to a copy first, so everything below sees the portal's code
  const renames = [];
  const swatchesR = rawTarget.swatches.map((s) => {
    const r = RENAMES.find((x) => x.line === s.product_line && upc(x.from) === upc(s.supplier_code)); if (!r) return s;
    const clash = rawTarget.swatches.find((o) => o.product_line === s.product_line && upc(o.supplier_code) === upc(r.to));
    renames.push({ id: s.id, line: s.product_line, name: s.display_name, from: s.supplier_code, to: r.to, updatedAt: s.updated_at, clash: clash ? clash.id : null });
    return clash ? s : { ...s, supplier_code: r.to, renamedFrom: s.supplier_code };
  });
  for (const r of RENAMES) if (!renames.some((x) => x.line === r.line && upc(x.from) === upc(r.from))) renames.push({ line: r.line, from: r.from, to: r.to, missing: true });
  const hides = HIDE.map((h) => { const s = rawTarget.swatches.find((x) => x.product_line === h.line && upc(x.supplier_code) === upc(h.code)); return { ...h, id: s?.id || null, name: s?.display_name || null, updatedAt: s?.updated_at || null, alreadyHidden: s ? !s.active : null, missing: !s }; });
  const target = { ...rawTarget, swatches: swatchesR };
  const { swatches, fabrics, links, productLines } = target;
  const tierIndex = tiersByCode(tiers);
  const fabricById = new Map(fabrics.map((f) => [f.id, f]));
  const swatchById = new Map(swatches.map((s) => [s.id, s]));
  const collectionWords = fabrics.map((f) => f.collection_name);
  const bad = (name) => collectionWords.some((c) => new RegExp(`\\b${c.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(name.toLowerCase()));
  const photoBy = new Map(); for (const p of photos) photoBy.set(`${p.line}|${up(p.code)}`, p);

  // ---- 1. portal rows -> entries (one per destination line + code)
  const entries = new Map();
  const bfCodes = new Set(portal.filter((r) => r.portal_product === '40').map((r) => up(r.code)));
  for (const r of portal) {
    const base = PORTAL_PRODUCT[r.portal_product]; if (!base) throw new Error(`unknown portal product ${r.portal_product}`);
    let raw = norm(r.code), style = null, prefix = null, m;
    if ((m = /\(([AB])\)$/.exec(raw))) { style = m[1]; raw = raw.replace(/\([AB]\)$/, ''); }
    if ((m = /^(BO|LF)-(.+)$/.exec(raw))) { prefix = m[1]; raw = m[2]; }
    let line = base.line;
    if (bfCodes.has(up(raw)) && ['zebra', 'shangri-la', 'butterfly'].includes(line)) line = 'butterfly';          // the same eight BF codes are offered under Zebra, Shangri-La and Butterfly
    const k = `${line}|${up(raw)}`;
    let e = entries.get(k);
    if (!e) { e = { key: k, line, family: base.family || null, code: raw, style, prefix, portalProducts: [], portalNames: [], refs: [], extras: [], rawCodes: [], notes: [] }; entries.set(k, e); }
    e.portalProducts.push({ id: r.portal_product, label: base.label });
    e.portalNames.push({ product: r.portal_product, name: norm(r.portal_color_name) });
    if (r.supplier_internal_ref) e.refs.push(r.supplier_internal_ref);
    if (r.extra) e.extras.push(r.extra);
    e.rawCodes.push(norm(r.code));
    if (style) e.style = style;
  }
  for (const e of entries.values()) {
    const real = e.portalNames.filter((n) => n.name && !(n.product === 'drapery' && /^gray$/i.test(n.name)));
    e.portalName = (real[0] || e.portalNames.find((n) => n.name) || { name: '' }).name;
    e.alsoOffered = [...new Set(e.portalProducts.map((p) => p.label))];
  }

  // ---- 2. what the site has (every state)
  const onSite = new Map();           // `${line}|${CODE}` -> { swatch, kind: 'own'|'style'|'link', hidden, why }
  const linkBy = new Map(); for (const l of links || []) { const a = linkBy.get(l.swatch_id) || []; a.push(l); linkBy.set(l.swatch_id, a); }
  const hiddenWhy = (s, fabricId) => { const f = fabricById.get(fabricId || s.fabric_id); const w = []; if (!s.active) w.push('color hidden'); if (f && !f.active) w.push(`price group "${f.collection_name}" hidden`); return w; };
  for (const s of swatches) {
    const own = hiddenWhy(s);
    onSite.set(`${s.product_line}|${up(s.supplier_code)}`, { swatch: s, kind: 'own', hidden: own.length > 0, why: own });
    for (const st of s.styles || []) if (st.code) onSite.set(`${s.product_line}|${up(st.code)}`, { swatch: s, kind: 'style', style: st.style, hidden: own.length > 0, why: own });
    for (const l of linkBy.get(s.id) || []) {
      const w = hiddenWhy(s, l.fabric_id); if (!l.active) w.push('placement hidden');
      if (!onSite.has(`${l.product_line}|${up(s.supplier_code)}`)) onSite.set(`${l.product_line}|${up(s.supplier_code)}`, { swatch: s, kind: 'link', hidden: w.length > 0, why: w });
    }
  }
  const siteLine = (line) => (line === 'roman-plain' ? 'drapery' : line);
  const liveCodesIn = (line) => swatches.filter((s) => s.product_line === siteLine(line)).flatMap((s) => [{ code: s.supplier_code, s, style: null }, ...(s.styles || []).filter((x) => x.style === 'B').map((x) => ({ code: x.code, s, style: 'B' }))]);

  const buckets = { existing: [], typos: [], adds: [], skipped: [], attachB: [], noDestination: [], photoOnly: [] };
  const pending = [];
  for (const e of entries.values()) {
    const hit = onSite.get(`${siteLine(e.line)}|${up(e.code)}`) || (e.line === 'butterfly' ? onSite.get(`shangri-la|${up(e.code)}`) : undefined);          // a BF color lives in Shangri-La once added
    if (hit) { buckets.existing.push({ e, ...hit }); continue; }
    const sk = SKIP.find((x) => upc(x.code) === up(e.code));
    if (sk) { buckets.skipped.push({ e, why: sk.why }); continue; }
    pending.push(e);
  }

  // ---- 3. typo candidates (listed, never added)
  const portalByLine = new Map(); for (const e of entries.values()) { const a = portalByLine.get(e.line) || []; a.push(e); portalByLine.set(e.line, a); }
  const expectedShape = { drapery: /^SP26\d{6}$/ };
  const typoOf = (e) => {
    const a = key(e.code), cands = [];
    const tn = (x) => tidyPortalName(x || '').toLowerCase();
    const consider = (c, s, where, kind, extra = {}) => {
      const theirs = s ? (s.supplier_color_name || '') : (extra.name || '');
      const sameName = !!e.portalName && !!theirs && tn(theirs) === tn(e.portalName), unknown = !theirs;
      cands.push({ code: c, name: s?.display_name || extra.name || null, portalNameThere: theirs || null, line: s?.product_line || extra.line || e.line, where, kind, onSiteHidden: s ? !s.active : null, verdict: sameName ? 'same portal name: probably the same color' : unknown ? 'unknown' : 'portal names differ: probably a different color, your call', ...extra });
    };
    for (const l of liveCodesIn(e.line)) { const k = typoKind(a, key(l.code)); if (k) consider(l.code, l.s, 'on the site', k); }
    for (const o of portalByLine.get(e.line) || []) { if (o === e) continue; const k = typoKind(a, key(o.code)); if (k && up(o.code) > up(e.code) && tidyPortalName(o.portalName).toLowerCase() === tidyPortalName(e.portalName).toLowerCase() && e.portalName) consider(o.code, null, 'also in the portal list', k, { name: o.portalName }); }
    // one letter inserted or removed, same portal name as a code we have (YHC38SL11 vs YHC38L11)
    for (const l of liveCodesIn(e.line)) { const b = key(l.code); if ((dropOne(a, b, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') || dropOne(b, a, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')) && tidyPortalName(l.s.supplier_color_name || '').toLowerCase() === tidyPortalName(e.portalName).toLowerCase() && e.portalName) consider(l.code, l.s, 'on the site', 'one letter more or less, same portal name'); }
    // our 38 mm cellular codes all start YHC38; the portal's YRC38 ones are the same series with one letter changed (YRC38L008 listed next to LF-YHC38L008, same name)
    if (e.line === 'cellular' && /^YRC38/.test(a)) { const t = `YHC38${a.slice(5)}`; const hit = liveCodesIn('cellular').find((l) => key(l.code) === t); const inPortal = (portalByLine.get('cellular') || []).find((o) => key(o.code) === t); consider(hit ? hit.code : inPortal ? inPortal.code : t, hit?.s, hit ? 'on the site' : inPortal ? 'also in the portal list' : 'not on the site either', 'one letter of the series differs (all 38 mm cellular codes start YHC38)', { name: inPortal?.portalName }); }
    // the code is missing its year (SP018045 for SP26018045)
    const sp = /^SP(\d{6})$/.exec(a); if (sp) for (const c of [...(portalByLine.get('drapery') || []).map((x) => x.code), ...liveCodesIn('drapery').map((x) => x.code)]) if (key(c) === `SP26${sp[1]}`) consider(c, liveCodesIn('drapery').find((x) => key(x.code) === key(c))?.s, 'on the site or in the portal list', 'the "26" is missing');
    // the series' usual shape (the portal's tailored-Roman codes lose a zero): candidates are the codes made by adding or dropping one digit
    const shape = expectedShape[e.line];
    if (shape && !shape.test(up(e.code))) {
      const pool = [...liveCodesIn('drapery').map((x) => ({ c: x.code, s: x.s })), ...(portalByLine.get('drapery') || []).filter((x) => x !== e && shape.test(up(x.code))).map((x) => ({ c: x.code, s: null, name: x.portalName }))];
      for (const p of pool) if (dropOne(key(p.c), a, '0') || dropOne(a, key(p.c), '0')) if (!cands.some((c) => up(c.code) === up(p.c))) consider(p.c, p.s, p.s ? 'on the site' : 'also in the portal list', 'the code is not the usual 10-character shape (one digit missing or extra)', { name: p.name });
      if (!cands.length) cands.push({ code: null, name: null, line: e.line, where: '', kind: 'malformed: not the usual SP26 + 6 digits shape, and no code on the site is one digit away' });
    }
    // the series' usual length (YS0500007 among YS05xxxx codes): a zero too many and the shorter code is not on the site either
    if (!cands.length) {
      const m = /^([A-Z]+)(\d{2})(\d+)$/.exec(up(e.code));
      if (m && /0{3,}/.test(m[3])) {
        const sib = liveCodesIn(e.line).filter((l) => up(l.code).startsWith(m[1] + m[2]) && /^[A-Z]+\d+$/.test(up(l.code)));
        const lens = sib.map((l) => l.code.length); const L = lens.length >= 2 && lens.every((x) => x === lens[0]) ? lens[0] : null;
        if (L && up(e.code).length === L + 1) { const guess = up(e.code).replace(/0(?=0)/, ''); consider(guess, null, 'not on the site', `usual length is ${L}: a zero too many (siblings: ${sib.slice(0, 3).map((x) => x.code).join(', ')})`, { name: null }); }
      }
    }
    return cands;
  };
  const afterTypo = [];
  for (const e of pending) {
    const c = REAL_COLORS.includes(up(e.code)) ? [] : typoOf(e);
    if (c.length) buckets.typos.push({ e, cands: c }); else afterTypo.push(e);
  }

  // ---- 4. dream B codes attach to the matching A color
  const dreamNew = afterTypo.filter((e) => e.line === 'dream-curtains');
  const bOf = (e) => /^ZDS39(\d{2}-\d+)$/.exec(up(e.code));
  const aCodeOf = (e) => { const m = bOf(e); return m ? `ZDS30${m[1]}` : null; };
  for (const e of dreamNew.filter(bOf)) {
    const aCode = aCodeOf(e), aLive = onSite.get(`dream-curtains|${aCode}`), aNew = dreamNew.find((x) => !bOf(x) && up(x.code) === aCode);
    buckets.attachB.push({ e, aCode, aLive: aLive?.swatch || null, aNew: aNew || null, nameClash: !!(aNew && aNew.portalName && e.portalName && aNew.portalName.toLowerCase() !== e.portalName.toLowerCase()) });
  }
  const toAdd = afterTypo.filter((e) => !(e.line === 'dream-curtains' && bOf(e)));
  for (const b of buckets.attachB) if (!b.aLive && !b.aNew) buckets.noDestination.push({ e: b.e, why: `B style of ${b.aCode}, which is neither on the site nor in the portal list` });

  // ---- 5. new colors: photo, analysis, group, line details
  const used = new Map();            // `${line}|${family?}` -> Set of lower-case names; roller and cellular count every family of the line (the database only needs per family; the owner asked for the line)
  const takenFor = (line) => { const k = line === 'roman-plain' ? 'drapery' : line; if (!used.has(k)) { const set = new Set(); for (const s of swatches) if (s.product_line === k) set.add(s.display_name.toLowerCase()); for (const l of links || []) if (l.product_line === k) { const s = swatchById.get(l.swatch_id); if (s) set.add(s.display_name.toLowerCase()); } used.set(k, set); } return used.get(k); };
  // ---- price tiers: a new color takes the price group of the starred (already on the site) colors in its tier, for the same portal product
  const siteByCode = new Map(); for (const sw of swatches) siteByCode.set(`${sw.product_line}|${upc(sw.supplier_code)}`, sw);
  const tierOf = (productId, code) => (tierIndex.get(bare(code)) || []).find((x) => String(x.product) === String(productId))?.tier || tiers.find((t) => String(t.product) === String(productId) && inRange(t, bare(code))) || null;
  // a starred code of a tier -> the color on the site (the order form spells some cellular codes YRC38 where the site has YHC38)
  const siteFor = (line, code) => siteByCode.get(`${line}|${upc(bare(code))}`) || (line === 'cellular' ? siteByCode.get(`cellular|${cellAlias(upc(bare(code)))}`) : undefined);
  const tierLabel = (t) => (t ? `${t.p36 ?? '-'} / ${t.p96 ?? '-'}` : 'not listed');
  const near = (x, y) => (x == null || y == null ? x === y : Math.abs(x - y) <= 0.01 * Math.max(x, y));
  const seriesScore = (e, fabricId) => { const mem = swatches.filter((sw) => sw.fabric_id === fabricId); for (const [d, pts] of [[3, 3], [2, 2]]) { const k = seriesKey(e.code, d); if (k && mem.some((sw) => seriesKey(sw.supplier_code, d) === k)) return pts; } return 0; };
  // -> { ok: true, fabricId, basis, stars, notes[] } or { ok: false, why, product, tier }
  const tierGroupFor = (productId, e, line) => {
    const sc = PRODUCT_SCOPE[productId], t = tierOf(productId, e.code);
    if (!t) return { ok: false, why: `not in the portal price list for ${sc.label}`, product: sc.label, tier: null };
    const known = t.codes.filter((c) => c.star).map((c) => siteFor(line, c.code)).filter((x) => x && (!sc.family || x.family === sc.family));
    if (!known.length) return { ok: false, why: `no color on the site is in its price tier (${tierLabel(t)} for ${sc.label})`, product: sc.label, tier: t };
    const fabs = [...new Set(known.map((x) => x.fabric_id))];
    const costs = fabs.map((f) => ({ f, ...fabricCost(target, f) })), ref = costs[0];
    if (!costs.every((c) => near(c.c36, ref.c36) && near(c.c96, ref.c96))) return { ok: false, why: `its price tier (${tierLabel(t)}) is split across price groups that price differently (${costs.map((c) => `${fabricById.get(c.f)?.collection_name} ${c.c36?.toFixed(2)}/${c.c96?.toFixed(2)}`).join(', ')})`, product: sc.label, tier: t };
    const pick = fabs.map((f) => ({ f, score: seriesScore(e, f), n: known.filter((x) => x.fabric_id === f).length })).sort((a, b) => b.score - a.score || b.n - a.n)[0];
    const notes = [];
    if (fabs.length > 1) notes.push(`its tier has ${fabs.length} price groups that price the same (${fabs.map((f) => fabricById.get(f)?.collection_name).join(', ')}); "${fabricById.get(pick.f)?.collection_name}" chosen ${pick.score ? 'by code series' : 'as the one with most colors in the tier'}: check the specs shown for it`);
    return { ok: true, fabricId: pick.f, stars: known.length, tier: t, product: sc.label, notes, basis: `price tier ${tierLabel(t)} for ${sc.label}: ${known.length} color${known.length > 1 ? 's' : ''} on the site, price group "${fabricById.get(pick.f)?.collection_name}"` };
  };
  // cellular: one price group for the whole line; the color must sit in a tier WITH colors on the site in every system the portal offers it in
  const cellularCheck = (e, family) => {
    const out = { sheets: [], notExactly: [], notes: [] };
    for (const pid of [26, 27, 28]) {
      const sc = PRODUCT_SCOPE[pid], t = tierOf(pid, e.code);
      if (!t) { if (pid !== 26) out.notExactly.push(sc.label); else out.sheets.push({ product: sc.label, tier: null }); continue; }
      const stars = t.codes.filter((c) => c.star).map((c) => siteFor('cellular', c.code)).filter(Boolean);
      if (!stars.length) { out.sheets.push({ product: sc.label, tier: t }); continue; }
      const fams = [...new Set(stars.map((x) => x.family))];
      if (fams.length !== 1 || fams[0] !== family) out.sheets.push({ product: sc.label, tier: t, lining: `the colors on the site in this tier are ${fams.join('/')}, this color is ${family}` });
    }
    return out;
  };
  const drapeGroup = (e) => { if (e.line !== 'drapery') return null; const k = up(e.code).slice(0, 7), hit = swatches.filter((sw) => sw.product_line === 'drapery' && up(sw.supplier_code).startsWith(k)); const g = [...new Set(hit.map((sw) => sw.fabric_id))]; return g.length === 1 ? { fabricId: g[0], basis: `code series ${k}x: ${hit.length} color(s) already in "${fabricById.get(g[0]).collection_name}"` } : null; };
  const dreamGroup = (e) => { const k = up(e.code).slice(0, 7), hit = swatches.filter((sw) => sw.product_line === 'dream-curtains' && up(sw.supplier_code).startsWith(k)); const g = [...new Set(hit.map((sw) => sw.fabric_id))]; return g.length === 1 ? { fabricId: g[0], basis: `code series ${k}-: ${hit.length} color(s) already in "${fabricById.get(g[0]).collection_name}"` } : null; };
  const sheetOf = (line, productLabel, t, extra = {}) => ({ line, product: productLabel, tier: t ? tierLabel(t) : null, ...extra });

  const results = [];
  for (const e of toAdd) {
    const r = { ...e, reasons: [], hidden: false, photo: null, analysis: null, needsSheet: [], alsoIn: [], shownIn: null };
    const sheetHold = (line, label, holding, why) => { r.hidden = true; r.reasons.push(why); r.group = { holding, label }; };
    if (e.line === 'cellular') {
      const coll = CELL_COLLECTIONS.find((c) => c.re.test(up(e.code)));
      r.family = cellFamilyOf(up(e.code), e.prefix); if (coll) r.collection = coll;
      const cc = cellularCheck(e, r.family);
      if (cc.sheets.length) {
        r.group = { holding: `cellular-${coll?.id || 'other'}`, label: `Cellular ${coll?.label || 'other collection'} (needs price sheet)` }; r.hidden = true;
        for (const x of cc.sheets) { r.needsSheet.push(sheetOf('cellular', x.product, x.tier, x.lining ? { note: x.lining } : {})); r.reasons.push(`needs price sheet: ${x.product} price tier ${tierLabel(x.tier)}${x.tier ? ' has no color on the site' : ''}${x.lining ? ` (${x.lining})` : ''}`); }
      } else if (cc.notExactly.length) {
        r.group = { fabricId: 'cellular:-:cellular-shades', basis: 'its price tier matches colors on the site' }; r.hidden = true;
        r.reasons.push(`not offered as ${cc.notExactly.join(' / ')} on the portal, but our Cellular line sells that system: hidden until you decide`);
      } else r.group = { fabricId: 'cellular:-:cellular-shades', basis: `price tiers ${[26, 27, 28].map((pid) => tierLabel(tierOf(pid, e.code))).join(' | ')} (standard | top-down-bottom-up | day & night) each hold colors on the site in this collection's lining` };
    } else if (e.line === 'roller' || e.line === 'zebra' || e.line === 'shangri-la') {
      const pid = e.line === 'roller' ? { solar: 19, blackout: 20, 'screen-view': 21 }[e.family] : e.line === 'zebra' ? 22 : 30;
      const g = tierGroupFor(pid, e, e.line);
      if (g.ok) { r.group = { fabricId: g.fabricId, basis: g.basis }; r.notes.push(...g.notes); }
      else { r.needsSheet.push(sheetOf(e.line, g.product, g.tier)); sheetHold(e.line, '', `${e.line}${e.line === 'roller' ? `-${e.family}` : ''}`, `needs price sheet: ${g.why}`); r.group.label = `${LINE_LABEL[e.line]}${e.family ? ` ${e.family}` : ''} (needs price sheet)`; }
    } else if (e.line === 'butterfly' && /^BF/.test(up(e.code)) && tierOf(30, e.code)) {
      // the eight BF codes are sold as Shangri-La colors (same tier as YSLP102/103/601/603/605/608); hidden in Zebra (no price sheet) and in the Butterfly line (not active)
      const g = tierGroupFor(30, e, 'shangri-la');
      const zt = tierOf(22, e.code), bt = tierOf(40, e.code);
      if (g.ok) {
        r.line = 'shangri-la'; r.group = { fabricId: g.fabricId, basis: g.basis }; r.notes.push(...g.notes);
        r.alsoIn = [{ line: 'zebra', holding: 'zebra-bf', label: 'Zebra BF (needs price sheet)' }, { line: 'butterfly', holding: 'butterfly', label: 'Butterfly (needs price sheet)' }];
        r.needsSheet.push(sheetOf('zebra', 'Zebra (BF colors)', zt), sheetOf('butterfly', 'Butterfly', bt));
        r.reasons.push('also placed hidden in Zebra (needs price sheet) and in the Butterfly line (not active)');
      } else { r.needsSheet.push(sheetOf('butterfly', 'Butterfly', bt)); sheetHold('butterfly', LINE_LABEL.butterfly, 'butterfly', `needs price sheet: ${g.why}`); }
    } else if (e.line === 'drapery') {
      const g = drapeGroup(e); if (g) r.group = g; else { r.hidden = true; r.reasons.push('no fabric collection for this code series'); r.group = { holding: 'drapery', label: 'Drapery (needs fabric collection)' }; }
      r.romanStyles = 'not set: add the Roman styles and linings in the admin (the supplier file does not give them)';
    } else if (e.line === 'dream-curtains') {
      const g = dreamGroup(e); if (g) r.group = g; else { r.hidden = true; r.reasons.push('new Dream Curtains series: no collection yet (every Dream color prices the same, so this is not a price question)'); r.group = { holding: 'dream-curtains', label: 'Dream Curtains (needs collection)' }; }
    } else if (INACTIVE_NEW_LINES.includes(e.line)) {
      const pid = e.portalProducts[0].id, t = tierOf(pid, e.code);
      r.needsSheet.push(sheetOf(e.line, PORTAL_PRODUCT[pid]?.label || e.line, t));
      r.hidden = true; r.reasons.push(`${LINE_LABEL[e.line].replace(' (inactive line)', '')}: the line is not active and there is no price sheet`); r.group = { holding: e.line, label: `${LINE_LABEL[e.line].replace(' (inactive line)', '')} (needs price sheet)` };
    } else if (e.line === 'roman-plain') {
      const t = tierOf(29, e.code);
      r.shownIn = ['roman']; r.needsSheet.push(sheetOf('roman-plain', 'Roman (plain)', t));
      r.hidden = true; r.reasons.push('plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet'); r.group = { holding: 'roman-plain', label: 'Roman plain (needs price sheet)' };
    }
    // photo
    const ph = photoBy.get(`${PHOTO_LINE[e.line]}|${up(e.code)}`);
    if (ph) { r.photo = ph; try { r.photoBuf = await photoBytes(ph); r.analysis = await analyze(r.photoBuf, e.line === 'butterfly' ? 'zebra' : e.line === 'roman-plain' ? 'drapery' : r.line); } catch (err) { r.reasons.push(`photo unreadable: ${err.message}`); r.photo = null; } }
    // the portal's color word against what the photo shows: a catalog photo cut next to the wrong label would sell the customer another color
    if (r.analysis) {
      const nf = familyFromName(r.portalName), pf = r.analysis.family;
      if (nf && pf !== 'Pattern/Multi' && !(COMPAT[nf] || [nf]).includes(pf)) { r.conflict = `portal says "${tidyPortalName(r.portalName)}" (${nf}), the photo reads ${pf}`; r.hidden = true; r.reasons.push(`photo and portal name disagree (${r.conflict}): check the code against a physical swatch`); }
    }
    if (!r.photo) { r.hidden = true; r.reasons.push('no catalog photo yet'); }
    else if (Math.min(ph.width, ph.height) < 250) r.notes.push(`small photo (${ph.width}x${ph.height}); the full-size catalog scan may be better`);
    results.push(r);
  }

  // ---- 6. names (line by line, in portal order, photo colors first so an exact name is not wasted on a generic one)
  const nameFamilyOf = (r) => r.analysis?.family || familyFromName(r.portalName) || (r.line === 'woven-wood' || r.line === 'wood' ? 'Brown' : 'Gray');
  for (const line of LINE_ORDER) {
    const list = results.filter((r) => r.line === line); if (!list.length) continue;
    const lineTaken = takenFor(line);
    // portal names that are good go first (portal order); the rest are made from the photo
    const needs = [];
    // a color placed in several lines (the BF codes) needs a name that is free in every one of them
    const takenOf = (r) => { const sets = [lineTaken, ...r.alsoIn.map((a) => takenFor(a.line))]; return sets.length === 1 ? lineTaken : { has: (x) => sets.some((st) => st.has(x)), add: (x) => sets.forEach((st) => st.add(x)) }; };
    for (const r of list) {
      const taken = takenOf(r);
      r.colorFamily = r.analysis && !r.conflict ? r.analysis.family : r.conflict ? familyFromName(r.portalName) : nameFamilyOf(r);          // a conflict follows the portal's word: the photo is the suspect
      // a milder disagreement (the photo reads White, the supplier says Beige): the supplier's word wins for the family and the name, so customers are not shown "Crisp White" for a fabric the supplier calls beige
      const nfam = familyFromName(r.portalName);
      if (r.analysis && !r.conflict && nfam && nfam !== 'Pattern/Multi' && r.analysis.family !== 'Pattern/Multi' && nfam !== r.analysis.family) { r.colorFamily = nfam; r.notes.push(`photo reads ${r.analysis.family}, the supplier calls it "${tidyPortalName(r.portalName)}" (${nfam}): family and name follow the supplier`); }
      const j = judgePortalName(r.portalName, { taken, bad, photoFamily: r.conflict ? null : r.analysis?.family || null, nameFamily: familyFromName(r.portalName) });
      // a name taken twice inside this very list: the first keeps it
      if (j.ok) { r.name = j.name; r.nameBasis = 'portal name'; taken.add(j.name.toLowerCase()); } else { r.nameWhy = j.why; needs.push(r); }
    }
    for (const r of needs) {
      const taken = takenOf(r);
      let n = null;
      if (INACTIVE_NEW_LINES.includes(line) && !r.analysis) { const base = tidyPortalName(r.portalName); n = base && wordsOf(base).length ? disambiguate(base, taken, bad) : null; if (n) r.nameBasis = `portal name${n === base ? '' : ' + descriptor (provisional)'}`; }
      if (!n) {
        const a = r.conflict ? null : r.analysis;
        n = nameFromPhoto({ family: r.colorFamily, L: a ? a.L : null, hueDeg: a?.hue ?? 60, chroma: a?.chroma ?? 10, taken, bad, hint: a ? null : hintFromPortalName(r.portalName, r.colorFamily) });
        r.nameBasis = a ? 'from the photo' : r.conflict ? 'from the portal name; the photo disagrees (provisional)' : 'from the portal name, no photo (provisional)';
      }
      if (!n) throw new Error(`no free name for ${r.code}`);
      r.name = n; taken.add(n.toLowerCase());
    }
  }
  // dream B styles that go with a new A color
  for (const b of buckets.attachB) if (b.aNew) { const a = results.find((r) => r.key === b.aNew.key); if (a) (a.styleB ||= []).push(b.e.code); }

  // ---- 7. what happens to each (visible/hidden) and the buckets
  for (const r of results) {
    buckets.adds.push(r);
    r.status = r.hidden ? 'hidden' : 'visible';
    // the color the picker will show vs the photo (preview color check)
    if (r.analysis && r.analysis.previewDist > 12) r.notes.push(`the preview color the site will derive (${r.analysis.previewHex}) is ${r.analysis.previewDist.toFixed(0)} away from the photo average (${r.analysis.avgHex}): check it on the preview`);
    r.textureType = r.analysis?.textureType || null;
  }

  // ---- 8. catalog photos for codes already on the site: do they differ clearly from the site's?
  const differs = [], same = [];
  for (const p of photos) {
    const line = p.line === 'roman' ? null : p.line; if (!line) continue;
    const hit = onSite.get(`${line}|${up(p.code)}`); if (!hit || hit.kind !== 'own' && hit.kind !== 'link') continue;
    const s = hit.swatch; if (!s.image_path) continue;
    let buf; try { buf = await siteBytes(s); } catch { buf = null; }
    if (!buf) { buckets.photoOnly.push({ code: p.code, line: p.line, why: `site photo not in the local cache (${s.active ? 'visible' : 'hidden'} color)` }); continue; }
    const cmp = await compare(buf, p);
    const row = { code: p.code, line: p.line, name: s.display_name, swatchId: s.id, hidden: hit.hidden, photo: p, ...cmp };
    (cmp.clear ? differs : same).push(row);
  }
  differs.sort((a, b) => b.score - a.score);

  // catalog photos that match neither a portal code nor a code on the site
  const known = new Set([...entries.values()].map((e) => `${PHOTO_LINE[e.line]}|${up(e.code)}`)); for (const s of swatches) { known.add(`${s.product_line}|${up(s.supplier_code)}`); }
  for (const p of photos) if (!known.has(`${p.line}|${up(p.code)}`) && !(p.line === 'zebra' && bfCodes.has(up(p.code)))) buckets.photoOnly.push({ code: p.code, line: p.line, why: 'the catalog shows it, the portal list does not have it and the site does not have it: not added' });

  return { entries: [...entries.values()], buckets, results, differs, renames, hides, tierCheck: verifyTiers({ target, tiers, siteFor }), samePhoto: same, portalRows: portal.length, uniqueCodes: new Set(portal.map((r) => up(r.code.replace(/\([AB]\)$/, '').replace(/^(BO|LF)-/, '')))).size, productLines };
}
