// Loads a line's catalog from Supabase and turns the rows into the shapes the pickers already use
// (fabric.line / fabric.specs, swatch.code / displayName / image / thumb ...), so nothing downstream changes.
import { catalogPath, edgePath, storageUrl, thumb200Path, texFlatPath } from './catalogQuery.js';
import { registerCatalog } from './swatchData.js';
import { rememberNames } from '../lib/selection.js';
import { resolveBands } from '../room/zebraBands.js';
import { isTextureType } from '../lib/textureType.js';

const BASE = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const TIMEOUT_MS = 12000;

const nn = (v) => (v === null || v === undefined || v === '' ? undefined : v);
const compact = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

// a Zebra color's band widths: its own override, else its line's default, else 3 in / 2 in (src/room/zebraBands.js)
const zebraWidths = (s, r) => { const b = resolveBands({ own: { solidIn: nn(s.zebra_solid_in), sheerIn: nn(s.zebra_sheer_in) }, line: { solidIn: nn(r.line_band_solid_in), sheerIn: nn(r.line_band_sheer_in) } }); return { zebraSolidIn: b.solidIn, zebraSheerIn: b.sheerIn }; };

export function mapRows(rows) {
  const fabrics = [];
  const swatches = [];
  for (const r of rows) {
    const shownIn = r.shown_in || [r.product_line];
    // r.id is an opaque key: the price group's name and id never reach the browser
    fabrics.push({
      id: r.id, line: r.product_line, lines: shownIn, family: r.family || undefined,
      specs: compact({
        width: nn(r.width), composition: nn(r.composition), weight: nn(r.weight), thickness: nn(r.thickness),
        openness: nn(r.openness), opacity: nn(r.opacity), use: nn(r.use_area), ...(r.extra_specs || {}),
      }),
    });
    for (const s of r.swatches || []) {
      swatches.push({
        key: `${s.id}@${r.id}`,
        id: s.id, fabricId: s.fabric_id, line: s.product_line, lines: s.shown_in || shownIn, family: s.family || undefined,
        code: s.supplier_code,
        displayName: s.shown_name || s.display_name, ourName: s.display_name, bookName: s.book_name || undefined,          // displayName = the name the site's switch picks (book or ours); both are kept for search and admin
        colorFamily: s.color_family, previewColor: nn(s.preview_color),
        image: storageUrl(BASE, s.image_path), thumb: storageUrl(BASE, s.thumb_path), tile: storageUrl(BASE, thumb200Path(s.thumb_path)), tex: s.thumb_path ? storageUrl(BASE, texFlatPath(s.thumb_path)) : undefined,
        textureMode: s.texture_mode === 'photo' || s.texture_mode === 'pattern' ? s.texture_mode : undefined, textureType: isTextureType(s.texture_type) ? s.texture_type : undefined, textureSource: s.texture_source === 'generated' || s.texture_source === 'photo' ? s.texture_source : undefined, weave: nn(s.weave), weaveStrength: Number.isFinite(Number(s.weave_strength)) && s.weave_strength !== null ? Number(s.weave_strength) : undefined, ...zebraWidths(s, r), imageKind: s.image_kind,
        specs: compact({ width: nn(s.width), composition: nn(s.composition) }),
        romanStyles: s.roman_styles ?? undefined,
        romanType: nn(s.roman_type),          // Roman only: 'tailored' or 'standard' (migration 40); missing before it runs
        styles: s.styles ? s.styles.map(st => ({ style: st.style, code: st.code, image: storageUrl(BASE, st.image_path), thumb: storageUrl(BASE, st.thumb_path) })) : undefined,
      });
    }
  }
  return { fabrics, swatches };
}

async function getJson(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) throw new Error(`catalog request failed (${res.status})`);
    return await res.json();
  } finally { clearTimeout(timer); }
}

const usable = (rows) => Array.isArray(rows) && rows.some(r => (r.swatches || []).length);

// Straight from Supabase (the public_catalog function). The key rides in the URL so this is a plain GET: no CORS preflight round trip.
const fetchDirect = (lineKey) => getJson(`${BASE}${catalogPath(lineKey)}&apikey=${KEY}`);

// Our edge-cached function first; if it is down, answers badly, or is missing (local dev), Supabase directly.
async function fetchRows(lineKey) {
  try {
    const rows = await getJson(edgePath(lineKey));
    if (usable(rows)) return rows;
  } catch { /* fall through to Supabase */ }
  return fetchDirect(lineKey);
}

const loaded = new Set();
const pending = new Map();

export const isLineLoaded = (lineKey) => loaded.has(lineKey);

// One fetch per line per page load; later calls reuse it. Rejects when the catalog cannot be read.
export function loadLineCatalog(lineKey, { retry = false } = {}) {
  if (loaded.has(lineKey)) return Promise.resolve();
  if (pending.has(lineKey) && !retry) return pending.get(lineKey);
  if (!BASE || !KEY) return Promise.reject(new Error('Supabase is not configured'));

  // index.html asks the edge function before any script has loaded. Use that answer once; if it failed, go to Supabase directly.
  const early = !retry && typeof window !== 'undefined' ? window.__lbCatalog : null;
  const first = early && early.line === lineKey ? early.promise.then(rows => (usable(rows) ? rows : fetchDirect(lineKey))) : fetchRows(lineKey);
  if (early) window.__lbCatalog = null;

  const p = first.then(rows => {
    if (!usable(rows)) throw new Error('catalog is empty');
    const mapped = mapRows(rows);
    registerCatalog(mapped);
    rememberNames(mapped.swatches);
    loaded.add(lineKey);
  }).finally(() => pending.delete(lineKey));
  pending.set(lineKey, p);
  return p;
}
