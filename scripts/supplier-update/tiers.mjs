// The supplier's portal price tiers (data/supplier-update-2026-12/portal-price-tiers.txt): colors in one tier cost the same, so a new color takes the price group of the
// starred (already on the site) colors in its tier for the same portal product.
export const up = (c) => String(c).trim().toUpperCase();
// the portal's own prefixes on cellular codes (LF- light-filtering, BO- blackout) are not part of our code
export const bare = (c) => up(c).replace(/^(BO|LF)-/, '').replace(/\([AB]\)$/, '');

// -> [{ product, p36, p96, n, codes: [{ code, star }], ranges: [{ prefix, from, to }], text }]   (a line such as "all 30 Woven Wood codes" has codes: []; "N001..N059 series" has a range)
export function parseTiers(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue;
    const m = /^(\d+)\|([\d.]*)\/([\d.]*)(?:\s*\(([^)]*)\))?:\s*(.*)$/.exec(line.trim()); if (!m) continue;
    const [, product, p36, p96, paren, rest] = m;
    const n = paren && /(\d+)\s*$/.exec(paren) ? Number(/(\d+)\s*$/.exec(paren)[1]) : null;
    const ranges = [], codes = [];
    if (!/^all\b/i.test(rest)) for (const raw of rest.split(',').map((x) => x.trim()).filter(Boolean)) {
      const star = raw.startsWith('*'), c = raw.replace(/^\*/, '');
      const r = /^([A-Za-z]+)(\d+)\.\.\1?(\d+)\b/.exec(c);
      if (r) { ranges.push({ prefix: r[1].toUpperCase(), from: Number(r[2]), to: Number(r[3]), star }); continue; }
      if (/^[A-Za-z0-9]/.test(c) && !/\.\.|xxx/i.test(c) && !/\//.test(c)) codes.push({ code: c, star });
    }
    out.push({ product, p36: p36 === '' ? null : Number(p36), p96: p96 === '' ? null : Number(p96), n: n ?? codes.length, codes, ranges, text: rest });
  }
  return out;
}

// the cellular order form lists some of our YHC38 colors as YRC38 (LF-YRC38L002 for the site's YHC38L002): one color, two spellings
export const cellAlias = (c) => (/^YRC38/.test(c) ? `YHC38${c.slice(5)}` : c);

// code -> [{ product, tier, star }] over every portal product
export function tiersByCode(tiers) {
  const m = new Map();
  const add = (k, t, star) => { const a = m.get(k) || []; if (!a.some((x) => x.tier === t)) a.push({ product: t.product, tier: t, star }); m.set(k, a); };
  for (const t of tiers) for (const c of t.codes) { const k = bare(c.code); add(k, t, c.star); if (/^YRC38/.test(k)) add(cellAlias(k), t, c.star); }
  return m;
}
// a code that sits in a tier only by a range ("N001..N059 series")
export function inRange(tier, code) {
  const m = /^([A-Z]+)(\d+)$/.exec(up(code)); if (!m) return false;
  return (tier.ranges || []).some((r) => r.prefix === m[1] && Number(m[2]) >= r.from && Number(m[2]) <= r.to);
}
