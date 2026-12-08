// What an admin can change on a line of an order besides size, quantity and color: control (lift, motor), mount, cassette wrap,
// the small choices (chain, bar and rail colors, roll direction) and, for Cellular and Roman, the type, style and lining.
// Pure code (tested offline). Every change returns a patch for the line; the server prices it again when the admin checks or saves.
import { usesDrive, parseMech, formatMech, mechName, movementsFor, powersFor, motorControlsFor, MOVEMENT_NAME, POWER_NAME, MOTOR_CONTROL_NAME, SIDE_NAME } from '../../lib/drive.js';
import { extrasFor, CHAIN_COLORS, CORD_TYPES, CORD_LOOP_COLORS, BAR_COLORS, HEAD_COLORS, HEAD_COLOR_LABEL, ROLL_DIRECTIONS, BOTTOM_WRAPS } from '../../lib/choices.js';
import { CELLULAR_TYPES, ROMAN_STYLES, LINING_LABELS } from '../../lib/selectionText.js';

export const lineIdOf = (l) => l.selection?.lineId || l.category;
const isDouble = (l) => l.selection?.mode === 'double-stack';
const opt = (map) => Object.entries(map).map(([id, label]) => ({ id, label }));
export const MOUNTS = [{ id: 'inside', label: 'Inside mount' }, { id: 'outside', label: 'Outside mount' }];
export const COVERS = [{ id: 'wrapped', label: 'Wrapped in fabric' }, { id: 'none', label: 'Not wrapped' }];

const EXTRA_FIELDS = {
  chainColor: ['Chain color', CHAIN_COLORS], cordType: ['Chain or cord loop', CORD_TYPES], cordColor: ['Cord loop color', CORD_LOOP_COLORS],
  barColor: ['Bottom bar color', BAR_COLORS], rollDir: ['Roll direction', ROLL_DIRECTIONS], bottomWrap: ['Bottom rail', BOTTOM_WRAPS],
};

// The fields to show for a line: [{ key, label, value, options: [{ id, label }] }]. Empty for a line with no saved selection (the Zigbee hub).
export function optionFields(l) {
  const sel = l.selection;
  if (!sel) return [];
  const id = lineIdOf(l), double = isDouble(l), out = [];
  const add = (key, label, value, options) => out.push({ key, label, value, options });
  if (usesDrive(id)) {
    const d = parseMech(id, l.mechId, { double });
    add('movement', 'Lift', d.movement, movementsFor(id, { double }).map((m) => ({ id: m, label: MOVEMENT_NAME[m] })));
    if (d.movement === 'motorized') {
      if (powersFor(id).length > 1) add('power', 'Motor power', d.power, powersFor(id).map((p) => ({ id: p, label: POWER_NAME[p] })));
      if (id !== 'cellular') add('control', 'Motor control', d.control, motorControlsFor(id, { double }).map((c) => ({ id: c, label: MOTOR_CONTROL_NAME[c] })));
      if (d.power === 'battery') add('solar', 'Solar panel', d.solar ? 'yes' : 'no', [{ id: 'no', label: 'No' }, { id: 'yes', label: 'Yes' }]);
    }
    if (d.movement === 'chain' || d.movement === 'motorized') add('side', d.movement === 'chain' ? 'Chain side' : 'Motor side', d.side, opt(SIDE_NAME));
  }
  if (l.mountId !== undefined && l.mountId !== null && (l.mountId || usesDrive(id))) add('mount', 'Mount', l.mountId || 'inside', MOUNTS);
  if (id === 'roller' || id === 'zebra') add('cover', 'Cassette', sel.cover || 'wrapped', COVERS);
  if (id === 'cellular') add('type', 'Type', sel.type || 'standard', CELLULAR_TYPES);
  if (id === 'roman') {
    add('style', 'Style', sel.style || '', [{ id: '', label: '—' }, ...ROMAN_STYLES]);
    add('lining', 'Lining', sel.lining || '', [{ id: '', label: '—' }, ...Object.entries(LINING_LABELS).map(([k, label]) => ({ id: k, label }))]);
  }
  const extras = extrasFor(id, usesDrive(id) ? parseMech(id, l.mechId, { double }).movement : 'chain', sel.extras, { double });
  for (const [k, v] of Object.entries(extras)) {
    if (k === 'headColor') add(k, HEAD_COLOR_LABEL[id] || 'Headrail color', v, HEAD_COLORS);
    else if (EXTRA_FIELDS[k]) add(k, EXTRA_FIELDS[k][0], v, EXTRA_FIELDS[k][1]);
  }
  return out;
}

// -> the patch to merge into the line when `key` is set to `value`
export function changeOption(l, key, value) {
  const sel = { ...(l.selection || {}) };
  const id = lineIdOf(l), double = isDouble(l);
  const refit = (s, mech) => ({ ...s, extras: extrasFor(id, usesDrive(id) ? parseMech(id, mech, { double }).movement : 'chain', s.extras, { double }) });
  if (['movement', 'power', 'control', 'solar', 'side'].includes(key)) {
    const d = { ...parseMech(id, l.mechId, { double }) };
    if (key === 'solar') d.solar = value === 'yes'; else d[key] = value;
    const mech = formatMech(id, parseMech(id, formatMech(id, d), { double }));       // a choice the line does not offer falls back to a valid one
    const s = refit(sel, mech);
    return { mechId: mech, mechName: mechName(id, mech, null, s), selection: s };
  }
  if (key === 'mount') return { mountId: value };
  if (key === 'cover') return { selection: { ...sel, cover: value } };
  if (key === 'type') { const s = { ...sel, type: value }; return { selection: s, mechName: usesDrive(id) ? mechName(id, l.mechId, null, s) : l.mechName }; }
  if (key === 'style' || key === 'lining') { const s = { ...sel }; if (value) s[key] = value; else delete s[key]; return { selection: s }; }
  const extras = { ...(sel.extras || {}), [key]: value };
  return { selection: refit({ ...sel, extras }, l.mechId) };
}
