// An order line as a short list of "label: value" rows, for the admin order page and the emails (instead of one long run of text).
// Pure code (the browser and api/quote.js share it). `internal` adds what only we see: the supplier's collection and color name.
import { summarize, FAMILY_LABELS, CELLULAR_TYPES, ROMAN_STYLES, LINING_LABELS, DREAM_STYLE_NAMES, sentence } from './selectionText.js';
import { CHAIN_COLORS, CORD_LOOP_COLORS, BAR_COLORS, HEAD_COLORS, HEAD_COLOR_LABEL, ROLL_DIRECTIONS, DEFAULT_EXTRAS } from './choices.js';
import { hardwareText, dreamText, RETURNS, PANELS, fullnessLabel } from './hardware.js';

const find = (list, id) => list.find((x) => x.id === id)?.label || id;
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// -> { title, rows: [{ label, value, note? }] }. Nothing here is priced; size, quantity, room, remote and price are shown by the caller.
export function lineDetails(line, { internal = false } = {}) {
  const sel = line?.selection;
  if (!sel) return { title: line?.productName || line?.description || 'Item', rows: [] };
  const title = summarize({ product: { name: line.productName }, selection: sel }).title;
  const rows = [];
  const add = (label, value, note) => { if (value !== undefined && value !== null && value !== '') rows.push(note ? { label, value, note } : { label, value }); };

  const picks = sel.picks || [];
  const multi = picks.length > 1;
  picks.forEach((p, i) => {
    const sup = internal ? line.internalPicks?.[i] : null;
    const name = p.displayName || p.code;
    const note = [p.family ? FAMILY_LABELS[p.family] : null, p.style ? (DREAM_STYLE_NAMES[p.style] ? (internal ? `${DREAM_STYLE_NAMES[p.style]} (Style ${p.style})` : DREAM_STYLE_NAMES[p.style]) : `Style ${p.style}`) : null, sup ? [sup.collection, sup.supplierColor].filter(Boolean).join(' ') : null].filter(Boolean).join(' · ');
    add(multi && p.role ? p.role : 'Color', `${name}${p.code ? ` (${p.code})` : ''}`, note);
  });

  if (sel.format) add('Format', sel.format === 'sheer-vertical' ? 'Sheer vertical blind' : 'Horizontal shade');
  if (sel.type) add('Type', find(CELLULAR_TYPES, sel.type));
  if (sel.style) add('Style', find(ROMAN_STYLES, sel.style));
  if (sel.pleat) add('Pleat', sentence(sel.pleat));
  if (sel.lining) add('Lining', LINING_LABELS[sel.lining] || sel.lining);
  if (sel.fullness) add('Fullness', fullnessLabel(sel.fullness));
  if (sel.returnTo) add('Return', find(RETURNS, sel.returnTo));
  if (sel.panels) add('Panels', find(PANELS, sel.panels));
  if (sel.dreamOpts) { const d = dreamText(sel.dreamOpts); add('Install', d[0]); add('Stacking', d[1]); }
  if (sel.cover) add('Cassette', sel.cover === 'none' ? 'Not wrapped in fabric' : 'Wrapped in fabric');

  const e = sel.extras || {};
  if (e.cordType === 'cord-loop') add('Cord loop', find(CORD_LOOP_COLORS, e.cordColor || DEFAULT_EXTRAS.cordColor));
  else if (e.chainColor) add('Chain color', find(CHAIN_COLORS, e.chainColor));
  if (e.barColor) add('Bottom bar', find(BAR_COLORS, e.barColor));
  if (e.headColor) add(HEAD_COLOR_LABEL[sel.lineId] || 'Headrail color', find(HEAD_COLORS, e.headColor));
  if (e.bottomWrap) add('Bottom rail', e.bottomWrap === 'none' ? 'Plain' : 'Wrapped in fabric');
  if (e.rollDir) add('Roll direction', find(ROLL_DIRECTIONS, e.rollDir));

  if (sel.hardware) { const hw = hardwareText(sel.hardware); add('Track or rod', hw[0]); if (hw.length > 1) add('Track details', hw.slice(1).join('; ')); }
  if (line.mechName) add('Control', line.mechName);
  if (line.mountId) add('Mount', `${cap(line.mountId)} mount`);
  return { title, rows };
}
