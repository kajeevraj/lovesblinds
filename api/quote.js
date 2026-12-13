import { Resend } from 'resend';
import { summarize, describeItem, describeInternal, displayNameOf, DREAM_STYLE_NAMES } from '../src/lib/selectionText.js';
import { lineDetails } from '../src/lib/lineDetails.js';
import { priceRequestFromItem, runEstimate } from '../src/lib/priceRequest.js';
import { pricingOptions } from '../src/lib/drive.js';
import { assignRemotes } from '../src/lib/remote.js';
import { isZigbeeItem, isHubLine, HUB_DEFAULT_PRICE } from '../src/lib/hub.js';
import { addressLine } from '../src/data/countries.js';
import { checkSize, limitLineFor } from '../src/lib/limits.js';
import { formatInches } from '../src/lib/inches.js';
import { orderWorkbookBuffer } from './_orderSheet.js';
import { normalizeCode, evaluatePromo, redeemPromo, reasonText } from './_promo.js';
import { LIMITS, SPAM_TRAP, clientIp, digest, tooLarge, friendly, rateLimit, validateOrder, oneLine } from './_guard.js';

const BUSINESS_NAME    = "Loves Blinds and Window Treatments";
const BUSINESS_PHONE   = "262-434-0949";
const BUSINESS_EMAIL   = "loveblindswindows@gmail.com";
const INTERNAL_TO      = "loveblindswindows@gmail.com";

// ── per-line wording ─────────────────────────────────────────────────────────
// description: customer wording (display name + code). internalDescription: supplier collection, color name and
// code plus the display name, for our own email and spreadsheet only.
const rolePrefix = (p, multi) => (multi && p.role ? `${p.role}: ` : '');
function codeCell(line) {
  const picks = line.internalPicks || [];
  if (!picks.length) return line.code || '';
  return picks.map(p => `${rolePrefix(p, picks.length > 1)}${p.code}`).join(' / ');
}
// The old "Color" cell: supplier collection and color name with the code, as we have always received it.
function supplierColorCell(line) {
  const picks = line.internalPicks || [];
  if (!picks.length) return line.colorName || line.code || '';
  return picks.map(p => {
    const name = p.line === 'cellular' && p.supplierColor ? p.supplierColor : [p.collection, p.supplierColor].filter(Boolean).join(' ');
    return `${rolePrefix(p, picks.length > 1)}${name} (${p.code})`;
  }).join(' / ');
}
function nameCell(line) {
  const picks = line.internalPicks || [];
  return picks.map(p => `${rolePrefix(p, picks.length > 1)}${p.displayName}${p.style ? ` (${DREAM_STYLE_NAMES[p.style] || 'Style'} / Style ${p.style})` : ''}`).join(' / ');
}

// ── estimates ─────────────────────────────────────────────────────────────────
// The browser says what estimate the customer saw, but we work every estimate out again here, with the same database function
// and the same rules the product pages use, so what goes into the emails and the sheet is never just what a browser claimed.
// If the lookup fails, the estimate the customer saw is used and marked as unchecked.

const money = (n) => `$${Number(n).toLocaleString('en-US')}`;
export const EMAIL_PRICE = 'Price by email';
export const ESTIMATE_NOTE = "This is an estimate. We'll confirm details and your final price within 48 hours.";

const kindOf = (res) => {
  if (!res || res.error) return 'email';
  if (res.price_on_request) return 'request';
  if (res.price != null) return 'price';
  if (res.custom_size) return 'custom';
  return 'email';
};

// The Zigbee hub is a flat selling price from the database (zigbee_hub_price), never the browser's figure. Quantity is always 1 when an order arrives.
export async function hubUnitPrice(env = process.env, fetchFn = fetch) {
  const url = env.SUPABASE_URL, key = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return { unit: HUB_DEFAULT_PRICE, checked: false };
  try {
    const res = await fetchFn(`${url}/rest/v1/rpc/zigbee_hub_price`, { method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: '{}' });
    const j = res.ok ? await res.json() : null;
    return j && Number(j.price) > 0 ? { unit: Number(j.price), checked: true } : { unit: HUB_DEFAULT_PRICE, checked: false };
  } catch { return { unit: HUB_DEFAULT_PRICE, checked: false }; }
}

// A hub line is kept only once, and only when some other line really uses a Zigbee motor.
export function cleanHubLines(lines) {
  const zigbee = lines.some((l) => !isHubLine(l) && isZigbeeItem(l));
  let kept = false;
  return lines.filter((l) => { if (!isHubLine(l)) return true; if (!zigbee || kept) return false; kept = true; return true; }).map((l) => (isHubLine(l) ? { ...l, qty: 1 } : l));
}

export async function estimateLine(line, env = process.env) {
  if (isHubLine(line)) { const h = await hubUnitPrice(env); return { kind: 'price', unit: h.unit, checked: h.checked }; }
  const sent = line.estimate && line.estimate.kind === 'price' && Number(line.estimate.unit) > 0 ? { kind: 'price', unit: Number(line.estimate.unit) } : { kind: line.estimate?.kind === 'loading' ? 'email' : (line.estimate?.kind || 'email'), unit: null };
  // the same public function the product pages call (it answers only price / custom size / price on request), so the public key is enough
  const url = env.SUPABASE_URL, key = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
  const req = priceRequestFromItem({ id: line.category }, { selection: line.selection, mech: line.mechId, width: line.width, length: line.length });
  if (!req || !url || !key) return { ...sent, checked: false };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), LOOKUP_TIMEOUT_MS);
  try {
    const r = await runEstimate(req, url, key, fetch, ctl.signal);
    const kind = kindOf(r);
    return { kind, unit: kind === 'price' ? r.price : null, checked: true, browserUnit: sent.unit };
  } catch (err) {
    console.error('[api/quote] estimate lookup failed, using what the customer saw:', err?.message || err);
    return { ...sent, checked: false };
  } finally { clearTimeout(timer); }
}

// Our cost for one window (supplier cost, before the markup) for the order sheet, which is what we send the supplier.
// Server only: the cost functions answer the service role key and nobody else. { unit, checked }; unit is null when the
// database has no cost for it (price by email, a custom size) or the lookup failed.
export async function runCost(req, base, key, fetchFn = fetch, signal) {
  const call = async (fn, body) => {
    const res = await fetchFn(`${base}/rest/v1/rpc/${fn}`, { method: 'POST', signal, headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(`${fn} failed (${res.status})`);
    return res.json();
  };
  if (req.kind === 'curtain') {
    return call('order_cost_curtain', { p_swatch: req.swatchId, p_options: req.options, p_width: req.width, p_height: req.height, p_hardware: req.hardware ? req.hardware.options : null, p_hardware_width: req.hardware ? req.hardware.width : null });
  }
  return call('order_cost_for_swatch', { p_line: req.line, p_swatch_id: req.swatchId, p_options: req.options, p_width: req.width, p_height: req.height });
}

export async function costLine(line, env = process.env) {
  if (isHubLine(line)) { const h = await hubUnitPrice(env); return { unit: h.unit, checked: h.checked }; }   // the hub is a flat amount with no markup
  const url = env.SUPABASE_URL, key = env.SUPABASE_SERVICE_ROLE_KEY;
  const req = priceRequestFromItem({ id: line.category }, { selection: line.selection, mech: line.mechId, width: line.width, length: line.length });
  if (!req || !url || !key) return { unit: null, checked: false };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), LOOKUP_TIMEOUT_MS);
  try {
    const r = await runCost(req, url, key, fetch, ctl.signal);
    return { unit: r && Number(r.cost) > 0 ? Number(r.cost) : null, checked: true };
  } catch (err) {
    console.error('[api/quote] cost lookup failed, the order sheet shows no cost for this line:', err?.message || err);
    return { unit: null, checked: false };
  } finally { clearTimeout(timer); }
}

// Returns the lines with `.price = { kind, unit, checked }` (what the customer pays), `.cost = { unit, checked }` (what we pay
// the supplier, for the order sheet) and the customer totals.
// The markup this order was priced at (customer price over our cost), saved on the line so later changes to the markup never
// rewrite what an old order earned. The hub is a flat selling price, so it has none.
export function markupOf(price, cost, line) {
  if (isHubLine(line) || price?.kind !== 'price' || !(price.unit > 0) || !(cost?.unit > 0)) return {};
  return { markup: Math.round((price.unit / cost.unit) * 1000) / 1000 };
}

export async function withEstimates(lines, env = process.env) {
  const priced = await Promise.all(lines.map(async (l) => {
    const [price, cost] = await Promise.all([estimateLine(l, env), costLine(l, env)]);
    return { ...l, price, cost, ...markupOf(price, cost, l) };
  }));
  let total = 0, byEmail = 0;
  for (const l of priced) {
    if (l.price.kind === 'price') total += l.price.unit * Math.max(1, Number(l.qty) || 1);
    else byEmail += 1;
  }
  return { lines: priced, total, byEmail };
}

// "$226 each · $678 for 3", "$226", or "Price by email"
export function priceText(l) {
  const q = Math.max(1, Number(l.qty) || 1);
  if (l.price?.kind !== 'price') return EMAIL_PRICE;
  return q > 1 ? `${money(l.price.unit)} each · ${money(l.price.unit * q)} for ${q} blinds` : money(l.price.unit);
}
export const totalText = (t) => (t.total > 0 ? money(t.total) : EMAIL_PRICE);

// ── xlsx ─────────────────────────────────────────────────────────────────────
// The order sheet follows our IABAT template (api/_orderSheet.js). It is what we send the supplier, so its prices are our cost
// (line.cost), never the customer's marked-up price. The room and window are what the customer saw; the supplier price group,
// color name and code come from the catalog lookup above.
export { buildOrderWorkbook as buildWorkbook, orderWorkbookBuffer } from './_orderSheet.js';

// ── HTML snippets ─────────────────────────────────────────────────────────────

const esc = (v) => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const sizeText = (l) => (l.width ? `${esc(formatInches(l.width))}"W × ${esc(formatInches(l.length))}"H` : '');

// Customer email: description (display name + code). Internal email: internalDescription (supplier data too).
// Each item ends with its estimate for one window and the total for all of them.
export function lineListHtml(lines, internal = false) {
  const cell = 'padding:3px 0;vertical-align:top;font-size:14px;line-height:1.4';
  const row = (label, value, note) => `<tr><td style="${cell};color:#7a7367;width:130px;padding-right:10px">${esc(label)}</td><td style="${cell};color:#2c2c2a">${value}${note ? `<div style="font-size:12px;color:#7a7367">${esc(note)}</div>` : ''}</td></tr>`;
  return lines.map((l, i) => {
    const q = Math.max(1, Number(l.qty) || 1);
    const hub = isHubLine(l);
    const d = lineDetails(l, { internal });
    const unchecked = internal && l.price && !l.price.checked && l.price.kind === 'price' ? ' (estimate as shown in the browser; could not be re-checked)' : '';
    const differs = internal && l.price?.checked && l.price.browserUnit && l.price.kind === 'price' && l.price.browserUnit !== l.price.unit ? ` (customer's browser showed ${esc(money(l.price.browserUnit))})` : '';
    const where = [l.roomLabel, l.windowLabel].filter(Boolean).join(' - ');
    const facts = [
      row(hub ? 'Quantity' : 'Blinds', esc(q)),
      l.width ? row('Size', `${sizeText(l)}`) : '',
      where ? row('Room', esc(where)) : '',
      l.remote ? row('Remote', esc(l.remote.name)) : '',
    ].join('');
    const opts = d.rows.map((r) => row(r.label, esc(r.value), r.note)).join('');
    const money2 = l.price ? row('Estimate', `<strong>${esc(priceText(l))}</strong>${esc(unchecked)}${esc(differs)}`) : '';
    const cost = internal && l.cost ? row('Our cost', l.cost.unit != null ? `${esc(money(l.cost.unit))} each` : 'check supplier price') : '';
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2ddd3;border-radius:6px;margin:0 0 12px;border-collapse:separate"><tr><td style="padding:9px 14px;background:#f6f3ec;border-radius:6px 6px 0 0;font-family:Georgia,serif;font-size:15px;color:#2c2c2a"><strong>${i + 1}. ${esc(d.title)}</strong></td></tr>` +
      `<tr><td style="padding:8px 14px 10px"><table role="presentation" cellpadding="0" cellspacing="0" width="100%">${facts}${opts ? `<tr><td colspan="2" style="padding:4px 0"><div style="border-top:1px solid #eee9df"></div></td></tr>${opts}` : ''}<tr><td colspan="2" style="padding:4px 0"><div style="border-top:1px solid #eee9df"></div></td></tr>${money2}${cost}</table></td></tr></table>`;
  }).join('');
}

// The whole shipping address, one part per line. Older orders (and old browsers) send one line in `shipTo`.
function addressHtml(customer) {
  const a = customer.address;
  if (!a) return customer.shipTo ? esc(customer.shipTo) : '';
  const cityLine = [a.city, [a.state, a.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return [a.street, a.apt, cityLine, a.country].filter(Boolean).map(esc).join('<br>');
}

function totalsHtml(totals, withNote, internal = false) {
  if (!totals) return '';
  const off = Number(totals.discount) > 0 && totals.total > 0 ? Math.min(Number(totals.discount), totals.total) : 0;
  const promo = off > 0
    ? `<p style="margin:12px 0 0">Subtotal: ${esc(money(totals.total))}<br>Promo code <strong>${esc(totals.promoCode)}</strong>: −${esc(money(off))}</p>`
    : (internal && totals.promoCode ? `<p style="margin:12px 0 0">Promo code <strong>${esc(totals.promoCode)}</strong> was entered but did not apply.</p>` : '');
  return promo + `<p style="margin:${off > 0 ? 4 : 12}px 0 0"><strong>Estimated total: ${esc(totalText({ ...totals, total: totals.total - off }))}</strong>` +
    (totals.total > 0 && totals.byEmail > 0 ? `<br>Plus ${totals.byEmail} item${totals.byEmail === 1 ? '' : 's'} priced by email` : '') +
    `</p>` + (withNote ? `<p style="color:#4a423a">${esc(ESTIMATE_NOTE)}</p>` : '');
}

export function internalEmailHtml(customer, lines, notes, totals) {
  return `
        <h2 style="font-family:Georgia,serif;color:#2c2c2a">New order</h2>
        <p>
          <strong>Name:</strong> ${esc(customer.name)}<br>
          <strong>Email:</strong> ${esc(customer.email)}<br>
          ${customer.phone       ? `<strong>Phone:</strong> ${esc(customer.phone)}<br>` : ''}
          ${addressHtml(customer) ? `<strong>Ship to:</strong><br>${addressHtml(customer)}<br>` : ''}
          ${customer.callTime    ? `<strong>Best time to call:</strong> ${esc(customer.callTime)}<br>` : ''}
          ${customer.measureMethod ? `<strong>Measurement:</strong> ${esc(customer.measureMethod)}` : ''}
          ${customer.enteredBy ? `<br><strong>Entered by:</strong> ${esc(customer.enteredBy)} (an admin, for the customer)` : ''}
        </p>
        ${lines.some((l) => l.remote?.over16) ? '<p style="color:#b3261e"><strong>Flag: over 16 motorized shades in one room (the 16 channel remote is not enough).</strong></p>' : ''}
        <h3 style="font-family:Georgia,serif;color:#2c2c2a">Items (${lines.length})</h3>
        ${lineListHtml(lines, true)}
        ${totalsHtml(totals, false, true)}
        ${notes ? `<p><strong>Notes:</strong> ${esc(notes)}</p>` : ''}
        <p style="color:#666;font-size:13px">Full order sheet attached as Excel. Estimates are what the customer was shown, worked out again on our server.</p>
      `;
}

export function customerEmailHtml(customer, lines, notes, totals) {
  return `
          <h2 style="font-family:Georgia,serif;color:#2c2c2a">Thanks, ${esc(customer.name)}!</h2>
          <p>We've received your order and will email your final price to
          <strong>${esc(customer.email)}</strong> within 48 hours.</p>
          ${addressHtml(customer) ? `<p><strong>Shipping to:</strong><br>${addressHtml(customer)}</p>` : ''}
          <h3 style="font-family:Georgia,serif;color:#2c2c2a">What you requested</h3>
          ${lineListHtml(lines)}
          ${totalsHtml(totals, true)}
          ${notes ? `<p><strong>Notes:</strong> ${esc(notes)}</p>` : ''}
          <p>Questions in the meantime? Call us at ${BUSINESS_PHONE} or reply to this email.</p>
          <p style="color:#888;font-size:12px">${BUSINESS_NAME}</p>
        `;
}

// ── catalog lookup ────────────────────────────────────────────────────────────
// The browser sends what the customer saw, but supplier codes and names in our own email and spreadsheet come from the
// catalog in Supabase (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY, server side only). If the lookup fails for any reason,
// or a swatch is not found, that part of the order falls back to the payload, so an order always arrives.

const LOOKUP_TIMEOUT_MS = 4000;

export async function lookupSwatches(ids, env = process.env) {
  const url = env.SUPABASE_URL, key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || ids.length === 0) return null;
  const list = ids.map(id => `"${String(id).replace(/"/g, '')}"`).join(',');
  // A color can be in several lines (migration 9/10): same name and code everywhere, one price group per line. The `!fabric_id`
  // hint keeps PostgREST from reading the two paths between swatches and fabrics as one ambiguous relationship.
  const selectOf = (extra) => `id,product_line,family,display_name,${extra}supplier_code,supplier_color_name,styles,fabrics:fabrics!fabric_id(collection_name),swatch_links(product_line,family,fabrics(collection_name))`;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), LOOKUP_TIMEOUT_MS);
  const headers = { apikey: key, Authorization: `Bearer ${key}` };
  try {
    // book_name (migration 30) is asked for first; a project that does not have the column yet answers without it
    let res = await fetch(`${url}/rest/v1/swatches?select=${encodeURIComponent(selectOf('book_name,'))}&id=in.(${encodeURIComponent(list)})`, { headers, signal: ctl.signal });
    if (!res.ok && res.status === 400) res = await fetch(`${url}/rest/v1/swatches?select=${encodeURIComponent(selectOf(''))}&id=in.(${encodeURIComponent(list)})`, { headers, signal: ctl.signal });
    if (!res.ok) throw new Error(`catalog lookup failed (${res.status})`);
    const rows = await res.json();
    // which name customers see: the site-wide switch (site_settings 'color_names': 'book' or 'ours', default 'book'). The book name is used when the color has one.
    let mode = 'book';
    try {
      const m = await fetch(`${url}/rest/v1/site_settings?select=value&id=eq.color_names`, { headers, signal: ctl.signal });
      if (m.ok) { const v = await m.json(); if (Array.isArray(v) && v[0]?.value === 'ours') mode = 'ours'; }
    } catch { /* the default stands */ }
    return new Map(rows.map(r => [r.id, { ...r, shown_name: mode === 'book' && r.book_name ? r.book_name : r.display_name }]));
  } finally { clearTimeout(timer); }
}

// The price group (supplier collection) and family a pick sits in: the color's own line, or the line it is linked into.
const placementOf = (r, line) => {
  const link = line && line !== r.product_line ? (r.swatch_links || []).find(l => l.product_line === line) : null;
  return link
    ? { line: link.product_line, family: link.family || null, group: link.fabrics?.collection_name }
    : { line: r.product_line, family: r.family || null, group: r.fabrics?.collection_name };
};

// One order line, with every pick it can find in the catalog replaced by the catalog's values, and the text built
// from the picks rebuilt with the same code the browser uses. Returns the line unchanged when there is nothing to do.
// Supplier data (price group, supplier color name) goes to the internal email and spreadsheet only: it is never put back
// into `selection`, which is customer-visible.
export function applyCatalog(line, rows) {
  const picks = line?.selection?.picks;
  if (!rows || !Array.isArray(picks) || picks.length === 0 || !line.productName) return { line, found: 0, total: picks?.length || 0, diffs: [] };
  const diffs = [];
  let found = 0;
  const pub = [];        // customer-safe picks
  const internal = [];   // the same picks with the supplier's price group and color name
  for (const p of picks) {
    const r = rows.get(p.swatchId);
    if (!r) { pub.push(p); internal.push(p); continue; }
    const where = placementOf(r, p.line);
    const styleCode = p.style ? (r.styles || []).find(st => st.style === p.style)?.code : null;
    const next = {
      ...p,
      line: where.line,
      family: where.family,
      displayName: r.shown_name ?? r.display_name,
      code: styleCode || (p.style ? p.code : r.supplier_code),
    };
    found++;
    for (const k of ['code', 'displayName']) {
      if ((p[k] ?? null) !== (next[k] ?? null)) diffs.push(`${p.swatchId}.${k}: sent ${JSON.stringify(p[k] ?? null)}, catalog ${JSON.stringify(next[k] ?? null)}`);
    }
    pub.push(next);
    internal.push({ ...next, fabric: where.group ?? p.fabric, colorName: r.supplier_color_name ?? null });
  }
  if (found === 0) return { line, found, total: picks.length, diffs };
  const selection = { ...line.selection, picks: pub };
  const item = { product: { name: line.productName }, selection };
  const internalItem = { product: { name: line.productName }, selection: { ...line.selection, picks: internal } };
  const sum = summarize(item);
  return {
    found, total: picks.length, diffs,
    line: {
      ...line,
      selection,
      code: sum.codes.length ? sum.codes.join(', ') : (line.code || null),
      codes: sum.codes,
      colorName: sum.colorText || line.colorName,
      description: describeItem(item),
      internalDescription: describeInternal(internalItem),
      internalPicks: internal.map(p => ({ line: p.line, role: p.role, code: p.code, displayName: displayNameOf(p), supplierColor: p.colorName ?? null, collection: p.fabric ?? null, style: p.style })),
      details: sum.parts,
    },
  };
}

// Never throws: any failure returns the lines exactly as they were sent.
export async function withCatalog(lines, env = process.env) {
  try {
    const ids = [...new Set(lines.flatMap(l => (l?.selection?.picks || []).map(p => p.swatchId)).filter(Boolean))];
    if (ids.length === 0) return { lines, source: 'payload (no swatches in the order)' };
    const rows = await lookupSwatches(ids, env);
    if (!rows) return { lines, source: 'payload (catalog lookup not configured)' };
    const out = lines.map(l => applyCatalog(l, rows));
    const missing = out.reduce((n, r) => n + (r.total - r.found), 0);
    for (const r of out) for (const d of r.diffs) console.warn('[api/quote] payload differs from the catalog:', d);
    if (missing) console.warn(`[api/quote] ${missing} picked swatch(es) not found in the catalog; payload values used for them`);
    return { lines: out.map(r => r.line), source: missing ? `catalog (${missing} not found, payload used)` : 'catalog' };
  } catch (err) {
    console.error('[api/quote] catalog lookup failed, using the order as sent:', err?.message || err);
    return { lines, source: 'payload (catalog lookup failed)' };
  }
}

// ── Handler ───────────────────────────────────────────────────────────────────

// The smallest sizes, from the database (size_limits(), migration 13): an item below the smallest we can make is refused here
// as well as on the page. If the function is missing or fails, sizes are not checked (the price function still decides what
// it can price).
export async function checkSizes(lines, env = process.env, fetchFn = fetch) {
  const url = env.SUPABASE_URL, key = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const cache = new Map();
  for (const [i, l] of lines.entries()) {
    if (isHubLine(l)) continue;
    const line = limitLineFor(l.category, l.selection?.section);
    const control = l.mechId ? pricingOptions(l.category, l.mechId, { double: l.selection?.mode === 'double-stack' }).control : '';
    const k = `${line}|${control}`;
    if (!cache.has(k)) {
      cache.set(k, fetchFn(`${url}/rest/v1/rpc/size_limits`, {
        method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_line: line, p_options: control ? { control } : {} }),
      }).then((r) => (r.ok ? r.json() : null)).catch(() => null));
    }
    const limits = await cache.get(k);
    if (!limits) continue;
    const c = checkSize(limits, l.width, l.length);
    if (c.tooSmall.length) return `Item ${i + 1}: ${c.tooSmall.map((t) => t.text).join(' ')} Please change the size and send again.`;
  }
  return null;
}

// Keeps a copy of the order in Supabase (table sent_orders, migration 14; only admins can read it). The email is the order itself,
// so a failure here is logged and never turns a sent order into an error.
export async function storeSentOrder({ customer, lines, notes, totals, customerCopy }, env = process.env, fetchFn = fetch) {
  const url = env.SUPABASE_URL, key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('storage not configured');
  const row = { customer, lines, notes: notes || null, total: totals.total > 0 ? totals.total : null, by_email_count: totals.byEmail || 0, customer_copy: !!customerCopy };
  const post = (body) => fetchFn(`${url}/rest/v1/sent_orders`, {
    method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(body),
  });
  let res;
  if (totals.promoCode && totals.discount > 0) {
    res = await post({ ...row, promo_code: totals.promoCode, discount: totals.discount });
    if (!res.ok && res.status >= 400 && res.status < 500) res = await post(row);          // migration 37 not run yet: keep the order without the promo columns
  } else res = await post(row);
  if (!res.ok) throw new Error(`storing the order failed (${res.status})`);
  try { const j = await res.json(); return Array.isArray(j) ? j[0]?.id || null : null; } catch { return null; }
}

// The admin behind a request (Authorization: Bearer <Supabase access token>): their email when is_admin() says yes, else null.
export async function adminOf(req, env = process.env, fetchFn = fetch) {
  const token = String(req.headers?.authorization || '').replace(/^Bearer\s+/i, '');
  const url = env.SUPABASE_URL, key = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
  if (!token || !url || !key) return null;
  try {
    const h = { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    const ok = await fetchFn(`${url}/rest/v1/rpc/is_admin`, { method: 'POST', headers: h, body: '{}' });
    if (!ok.ok || (await ok.json()) !== true) return null;
    const u = await fetchFn(`${url}/auth/v1/user`, { headers: h });
    const j = u.ok ? await u.json() : null;
    return (j && j.email) || 'admin';
  } catch { return null; }
}

// deps: { env, fetch, resend (an object with emails.send), rateLimit } so the tests can run this without sending anything.
export async function handleQuote(req, res, deps = {}) {
  const env = deps.env || process.env;
  const fetchFn = deps.fetch || fetch;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (tooLarge(req, LIMITS.orderBytes)) return res.status(413).json({ error: friendly('That order is too large to send in one go.') });

  // the hidden field a person never sees: a bot that fills it in is told "ok" and nothing is sent
  if (req.body && typeof req.body === 'object' && req.body[SPAM_TRAP]) return res.status(400).json({ error: friendly('We could not send your order just now.') });

  const checked = validateOrder(req.body);
  if (checked.error) return res.status(400).json({ error: checked.error });
  const { customer, notes } = checked;
  const sentLines = cleanHubLines(checked.lines);
  // An order an admin entered for a customer (Admin > Orders > New order for a customer): the admin's session is checked here, the order
  // is marked with who entered it, the per-email limit does not apply, and the admin chooses whether the customer gets a copy.
  const admin = req.body?.forCustomer === true ? await (deps.adminOf || adminOf)(req, env, fetchFn) : null;
  if (req.body?.forCustomer === true && !admin) return res.status(403).json({ error: 'Only an admin can enter an order for a customer. Sign in again in the admin site.' });
  if (admin) customer.enteredBy = admin;

  if (!env.RESEND_API_KEY) return res.status(500).json({ error: friendly('Our email service is not set up right now.') });

  const limited = admin ? { limited: false } : await (deps.rateLimit || rateLimit)([
    { key: `order:ip:${digest(clientIp(req))}`, limit: LIMITS.orderPerIpHour, windowSeconds: 3600 },
    { key: `order:email:${digest(customer.email)}`, limit: LIMITS.orderPerEmailHour, windowSeconds: 3600 },
  ], env, fetchFn);
  if (limited.limited) return res.status(429).json({ error: friendly('Too many orders were sent from this connection or email address in the last hour.') });

  const sizeProblem = await checkSizes(sentLines, env, fetchFn);
  if (sizeProblem) return res.status(400).json({ error: sizeProblem });

  try {
    const { lines: catalogLines, source } = await withCatalog(sentLines, env);
    const { lines: estimated, total, byEmail } = await withEstimates(catalogLines, env);
    const lines = assignRemotes(estimated);                                                   // the remote and its channels, decided here from the order itself
    const totals = { total, byEmail };
    // a promo code: worked out again here from our own estimates (what the browser showed is only a preview)
    let promo = null, promoError = null;
    const promoCode = normalizeCode(req.body?.promoCode);
    if (promoCode) {
      const r = await (deps.evaluatePromo || evaluatePromo)(promoCode, customer.email, lines, env, fetchFn);
      if (r.ok && r.discount > 0) { promo = r; totals.promoCode = r.code; totals.discount = Math.min(r.discount, total); }
      else { promoError = reasonText(r, promoCode); totals.promoCode = promoCode; totals.discount = 0; }
    }
    console.log(`[api/quote] ${lines.length} line(s), supplier data from ${source}, estimates ${lines.map(l => l.price.checked ? 'checked' : 'unchecked').join('/')}`);
    const xlsxBuffer = await orderWorkbookBuffer(customer, lines, notes || '', totals);

    const resend = deps.resend || new Resend(env.RESEND_API_KEY);
    const date = new Date().toISOString().slice(0, 10);
    const safeName = String(customer.name || 'customer').replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 40);
    const filename = `order-${safeName}-${date}.xlsx`;

    // Internal email: xlsx attached, supplier price groups, color names and codes
    const sentInternal = await resend.emails.send({
      from: "Love's Blinds <quotes@lovesblinds.com>",
      to: INTERNAL_TO,
      replyTo: customer.email,
      subject: oneLine(`New order${admin ? ' (entered by us)' : ''} | ${customer.name}`),
      html: internalEmailHtml(customer, lines, notes, totals),
      attachments: [{ filename, content: xlsxBuffer }],
    });
    // the email service answers { error } instead of throwing: an order is only "sent" if it really was
    if (sentInternal?.error) throw new Error(sentInternal.error.message || 'email failed');

    // Customer confirmation: no xlsx, no supplier data, gated behind an env var
    let customerCopy = env.SEND_CUSTOMER_CONFIRMATION === 'true' && !(admin && req.body?.sendCustomerCopy === false);
    if (customerCopy) {
      const sentCopy = await resend.emails.send({
        from: "Love's Blinds <quotes@lovesblinds.com>",
        to: customer.email,
        subject: "Your order estimate | Love’s Blinds",
        html: customerEmailHtml(customer, lines, notes, totals),
      });
      if (sentCopy?.error) { console.error('[api/quote] customer copy failed:', sentCopy.error.message); customerCopy = false; }     // we have the order; only the copy is missing
    }

    let stored = false, orderId = null;
    for (let attempt = 1; attempt <= 2 && !stored; attempt++) {
      try { orderId = await storeSentOrder({ customer, lines, notes, totals, customerCopy }, env, fetchFn); stored = true; }
      catch (err) { console.error(`[api/quote] order not stored (try ${attempt}; it was emailed to us):`, err?.message || err); }
    }
    if (promo && stored) await redeemPromo({ ...promo, discount: totals.discount }, orderId, customer.email, env, fetchFn);

    return res.status(200).json({ ok: true, customerCopy, stored, enteredByAdmin: !!admin, promo: promo ? { code: promo.code, discount: totals.discount } : null, promoError });
  } catch (err) {
    console.error('[api/quote]', err);
    return res.status(500).json({ error: friendly('We could not send your order just now.') });
  }
}

export default function handler(req, res) { return handleQuote(req, res); }
