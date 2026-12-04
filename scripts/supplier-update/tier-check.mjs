// Reading our price grids for the price-tier check: what does our grid charge at 36 x 48 and 96 x 96 (the two sizes the portal quotes)?
// Grid cost is the supplier cost, the portal quotes its own price: only the ORDER of the tiers is compared, never the amounts.
export const PRODUCT_SCOPE = {
  19: { line: 'roller', family: 'solar', label: 'Solar' }, 20: { line: 'roller', family: 'blackout', label: 'Blackout' }, 21: { line: 'roller', family: 'screen-view', label: 'Screen View' },
  22: { line: 'zebra', label: 'Zebra' }, 30: { line: 'shangri-la', label: 'Shangri-La' },
  26: { line: 'cellular', variant: 'standard', label: 'Cellular' }, 27: { line: 'cellular', variant: 'top-down-bottom-up', label: 'Cellular top-down/bottom-up' }, 28: { line: 'cellular', variant: 'day-night', label: 'Cellular day & night' },
};
// cost at (w, h): the first axis value at or above the size (the portal's 96 wide needs a 99 column on some grids)
export function gridCostAt(G, w, h) {
  if (!G) return null;
  const rv = G.rows_are === 'width' ? w : h, cv = G.rows_are === 'width' ? h : w;
  const ri = G.row_axis.findIndex((x) => x >= rv), ci = G.col_axis.findIndex((x) => x >= cv);
  if (ri < 0 || ci < 0) return null;
  const v = G.cost[ri * G.col_axis.length + ci];
  return typeof v === 'number' ? v : null;
}
// the chain (cord) grid of a fabric
export function fabricGrid(target, fabricId) {
  const ids = new Set((target.gridFabrics || []).filter((x) => x.fabric_id === fabricId).map((x) => x.grid_id));
  const c = (target.grids || []).filter((g) => ids.has(g.id));
  return c.find((g) => g.systems.includes('cord')) || c[0] || null;
}
export const fabricCost = (target, fabricId) => { const G = fabricGrid(target, fabricId); return G ? { c36: gridCostAt(G, 36, 48), c96: gridCostAt(G, 96, 96) } : { c36: null, c96: null }; };
export function cellularGrid(target, variant, family) {
  return (target.grids || []).find((g) => g.line_id === 'cellular' && g.scope === 'line' && g.variant === variant && g.lining === family) || null;
}

// Does the ORDER of the portal's price tiers match the order of our price grids for the starred (already on the site) colors of each tier?
// -> [{ product, label, rows: [{ p36, p96, onSite, groups: [{ name, c36, c96 }], newCount }], flips: [text] }]
export function verifyTiers({ target, tiers, siteFor }) {
  const fabricById = new Map(target.fabrics.map((f) => [f.id, f]));
  const out = [];
  for (const [pid, sc] of Object.entries(PRODUCT_SCOPE)) {
    const rows = [];
    for (const t of tiers.filter((x) => String(x.product) === pid)) {
      const stars = t.codes.filter((c) => c.star).map((c) => siteFor(sc.line, c.code)).filter((x) => x && (!sc.family || x.family === sc.family));
      const groups = [];
      if (sc.line === 'cellular') {
        for (const fam of [...new Set(stars.map((x) => x.family))]) { const G = cellularGrid(target, sc.variant, fam); groups.push({ name: `${fam} (${sc.variant})`, c36: gridCostAt(G, 36, 48), c96: gridCostAt(G, 96, 96) }); }
      } else for (const f of [...new Set(stars.map((x) => x.fabric_id))]) groups.push({ name: fabricById.get(f)?.collection_name || f, ...(({ c36, c96 }) => ({ c36, c96 }))(fabricCost(target, f)) });
      rows.push({ p36: t.p36, p96: t.p96, onSite: stars.length, groups, newCount: t.codes.filter((c) => !c.star).length });
    }
    const flips = [];
    const cost = (r, k) => { const v = r.groups.map((g) => g[k]).filter((x) => x != null); return v.length ? Math.min(...v) : null; };
    for (const [pk, ck, label] of [['p36', 'c36', '36 x 48'], ['p96', 'c96', '96 x 96']]) {
      const withCost = rows.filter((r) => r[pk] > 0 && cost(r, ck) != null);
      for (let i = 0; i < withCost.length; i++) for (let j = 0; j < withCost.length; j++) {
        const a = withCost[i], b = withCost[j];
        if (a[pk] < b[pk] * 0.995 && cost(a, ck) > cost(b, ck) * 1.005) flips.push(`at ${label} the portal charges ${a[pk]} (tier ${a.p36}/${a.p96}) less than ${b[pk]} (tier ${b.p36}/${b.p96}), but our grid costs ${cost(a, ck).toFixed(2)} vs ${cost(b, ck).toFixed(2)}`);
      }
    }
    if (rows.length) out.push({ product: pid, label: sc.label, line: sc.line, rows, flips });
  }
  return out;
}
