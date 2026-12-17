// The fabric type a link asked for: /products/roller?fabric=blackout (also ?light= or ?type=). Null when none, or not one of `allowed`.
export function wantedFamily(allowed) {
  if (typeof window === 'undefined') return null;
  const q = new URLSearchParams(window.location.search);
  const v = (q.get('fabric') || q.get('light') || q.get('type') || '').toLowerCase().replace(/[\s_]+/g, '-');
  return allowed.includes(v) ? v : null;
}

// The ask is used once, when the builder opens: after that the customer's own choice wins. So once the page has read it, the address drops it
// (without a reload or a history entry), and opening the page again, going back, or anything that rebuilds the page can't switch them back.
export function forgetWantedFamily() {
  if (typeof window === 'undefined') return;
  const u = new URL(window.location.href);
  let changed = false;
  for (const k of ['fabric', 'light', 'type']) if (u.searchParams.has(k)) { u.searchParams.delete(k); changed = true; }
  if (changed) window.history.replaceState(window.history.state, '', `${u.pathname}${u.search}${u.hash}`);
}
