// The customer price, calculated in the database. The browser sends the picked colors, the options and the size, and gets back
// only { price, custom_size, price_on_request }: no supplier cost, grid, price group or extra cost ever reaches the page.
import { useEffect, useState } from 'react';

const BASE = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

import { priceRequest, runEstimate } from './priceRequest.js';
export { priceRequest };

export const estimatePrice = (req, signal) => runEstimate(req, BASE, KEY, fetch, signal);

// Live: asks again (after a short pause) whenever the colors, options or size change.
export function usePrice(req) {
  const [state, setState] = useState(null);
  const key = req ? JSON.stringify(req) : '';
  useEffect(() => {
    if (!req) { setState(null); return undefined; }
    const ctl = new AbortController();
    const t = setTimeout(() => {
      estimatePrice(req, ctl.signal).then(setState).catch((e) => { if (e.name !== 'AbortError') setState(null); });
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

// Same request, but never shows an answer for an earlier request: { loading, result }.
// `result` is { price, custom_size, price_on_request } once the answer for exactly this request is in.
export function usePriceState(req) {
  const [state, setState] = useState({ key: '', res: null });
  const key = req ? JSON.stringify(req) : '';
  useEffect(() => {
    if (!req) return undefined;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      estimatePrice(req, ctl.signal).then((res) => setState({ key, res })).catch((e) => { if (e.name !== 'AbortError') setState({ key, res: { error: true } }); });
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!req) return { loading: false, result: null };
  return state.key === key ? { loading: false, result: state.res } : { loading: true, result: null, last: state.res };
}

// The track or rod for curtains ("Add a track or rod"): the database works the price out (hardware_estimate, migration 20) and answers only
// { price } (or { not_available } for a motorized rail with grommet or rod pocket, or { price_on_request }).
export async function estimateHardware(req, signal) {
  const res = await fetch(`${BASE}/rest/v1/rpc/hardware_estimate`, {
    method: 'POST', signal,
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_options: req.options, p_width: req.width }),
  });
  if (!res.ok) throw new Error(`hardware estimate failed (${res.status})`);
  return res.json();
}

// { loading, result } for exactly this request (never an earlier answer)
export function useHardwareState(req) {
  const [state, setState] = useState({ key: '', res: null });
  const key = req ? JSON.stringify(req) : '';
  useEffect(() => {
    if (!req) return undefined;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      estimateHardware(req, ctl.signal).then((res) => setState({ key, res })).catch((e) => { if (e.name !== 'AbortError') setState({ key, res: { error: true } }); });
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!req) return { loading: false, result: null };
  return state.key === key ? { loading: false, result: state.res } : { loading: true, result: null };
}

// Prices of a few alternatives side by side (the control choices: "+$40"): { id: price | null }. Each request is asked once per page.
const altCache = new Map();
export function useAltPrices(reqs) {
  const [state, setState] = useState({ key: '', prices: {} });
  const key = JSON.stringify(reqs);
  useEffect(() => {
    const ids = Object.keys(reqs).filter((id) => reqs[id]);
    if (!ids.length) return undefined;
    let live = true;
    const t = setTimeout(async () => {
      const out = {};
      await Promise.all(ids.map(async (id) => {
        const k = JSON.stringify(reqs[id]);
        if (!altCache.has(k)) altCache.set(k, estimatePrice(reqs[id]).catch(() => null));
        const r = await altCache.get(k);
        out[id] = r && r.price != null ? r.price : null;
      }));
      if (live) setState({ key, prices: out });
    }, 400);
    return () => { live = false; clearTimeout(t); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  // while new prices load, the last ones stay (a price tag never blinks away, so the cards never change height)
  return Object.keys(reqs).some((id) => reqs[id]) ? state.prices : {};
}
