// The fabric type a link asked for: /products/roller?fabric=blackout (also ?light= or ?type=). Null when none, or not one of `allowed`.
export function wantedFamily(allowed) {
  if (typeof window === 'undefined') return null;
  const q = new URLSearchParams(window.location.search);
  const v = (q.get('fabric') || q.get('light') || q.get('type') || '').toLowerCase().replace(/[\s_]+/g, '-');
  return allowed.includes(v) ? v : null;
}
