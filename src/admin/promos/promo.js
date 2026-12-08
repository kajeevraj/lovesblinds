// Pure helpers for the Promo codes screen (tested offline).
export const PROMO_LINES = [
  { id: 'roller', label: 'Roller Shades' }, { id: 'zebra', label: 'Zebra Shades' }, { id: 'shangri-la', label: 'Shangri-La Shades' },
  { id: 'roman', label: 'Roman Shades' }, { id: 'cellular', label: 'Cellular Shades' }, { id: 'drapery', label: 'Curtains' }, { id: 'dream-curtains', label: 'Dream Curtains' },
];
export const offerText = (p) => (p.kind === 'percent' ? `${Number(p.value)}% off` : `$${Number(p.value).toLocaleString('en-US')} off`);
export const appliesText = (p) => (!p.lines || !p.lines.length ? 'Everything' : p.lines.map((k) => PROMO_LINES.find((l) => l.id === k)?.label || k).join(', '));

// 'active' | 'scheduled' | 'ended' | 'used_up' | 'off'
export function statusOf(p, uses = 0, now = Date.now()) {
  if (!p.active) return 'off';
  if (p.starts_at && now < new Date(p.starts_at).getTime()) return 'scheduled';
  if (p.ends_at && now >= new Date(p.ends_at).getTime()) return 'ended';
  if (p.max_uses != null && uses >= p.max_uses) return 'used_up';
  return 'active';
}
export const STATUS_LABEL = { active: 'Active', scheduled: 'Scheduled', ended: 'Ended', used_up: 'Used up', off: 'Off' };

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';        // no 0/O or 1/I to mix up when read aloud
export function randomCode(prefix = 'LOVE', rand = Math.random) {
  let s = '';
  for (let i = 0; i < 5; i++) s += ALPHABET[Math.floor(rand() * ALPHABET.length)];
  return `${prefix}-${s}`;
}

// Form text -> the row to save, or { error }. Dates are the admin's local day: a code starts at the beginning of its first day and
// stops at the end of its last day.
export function rowFromForm(f) {
  const code = String(f.code || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return { error: 'The code must be 3 to 30 letters, numbers, dashes or underscores.' };
  const value = Number(f.value);
  if (!(value > 0)) return { error: 'Enter how much it takes off.' };
  if (f.kind === 'percent' && value > 100) return { error: 'A percentage can be at most 100.' };
  const num = (v, label, int) => {
    if (v === '' || v == null) return null;
    const n = Number(v);
    if (!(n >= 0) || (int && !Number.isInteger(n))) throw new Error(`${label} must be ${int ? 'a whole number' : 'an amount'}.`);
    return n;
  };
  try {
    const startsAt = f.starts_at ? new Date(`${f.starts_at}T00:00:00`) : null;
    const endsAt = f.ends_at ? new Date(`${f.ends_at}T23:59:59`) : null;
    if (startsAt && endsAt && endsAt <= startsAt) return { error: 'The last day must be after the first day.' };
    const maxUses = num(f.max_uses, 'Total uses', true), perCustomer = num(f.max_uses_per_customer, 'Uses per customer', true);
    if (maxUses === 0 || perCustomer === 0) return { error: 'Uses must be at least 1 (leave empty for no limit).' };
    return {
      row: {
        code, description: String(f.description || '').trim().slice(0, 300) || null, kind: f.kind, value,
        min_order: num(f.min_order, 'Minimum order'), lines: f.lines && f.lines.length ? f.lines : null,
        starts_at: startsAt ? startsAt.toISOString() : null, ends_at: endsAt ? endsAt.toISOString() : null,
        max_uses: maxUses, max_uses_per_customer: perCustomer, active: f.active !== false,
      },
    };
  } catch (e) { return { error: e.message }; }
}
const day = (iso) => { if (!iso) return ''; const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const formFromRow = (p) => ({
  code: p.code, description: p.description || '', kind: p.kind, value: String(p.value), min_order: p.min_order == null ? '' : String(p.min_order),
  lines: p.lines || [], starts_at: day(p.starts_at), ends_at: day(p.ends_at), max_uses: p.max_uses == null ? '' : String(p.max_uses),
  max_uses_per_customer: p.max_uses_per_customer == null ? '' : String(p.max_uses_per_customer), active: p.active,
});
export const blankForm = () => ({ code: '', description: '', kind: 'percent', value: '10', min_order: '', lines: [], starts_at: '', ends_at: '', max_uses: '', max_uses_per_customer: '1', active: true });
