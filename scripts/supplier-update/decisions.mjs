// The owner's rulings on the Dec 2026 dry run (answers of 2026-12-04). The supplier's order form is the source of truth for codes.
// Everything here is applied by buildPlan; nothing else in the plan overrides it.

// Existing site codes that become the portal's code (the color keeps its id, name, photo and history; only supplier_code changes).
// The swatch id keeps the old code on purpose: carts and saved orders point at the id, and the order email reads the CURRENT supplier_code from the catalog.
export const RENAMES = [
  { line: 'roller', from: 'YS190005', to: 'YS19005' },
  { line: 'roller', from: 'YSS-L1-507', to: 'YSSL1-507' },
  { line: 'cellular', from: 'YHC38L11', to: 'YHC38SL11' },
  // PR 25 follow-up (owner's answer): the order form lists these six site cellular colors as YRC38...
  ...['L002', 'L003', 'L012', 'L014', 'L019', 'L022'].map((x) => ({ line: 'cellular', from: `YHC38${x}`, to: `YRC38${x}` })),
];

// Site codes that are no longer on the supplier's order form: hidden (active = false), never deleted. Listed in the report.
export const HIDE = [
  { line: 'zebra', code: 'DZB4301' }, { line: 'zebra', code: 'DZB4303' }, { line: 'zebra', code: 'DZB4304' },
  { line: 'roller', code: 'YB120007' }, { line: 'shangri-la', code: 'YSLL901' },
];

// Portal codes that are NOT added (no clear match on the site, or a duplicate of a code we have)
export const SKIP = [
  ...['SP2604801', 'SP2603501', 'SP2603901', 'SP2605001', 'SP2605401'].map((code) => ({ code, why: 'tailored-Roman SP code with a missing zero (skipped by the owner)' })),
  ...['YS0500007', 'YB10003', 'YB01015'].map((code) => ({ code, why: 'no clear match on the site (skipped by the owner)' })),
  { code: 'YSLP101', why: 'same photo as YSLP1001 with a different name (skipped by the owner)' },
  ...['SP018045', 'SPT261001', 'SP260030004'].map((code) => ({ code, why: 'looks like a typo of another SP code; skipped by the owner (PR 25 follow-up)' })),
];

// Typo candidates the owner has not ruled on: still listed, still not added.
export const OPEN_TYPOS = [];

// Typo candidates the owner ruled are REAL colors (PR 25 follow-up): added like any other new color, not held back as typos.
export const REAL_COLORS = ['YZB207', 'YZB504', 'YRC38L008', 'YRC38L028'];

// The eight BF codes: sold in Shangri-La (same price tier as YSLP102/103/601/603/605/608, visible), hidden in Zebra (no price sheet yet) and in the Butterfly line (not active)
export const BF_PLACEMENTS = { home: 'shangri-la', hiddenIn: ['zebra', 'butterfly'] };
