// How a color's fabric tile (scripts/build-fabric-tiles.mjs -> src/data/fabricTiles.json) is put on a shade drawn in CSS: only custom properties, so the
// style's own CSS class (src/styles.css, .ph-k-*) decides how the layers stack and how they move (a zebra's front layer slides, shangri-la vanes turn).
export function tileStyle(t) {
  if (!t) return null;
  const st = { backgroundColor: t.c, '--fab': `url(${t.f})`, '--fw': `${t.w}px`, '--fh': `${t.h}px` };
  if (t.a) { st['--front'] = `url(${t.a})`; st['--zs'] = `${t.s}px`; }                // zebra: front layer and its sheer band's height
  if (t.sf) { st['--face'] = `url(${t.sf})`; st['--vn'] = t.v; st['--vk'] = t.k; }      // shangri-la: the face sheer, the vane cloth's color and strength
  return st;
}
