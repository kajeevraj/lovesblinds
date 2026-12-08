import { supabase } from '../../lib/supabase.js';
import { ORIGINAL } from './format.js';

// Versions of a sent order (migration 35). Version 1 is the order as the customer sent it (the sent_orders row itself);
// every admin edit is a new row in order_versions. `loadVersions` returns them oldest first, Version 1 included.
const must = ({ data, error }) => { if (error) throw error; return data; };

export async function loadVersions(order) {
  const { data, error } = await supabase.from('order_versions').select('*').eq('order_id', order.id).order('version');
  if (error) {
    if (/order_versions/.test(error.message || '')) return { versions: [ORIGINAL(order)], ready: false };   // migration 35 not run yet
    throw error;
  }
  return { versions: [ORIGINAL(order), ...data], ready: true };
}

export async function saveVersion(orderId, { customer, lines, notes, totals, reason }) {
  const row = {
    order_id: orderId, reason, customer, lines, notes: notes || null,
    total: totals.total > 0 ? totals.total : null, cost_total: totals.costTotal > 0 ? totals.costTotal : null, by_email_count: totals.byEmail || 0,
    version: 0,                                                     // the database numbers it
  };
  return must(await supabase.from('order_versions').insert(row).select()).at(0);
}

async function callApi(body) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) throw new Error('You were signed out. Sign in again.');
  const res = await fetch('/api/admin-order', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  let j = null; try { j = await res.json(); } catch { /* not JSON */ }
  if (!res.ok) throw new Error(j?.error || `The server answered ${res.status}.`);
  return j;
}

// { lines, totals: { total, costTotal, byEmail }, warnings }
export const priceLines = (lines) => callApi({ action: 'price', lines });

export const fillCosts = (lines) => callApi({ action: 'cost', lines });

export async function downloadSheet(order, version) {
  const j = await callApi({ action: 'sheet', customer: version.customer, lines: version.lines, notes: version.notes });
  const bytes = Uint8Array.from(atob(j.base64), (c) => c.charCodeAt(0));
  const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const a = document.createElement('a');
  const name = String(version.customer?.name || 'customer').replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 40);
  a.href = URL.createObjectURL(blob); a.download = `order-${name}-v${version.version}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// The colors an admin can switch a pick to: the line's own colors and the colors linked into it (migration 9).
const colorCache = new Map();
export function colorsForLine(line) {
  if (!colorCache.has(line)) {
    colorCache.set(line, (async () => {
      const cols = 'id,display_name,supplier_code,active';
      const [own, linked] = await Promise.all([
        supabase.from('swatches').select(cols).eq('product_line', line).order('sort_order').then(must),
        supabase.from('swatch_links').select(`swatches(${cols})`).eq('product_line', line).then(({ data, error }) => (error ? [] : data.map((r) => r.swatches).filter(Boolean))),
      ]);
      const seen = new Set();
      return [...own, ...linked].filter((s) => !seen.has(s.id) && seen.add(s.id));
    })().catch((e) => { colorCache.delete(line); throw e; }));
  }
  return colorCache.get(line);
}

// Reads sent_orders with the richest column list the database has: each entry of `tiers` is tried in turn and an answer that complains
// about a missing column (a migration that has not been run yet) moves on to the next. Returns { data, tier }.
export async function selectOrders(tiers, limit = 200, tweak = (q) => q, { deleted = false } = {}) {
  let last = null;
  for (const [i, cols] of tiers.entries()) {
    // a deleted order (migration 39) is left out of every list but Orders > Deleted; before migration 39 nothing is deleted
    const filter = (q) => (deleted ? q.not('deleted_at', 'is', null) : q.is('deleted_at', null));
    let { data, error } = await tweak(filter(supabase.from('sent_orders').select(cols).order(deleted ? 'deleted_at' : 'created_at', { ascending: false }).limit(limit)));
    if (error && /deleted_at/.test(error.message || '')) {
      if (deleted) return { data: [], tier: i, notReady: true };
      ({ data, error } = await tweak(supabase.from('sent_orders').select(cols).order('created_at', { ascending: false }).limit(limit)));
    }
    if (!error) return { data, tier: i };
    last = error;
    if (!/column|schema cache|does not exist|current_version|final_price|promo_code|discount/i.test(error.message || '')) break;
  }
  throw last;
}
