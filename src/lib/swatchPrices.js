// Prices under every swatch, and the price tiers the color picker groups colors into.
// One database call per color list (estimate_prices_for_swatches, migration 41) answers the customer price of every color at once.
// Until that function exists, or when it fails, the picker simply shows no prices and no tiers.
import { createContext, useContext, useEffect, useState } from 'react';

const BASE = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Before the customer enters a size, prices are shown for this window (KAJ, Dec 16 2026).
export const DEFAULT_SIZE = { w: 36, h: 60 };

// Tier names, cheapest first (KAJ chose these, Dec 16 2026).
export const TIER_NAMES = ['Standard', 'Premium', 'Designer'];
export const TIER_NOTES = ['Our everyday fabrics', 'Richer weaves and finishes', 'Our most distinctive fabrics'];

// A color's tier, from its price at the default size against the cheapest color in the same list:
// within 6% is the first tier, 6% to 15% the second, more than 15% the third. When every color is within 7%, there are no tiers.
export function tiersOf(prices) {
  const vals = Object.values(prices).filter((p) => p > 0);
  if (vals.length < 2) return null;
  const lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi / lo - 1 < 0.07) return null;
  const tiers = {};
  for (const [id, p] of Object.entries(prices)) {
    if (!(p > 0)) continue;
    const r = p / lo - 1;
    tiers[id] = r < 0.06 ? 0 : r < 0.15 ? 1 : 2;
  }
  return tiers;
}

// What the shell tells every color step: which line, the options that change a price, and the size (null = not entered yet).
export const SwatchPriceContext = createContext(null);

const cache = new Map();
async function fetchPrices(line, ids, options, w, h, signal) {
  const key = JSON.stringify([line, ids, options, w, h]);
  if (cache.has(key)) return cache.get(key);
  const res = await fetch(`${BASE}/rest/v1/rpc/estimate_prices_for_swatches`, {
    method: 'POST', signal,
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_line: line, p_swatch_ids: ids, p_options: options, p_width: w, p_height: h }),
  });
  if (!res.ok) throw new Error(`swatch prices failed (${res.status})`);
  const out = await res.json();
  cache.set(key, out);
  return out;
}

// { prices: {id: price}, tiers: {id: 0|1|2} | null, sized } for these colors. Prices are at the customer's size, or the default size;
// tiers are always worked out at the default size, so a color never changes tier as the size is typed.
export function useSwatchPrices(ids) {
  const ctx = useContext(SwatchPriceContext);
  const [state, setState] = useState({ key: '', prices: {}, tiers: null });
  const w = ctx?.width || DEFAULT_SIZE.w, h = ctx?.height || DEFAULT_SIZE.h;
  const key = ctx && !ctx.off && ids.length ? JSON.stringify([ctx.line, ids, ctx.options, w, h]) : '';
  useEffect(() => {
    if (!key) return undefined;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const atDefault = fetchPrices(ctx.line, ids, ctx.options, DEFAULT_SIZE.w, DEFAULT_SIZE.h, ctl.signal);
        const atSize = (w === DEFAULT_SIZE.w && h === DEFAULT_SIZE.h) ? atDefault : fetchPrices(ctx.line, ids, ctx.options, w, h, ctl.signal);
        const [d, s] = await Promise.all([atDefault, atSize]);
        setState({ key, prices: s || {}, tiers: tiersOf(d || {}) });
      } catch (e) {
        if (e.name !== 'AbortError') setState({ key, prices: {}, tiers: null });
      }
    }, 300);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  // while new prices load the last ones stay, so the price under each swatch never blinks away (no line of swatches changes height)
  return { prices: key ? state.prices : {}, tiers: state.tiers, sized: !!ctx?.width, enabled: !!ctx && !ctx.off };
}
