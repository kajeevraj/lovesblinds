// Admin-only helper for editing a sent order (admin Orders > Edit order). Two actions:
//   { action: 'price', lines }                       reads each color from the catalog again (so a changed color gets its name and code), works every line's customer price and our supplier cost out again, with the same
//                                                    database functions and rules as a new order (api/quote.js), then applies the admin's
//                                                    manual overrides. Answers { lines, totals, warnings }.
//   { action: 'cost', lines }                        fills in the supplier cost of lines that have none (orders sent before costs were saved), from today's price lists.
//                                                    Customer prices are NOT touched. Answers { lines, totals, filled, missing }.
//   { action: 'sheet', customer, lines, notes }      the supplier order sheet (.xlsx, our cost) for a version of the order, as base64.
// The caller must send its Supabase session (Authorization: Bearer <access token>) and be an admin (is_admin()). Nothing is saved
// here: the admin page saves the version itself (table order_versions, migration 35), where the database checks the admin again.
import { withEstimates, withCatalog, checkSizes, costLine, markupOf } from './quote.js';
import { orderWorkbookBuffer } from './_orderSheet.js';
import { assignRemotes, REMOTE_NAME } from '../src/lib/remote.js';
import { tooLarge, LIMITS } from './_guard.js';
import { MAX_QTY } from '../src/lib/limits.js';

const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
const okMoney = (v) => v === null || (Number.isFinite(v) && v >= 0 && v < 1e6);

export async function isAdmin(req, env = process.env, fetchFn = fetch) {
  const token = String(req.headers?.authorization || '').replace(/^Bearer\s+/i, '');
  const url = env.SUPABASE_URL, key = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
  if (!token || !url || !key) return false;
  try {
    const res = await fetchFn(`${url}/rest/v1/rpc/is_admin`, { method: 'POST', headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: '{}' });
    return res.ok && (await res.json()) === true;
  } catch { return false; }
}

// Checks the lines an admin sends. Returns { error } or { lines }.
export function checkLines(lines) {
  if (!Array.isArray(lines) || !lines.length) return { error: 'An order needs at least one item.' };
  if (lines.length > LIMITS.items) return { error: `An order can have at most ${LIMITS.items} items.` };
  const out = [];
  for (const [i, l] of lines.entries()) {
    if (!l || typeof l !== 'object') return { error: `Item ${i + 1} is not valid.` };
    const qty = parseInt(l.qty, 10);
    if (!(qty >= 1 && qty <= MAX_QTY)) return { error: `Item ${i + 1}: quantity must be 1 to ${MAX_QTY}.` };
    const w = num(l.width), h = num(l.length);
    if (l.width != null && !(w > 0 && w < 1000)) return { error: `Item ${i + 1}: the width is not valid.` };
    if (l.length != null && !(h > 0 && h < 1000)) return { error: `Item ${i + 1}: the length is not valid.` };
    const po = num(l.priceOverride), co = num(l.costOverride);
    if (!okMoney(po) || !okMoney(co)) return { error: `Item ${i + 1}: a manual price or cost is not valid.` };
    const mo = num(l.markupOverride);
    if (mo !== null && !(Number.isFinite(mo) && mo >= 0 && mo <= 1000)) return { error: `Item ${i + 1}: the markup must be 0 to 1000 percent.` };
    if (l.remoteOverride && !REMOTE_NAME[l.remoteOverride]) return { error: `Item ${i + 1}: unknown remote.` };
    out.push({ ...l, qty, width: l.width == null ? l.width : w, length: l.length == null ? l.length : h, priceOverride: po, costOverride: co, markupOverride: mo });
  }
  return { lines: out };
}

// After the lookups: the admin's manual price and cost win; else a markup the admin set for this order (or item) prices the item from its cost
// (price = cost x (1 + markup %), to the whole dollar); the remote override replaces the automatic remote. Pure, for the tests.
export function applyOverrides(lines) {
  let total = 0, costTotal = 0, byEmail = 0;
  const out = lines.map((l) => {
    let { price, cost, remote } = l;
    if (l.priceOverride != null) price = { kind: 'price', unit: l.priceOverride, checked: true, manual: true, computedUnit: price?.kind === 'price' ? price.unit : null };
    if (l.costOverride != null) cost = { unit: l.costOverride, checked: true, manual: true, computedUnit: cost?.unit ?? null };
    if (l.priceOverride == null && l.markupOverride != null && cost?.unit > 0) price = { kind: 'price', unit: Math.round(cost.unit * (1 + l.markupOverride / 100)), checked: true, byMarkup: l.markupOverride, computedUnit: price?.kind === 'price' ? price.unit : null };
    if (remote && l.remoteOverride) remote = { ...remote, type: l.remoteOverride, name: REMOTE_NAME[l.remoteOverride], auto: remote.name };
    const q = Math.max(1, Number(l.qty) || 1);
    if (price?.kind === 'price') total += price.unit * q; else byEmail += 1;
    if (cost?.unit != null) costTotal += cost.unit * q;
    const { markup } = markupOf(price, cost, l);
    return { ...l, price, cost, markup, ...(remote ? { remote } : {}) };
  });
  return { lines: out, totals: { total: Math.round(total * 100) / 100, costTotal: Math.round(costTotal * 100) / 100, byEmail } };
}

export async function handleAdminOrder(req, res, deps = {}) {
  const env = deps.env || process.env, fetchFn = deps.fetch || fetch;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (tooLarge(req, LIMITS.orderBytes)) return res.status(413).json({ error: 'That order is too large.' });
  if (!(await (deps.isAdmin || isAdmin)(req, env, fetchFn))) return res.status(403).json({ error: 'Only admins can do this. Sign in again if you were signed out.' });

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const checked = checkLines(body.lines);
  if (checked.error) return res.status(400).json({ error: checked.error });

  try {
    if (body.action === 'price') {
      const sizeProblem = await (deps.checkSizes || checkSizes)(checked.lines, env, fetchFn);
      const { lines: named } = await (deps.withCatalog || withCatalog)(checked.lines, env);          // a changed color gets its name, code and price group from the catalog
      const { lines: priced } = await (deps.withEstimates || withEstimates)(named, env);
      const { lines, totals } = applyOverrides(assignRemotes(priced));
      return res.status(200).json({ lines, totals, warnings: sizeProblem ? [sizeProblem.replace(/ Please change the size and send again\.$/, '')] : [] });
    }
    if (body.action === 'cost') {
      let filled = 0, missing = 0;
      const out = await Promise.all(checked.lines.map(async (l) => {
        if (l.cost?.unit != null) return l;
        const c = await (deps.costLine || costLine)(l, env);
        if (c.unit == null) { if (l.price?.kind === 'price') missing += 1; return l; }
        filled += 1;
        const cost = { ...c, backfilled: true };
        return { ...l, cost, ...markupOf(l.price, cost, l) };
      }));
      const { lines, totals } = applyOverrides(out);
      return res.status(200).json({ lines, totals, filled, missing });
    }
    if (body.action === 'sheet') {
      const lines = checked.lines;
      const total = lines.reduce((n, l) => (l.price?.kind === 'price' ? n + l.price.unit * l.qty : n), 0);
      const byEmail = lines.filter((l) => l.price?.kind !== 'price').length;
      const buf = await orderWorkbookBuffer(body.customer || {}, lines, String(body.notes || ''), { total, byEmail });
      return res.status(200).json({ base64: buf.toString('base64') });
    }
    return res.status(400).json({ error: 'Unknown action.' });
  } catch (err) {
    console.error('[api/admin-order]', err);
    return res.status(500).json({ error: 'Something went wrong working out the order. Try again.' });
  }
}

export default function handler(req, res) { return handleAdminOrder(req, res); }
