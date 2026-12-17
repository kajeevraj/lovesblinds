import { getSwatch, swatchesFor } from '../data/swatchData.js';
import { makePick } from '../components/SwatchPicker.jsx';

// The color in `family` closest to `near` (a color family like 'White'), else a plain light neutral, else the first one.
// Used when the customer switches fabric type (Solar to Blackout, Light filtering to Blackout): the shade keeps its color as closely as
// the new range allows instead of falling back to a sample that isn't that fabric at all.
export function likeSwatch(lineKey, family, near = null, avoid = null) {
  const list = swatchesFor(lineKey, family).filter((x) => x.id !== avoid);
  return list.find((x) => near && x.colorFamily === near) || list.find((x) => x.colorFamily === 'White' || x.colorFamily === 'Cream/Ivory') || list[0] || null;
}

// The same pick moved to another fabric type: the nearest color there, as a pick with the same role (null when that range is empty).
export function pickInFamily(lineKey, family, pick, role = null) {
  if (!family) return null;
  const cur = pick ? getSwatch(pick.swatchId, pick.fabricId) : null;
  if (cur && cur.family === family) return pick;
  const sw = likeSwatch(lineKey, family, cur?.colorFamily);
  return sw ? makePick(sw, role ?? pick?.role ?? null) : null;
}
