// The "Apply" button for a promo code at checkout. The browser sends the code and the estimates it is showing; this answers whether the
// code is good and what it takes off. It is only a preview: when the order is sent, api/quote.js checks the code again with its own
// estimates, so nothing here can be used to get a discount the order does not qualify for.
import { LIMITS, clientIp, digest, tooLarge, rateLimit, validEmail } from './_guard.js';
import { normalizeCode, validCode, evaluatePromo, reasonText } from './_promo.js';

const PROMO_BYTES = 60_000;

export async function handlePromo(req, res, deps = {}) {
  const env = deps.env || process.env, fetchFn = deps.fetch || fetch;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (tooLarge(req, PROMO_BYTES)) return res.status(413).json({ ok: false, message: 'That order is too large to check.' });
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const code = normalizeCode(body.code);
  if (!code) return res.status(200).json({ ok: false, message: 'Enter a promo code.' });
  if (!validCode(code)) return res.status(200).json({ ok: false, message: `“${code.slice(0, 30)}” is not a promo code we know. Check the spelling.` });
  const lines = Array.isArray(body.lines) ? body.lines.slice(0, LIMITS.items) : [];
  if (!lines.length) return res.status(200).json({ ok: false, message: 'Add something to your cart first.' });

  // a person guessing codes is slowed down: a handful of tries an hour from one connection
  const limited = await (deps.rateLimit || rateLimit)([{ key: `promo:ip:${digest(clientIp(req))}`, limit: LIMITS.promoPerIpHour, windowSeconds: 3600 }], env, fetchFn);
  if (limited.limited) return res.status(429).json({ ok: false, message: 'Too many tries. Please wait a while, or email us and we will help.' });

  const email = typeof body.email === 'string' && validEmail(body.email) ? body.email.trim() : null;
  const r = await (deps.evaluatePromo || evaluatePromo)(code, email, lines, env, fetchFn);
  if (!r.ok) return res.status(200).json({ ok: false, message: reasonText(r, code) });
  return res.status(200).json({ ok: true, code: r.code, description: r.description || null, kind: r.kind, value: r.value, discount: r.discount });
}

export default function handler(req, res) { return handlePromo(req, res); }
