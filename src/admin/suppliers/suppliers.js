import { PROMO_LINES } from '../promos/promo.js';
export const SUPPLIER_LINES = PROMO_LINES;
export const blankSupplier = () => ({ name: '', contact_name: '', email: '', phone: '', website: '', lead_time: '', lines: [], notes: '', active: true });
export const supplierForm = (r) => ({ ...blankSupplier(), ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v ?? (k === 'lines' ? [] : '')])) });
// -> { row } or { error }
export function supplierRow(f) {
  const name = String(f.name || '').trim();
  if (!name) return { error: 'Give the supplier a name.' };
  if (name.length > 80) return { error: 'The name is too long (80 letters at most).' };
  const email = String(f.email || '').trim();
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: 'That email address does not look right.' };
  let website = String(f.website || '').trim();
  if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;
  const t = (v) => String(v || '').trim() || null;
  return { row: { name, contact_name: t(f.contact_name), email: email || null, phone: t(f.phone), website: website || null, lead_time: t(f.lead_time), lines: f.lines?.length ? f.lines : null, notes: t(f.notes), active: !!f.active } };
}
