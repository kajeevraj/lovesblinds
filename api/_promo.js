// Promo codes on the server (migration 37). Used by api/promo.js (the Apply button at checkout) and api/quote.js (when the order is
// sent, with the server's own estimates). The rule itself lives in the database (promo_evaluate()), so both always agree.
// (Files starting with an underscore are not served as endpoints.)
import { isHubLine } from '../src/lib/hub.js';
import { limitLineFor } from '../src/lib/limits.js';
import { digest } from './_guard.js';

export const normalizeCode = (v) => (typeof v === 'string' ? v.trim().toUpperCase().replace(/\s+/g, '') : '');
export const validCode = (c) => /^[A-Z0-9_-]{3,30}$/.test(c);

// The estimate per product line ({ roller: 340, zebra: 85 }); accessories (the hub) never count toward a discount.
export function amountsFor(lines) {
  const out = {};
  for (const l of lines) {
    if (isHubLine(l) || l.accessory) continue;
    const p = l.price || l.estimate;
    if (!p || p.kind !== 'price' || !(Number(p.unit) > 0)) continue;
    const k = limitLineFor(l.category, l.selection?.section);
    out[k] = (out[k] || 0) + Number(p.unit) * Math.max(1, Number(l.qty) || 1);
  }
  return out;
}

const LINE_NAMES = { roller: 'Roller Shades', zebra: 'Zebra Shades', 'shangri-la': 'Shangri-La Shades', roman: 'Roman Shades', cellular: 'Cellular Shades', drapery: 'Curtains', 'dream-curtains': 'Dream Curtains' };
export function reasonText(r, code) {
  const c = code ? `“${code}”` : 'That code';
  switch (r?.reason) {
    case 'unknown': return `${c} is not a promo code we know. Check the spelling.`;
    case 'off': case 'ended': return `${c} has ended.`;
    case 'not_started': return `${c} is not active yet.`;
    case 'used_up': return `${c} has been used up.`;
    case 'already_used': return `${c} has already been used with this email address.`;
    case 'min_order': return `${c} needs an order of at least $${Number(r.min_order).toLocaleString('en-US')} (before the discount).`;
    case 'no_lines': return `${c} applies only to ${(r.lines || []).map((k) => LINE_NAMES[k] || k).join(', ')}.`;
    default: return 'We could not check that code just now. Please try again.';
  }
}

// { ok, id, code, description, kind, value, discount } or { ok: false, reason }. Never throws (a failure is reason 'error').
export async function evaluatePromo(code, email, lines, env = process.env, fetchFn = fetch) {
  const url = env.SUPABASE_URL, key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { ok: false, reason: 'error' };
  try {
    const res = await fetchFn(`${url}/rest/v1/rpc/promo_evaluate`, {
      method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_code: code, p_email_hash: email ? digest(email) : null, p_amounts: amountsFor(lines) }),
    });
    if (!res.ok) throw new Error(`promo_evaluate failed (${res.status})`);
    const r = await res.json();
    return r && typeof r === 'object' ? r : { ok: false, reason: 'error' };
  } catch (err) {
    console.error('[promo] check failed:', err?.message || err);
    return { ok: false, reason: 'error' };
  }
}

// Records that the code was used on this order. A failure is logged only: the order has gone and carries its code and discount.
export async function redeemPromo(promo, orderId, email, env = process.env, fetchFn = fetch) {
  const url = env.SUPABASE_URL, key = env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    const res = await fetchFn(`${url}/rest/v1/promo_redemptions`, {
      method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ code_id: promo.id, order_id: orderId || null, email_hash: digest(email), discount: promo.discount }),
    });
    if (!res.ok) throw new Error(`redemption not stored (${res.status})`);
    return true;
  } catch (err) { console.error('[promo] redemption failed:', err?.message || err); return false; }
}
