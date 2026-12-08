import { formatInches } from '../../lib/inches.js';
import { REMOTE_NAME } from '../../lib/remote.js';

// Shared wording for the Orders screens. Pure code (the diff is tested offline).
export const STATUSES = [
  { id: 'new', label: 'New' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'ordered', label: 'Ordered' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'cancelled', label: 'Cancelled' },
];
export const statusLabel = (id) => STATUSES.find((s) => s.id === id)?.label || id;

export const money = (n, dp = 0) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: 2 })}`;
export const when = (iso) => new Date(iso).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
export const whenShort = (iso) => new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
export const qtyOf = (l) => Math.max(1, Number(l.qty) || 1);
export const itemCount = (lines) => (lines || []).reduce((n, l) => n + (Number(l.qty) || 1), 0);
export const totalText = (total, byEmail) => (total > 0 ? `${money(total)}${byEmail ? ` + ${byEmail} by email` : ''}` : 'Price by email');
export const sizeText = (l) => (l.width ? `${formatInches(l.width)}" × ${formatInches(l.length)}"` : '');
export const remoteText = (l) => (l.remote ? (l.remoteOverride ? REMOTE_NAME[l.remoteOverride] : l.remote.name) : '');
export const colorText = (l) => (l.internalPicks?.length ? l.internalPicks.map((p) => p.code).filter(Boolean).join(' / ') : (l.code || ''));
export const unitPrice = (l) => (l.price?.kind === 'price' ? l.price.unit : null);
export const address = (c) => {
  const a = c?.address;
  if (!a) return c?.shipTo || '';
  return [a.street, a.apt, [a.city, a.state, a.zip].filter(Boolean).join(' '), a.country].filter(Boolean).join(', ');
};
export const uidOf = (l, i) => l.uid || `o${i}`;

// What changed from one version to the next: { lines: Map(uid -> { added } | { changes: [text] }), removed: [line], customer: [text], notes }
export function diffVersions(prev, cur) {
  const before = new Map((prev.lines || []).map((l, i) => [uidOf(l, i), l]));
  const out = new Map();
  for (const [i, l] of (cur.lines || []).entries()) {
    const uid = uidOf(l, i), p = before.get(uid);
    if (!p) { out.set(uid, { added: true }); continue; }
    const ch = [];
    if (sizeText(p) !== sizeText(l)) ch.push(`size was ${sizeText(p) || '—'}`);
    if (qtyOf(p) !== qtyOf(l)) ch.push(`qty was ${qtyOf(p)}`);
    if (colorText(p) !== colorText(l)) ch.push(`color was ${colorText(p) || '—'}`);
    if ((p.roomLabel || '') !== (l.roomLabel || '') || (p.windowLabel || '') !== (l.windowLabel || '')) ch.push(`room was ${[p.roomLabel, p.windowLabel].filter(Boolean).join(' · ') || '—'}`);
    if (remoteText(p) !== remoteText(l)) ch.push(`remote was ${remoteText(p) || '—'}`);
    if (unitPrice(p) !== unitPrice(l)) ch.push(`price was ${unitPrice(p) != null ? money(unitPrice(p)) : 'by email'}`);
    if ((p.adminNote || '') !== (l.adminNote || '')) ch.push('note changed');
    if (ch.length) out.set(uid, { changes: ch });
  }
  const curIds = new Set((cur.lines || []).map(uidOf));
  const removed = (prev.lines || []).filter((l, i) => !curIds.has(uidOf(l, i)));
  const customer = [];
  const pc = prev.customer || {}, cc = cur.customer || {};
  for (const [k, label] of [['name', 'Name'], ['email', 'Email'], ['phone', 'Phone']]) if ((pc[k] || '') !== (cc[k] || '')) customer.push(`${label} was ${pc[k] || '—'}`);
  if (address(pc) !== address(cc)) customer.push(`Address was ${address(pc) || '—'}`);
  return { lines: out, removed, customer, notes: (prev.notes || '') !== (cur.notes || '') };
}

// Version 1: the order as the customer sent it (the sent_orders row itself).
export const ORIGINAL = (o) => ({
  version: 1, original: true, created_at: o.created_at, created_by: null, reason: 'As the customer sent it',
  customer: o.customer, notes: o.notes, total: o.total, by_email_count: o.by_email_count,
  // the remote and accessory quantity changes made before versions existed (migrations 19 and 20) are part of the original's current picture
  lines: (o.lines || []).map((l, i) => {
    let line = { ...l, uid: l.uid || `o${i}` };
    if (o.qty_overrides?.[i] != null) line = { ...line, qty: o.qty_overrides[i] };
    if (o.remote_overrides?.[i] && l.remote) line = { ...line, remoteOverride: o.remote_overrides[i] };
    return line;
  }).filter((l) => Number(l.qty) !== 0),
  cost_total: costTotal(o.lines || []),
});

export function costTotal(lines) {
  let n = 0, any = false;
  for (const l of lines) if (l.cost?.unit != null) { n += l.cost.unit * Math.max(1, Number(l.qty) || 1); any = true; }
  return any ? Math.round(n * 100) / 100 : null;
}

