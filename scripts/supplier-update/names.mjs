// Customer-facing color names for the Dec 2026 supplier update.
// A name is the portal's own when it is a good one (all words are ordinary color words, more than a bare family word, unique in the line, no supplier or
// collection words); otherwise it is made from the photo: "<modifier> <family noun>" in the style the site already uses ("Platinum Gray", "Cashew Beige"),
// the modifier chosen by the photo's lightness from the lists below, and the first unused one wins. Pure functions: no I/O.

// word -> true, for the "all words are ordinary color words" test of a portal name
const COLOR_WORDS = new Set(`white black grey gray brown beige cream ivory tan khaki kaki latte coffee chocolate blue green pink red purple yellow orange gold golden silver sand linen
 light dark deep pale soft medium off natural walnut cherry oak maple pecan teak mahogany rosewood charcoal ash snow pearl milk marble cocoa taupe mocha almond bronze steel slate navy
 sky lake sea moss olive sage mint avocado lilac mauve lavender plum rose blush coral terracotta rust brick wine cinnamon honey amber copper pewter stone smoke cloud mist fog dust dusty
 wood zebrano jet obsidian midnight ebony raven onyx antique driftwood espresso nut caramel toffee wheat oat oatmeal biscuit camel mushroom ecru fawn buff straw hemp parchment alabaster
 silvery mix mixed with stripes stripe plain pure goose canary lemon cream silk grayish greyish dune cinder moonlight marshmallow almond soba clay canvas weave grain frost veil
 whisper harvest summer reed fold clarity heat equinox snow dew lush great fire wind rain awakening cold major minor vernal spring autumn winter solar`.split(/\s+/));
const GENERIC = new Set('white black grey gray brown beige cream ivory tan khaki kaki blue green pink red purple yellow orange gold silver coffee chocolate'.split(' '));

const SPELL = { kaki: 'Khaki', grey: 'Gray', greyish: 'Grayish' };
export const tidyPortalName = (n) => String(n || '').trim().replace(/\s+/g, ' ').split(' ').map((w) => SPELL[w.toLowerCase()] || (w[0] ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w)).join(' ');
export const wordsOf = (s) => (String(s).toLowerCase().match(/[a-z]+/g) || []);

// modifier lists per family, ordered from the lightest to the darkest; each list covers the Lab L* range lo..hi evenly, so a photo's lightness picks the modifier in its place
// and, when that one is taken in the line, the nearest free one. (The wide lists are needed: Roller alone already has a hundred white-ish names.)
const W = (lo, hi, s) => { const w = s.trim().split(/\s+/); return w.map((x, i) => [x.replace(/_/g, ' '), hi - ((hi - lo) * i) / Math.max(1, w.length - 1)]); };
const MODS = {
  'White': W(80, 98, `Snow Chalk Milk Alabaster Pearl Cotton Lily Ice Porcelain Opal Swan Frost Vapor Satin Meringue Marshmallow Gardenia Shell Seashell Eggshell Dove Bone Fresh Crisp Bridal Feather Whisper Silk
    Moonstone Daisy Jasmine Coconut Cashmere Angel Arctic Polar Sugar Salt Rice Paper Talc Flour Lace Tulle Chantilly Blizzard Iceberg Frosting Icing Gesso Plaster Stucco Limewash Whitewash Chiffon Organza Muslin
    Gauze Calico Dandelion Lotus Magnolia Orchid Cloud Powder Sheer Linen Glacier Winter Alpine Pure Clean Soft Breeze Tundra Starlight Moonlight Stardust Vellum Parchment Bleached Ghost Dusk Mist Oyster Sandy Pebble Wisp`),
  'Cream/Ivory': W(74, 94, `Ivory Vanilla Buttercream Custard Butter Chiffon Candle Champagne Lemon Buttercup Canary Daffodil Honey Goose Banana Sunbeam Primrose Marigold Straw Cornsilk Maize Sunrise Biscotti`),
  'Beige/Tan': W(46, 86, `Sand Oatmeal Almond Flax Wheat Biscuit Ecru Straw Buff Dune Fawn Hemp Camel Driftwood Mushroom Taupe Putty Cashew Parchment Nougat Praline Cappuccino Pebble Bamboo Raffia Toast Cream Latte Linen
    Pearl Barley Oat Seashell Shortbread Macaroon Muslin Cobblestone Khaki Safari Twine Jute Burlap Sisal Rattan Wicker Biscotti Granola Sesame Hazel Ginger Bisque Clay Adobe Terrain Savanna Sahara Desert Cedar Tumbleweed Antique`),
  'Gray': W(30, 88, `Mist Cloud Dove Fog Silver Pebble Ash Smoke Pewter Stone Nickel Steel Slate Storm Cinder Graphite Gunmetal Flannel Zinc Heather Shadow Cement Concrete Mouse Tin Platinum Whale Ghost Pigeon Oyster
    Dolphin Elephant Seal Wolf Anchor Granite Lead Asphalt Iron Mineral Sterling Frost Drizzle Dusk Haze Glacier Quartz Marble Moonstone Titanium Chrome Aluminum Pumice Rain Thunder Charcoal Soot Basalt Obsidian Onyx Carbon`),
  'Charcoal/Black': W(5, 30, `Charcoal Graphite Carbon Soot Coal Jet Onyx Ebony Raven Obsidian Midnight Ink Pitch Noir Licorice Panther Crow Tuxedo Tar Shadow Eclipse Sable Inkwell Velvet Cinder Night Coal Pepper Anthracite Ravenwood`),
  'Brown': W(15, 60, `Caramel Toffee Hazelnut Pecan Nutmeg Cinnamon Cedar Cocoa Mocha Chestnut Bronze Cognac Russet Coffee Umber Tobacco Truffle Walnut Bark Sepia Clove Mahogany Java Sable Espresso Teak Maple Acorn Burnt
    Pretzel Gingerbread Molasses Cola Cacao Boulder Fudge Brownie Peat Timber Redwood Hickory Oak Rosewood Pinecone Henna`),
  'Blue': W(20, 90, `Ice Sky Powder Glacier Mist Cornflower Lake Steel Denim Tide Ocean Dusk Harbor Cobalt Navy Midnight Sapphire Cadet Slate Indigo Ink Azure Aqua Teal Lagoon Pool Bluebell Periwinkle Chambray`),
  'Green': W(28, 84, `Mint Pistachio Sage Eucalyptus Meadow Laurel Moss Fern Avocado Olive Basil Pine Forest Juniper Cactus Lichen Celery Thyme Rosemary Willow`),
  'Pink/Red': W(26, 86, `Blush Petal Peach Rose Salmon Coral Berry Poppy Terracotta Brick Rust Cranberry Wine Raspberry Cherry Garnet Rosewood Carnation Peony`),
  'Purple': W(24, 80, `Lilac Lavender Wisteria Heather Orchid Mauve Plum Grape Amethyst Aubergine Iris Violet Thistle Mulberry Fig`),
};
const NOUN = { 'White': 'White', 'Cream/Ivory': 'Cream', 'Beige/Tan': 'Beige', 'Gray': 'Gray', 'Charcoal/Black': 'Black', 'Brown': 'Brown', 'Blue': 'Blue', 'Green': 'Green', 'Pink/Red': 'Pink', 'Purple': 'Purple', 'Pattern/Multi': 'Gray' };

// words used by a modifier in more than one noun are fine ("Ice Blue", "Ice White"); the full name decides uniqueness
export function nounFor(family, hueDeg, chroma) {
  if (family === 'Beige/Tan') return hueDeg >= 78 && hueDeg <= 105 && chroma > 8 ? 'Khaki' : 'Beige';
  if (family === 'Cream/Ivory' && chroma > 22) return 'Yellow';
  if (family === 'Pink/Red' && chroma > 40 && (hueDeg > 340 || hueDeg < 25) ) return 'Red';
  if (family === 'Brown' && (chroma < 12)) return 'Brown';
  return NOUN[family] || 'Gray';
}

// `taken`: a Set of lower-case names already used in the line (existing and already chosen). `bad(name)` -> true when the database would refuse the name
// (it contains a collection name or a supplier code). `L` is the photo's lightness; null when there is no photo (then the portal name's own cue is used).
export function nameFromPhoto({ family, L, hueDeg = 60, chroma = 10, taken, bad = () => false, hint = null }) {
  const list = (MODS[family] || MODS.Gray).slice().sort((a, b) => a[1] - b[1]);
  const noun = nounFor(family, hueDeg, chroma), target = L ?? hint ?? list[Math.floor(list.length / 2)][1];
  const ranked = list.map((m, i) => ({ m, d: Math.abs(m[1] - target), i })).sort((a, b) => a.d - b.d || a.i - b.i);
  for (const { m } of ranked) {
    const n = `${m[0]} ${noun}`;
    if (!taken.has(n.toLowerCase()) && !bad(n)) return n;
  }
  return null;
}

// Is the portal's name good enough to show customers?  -> { ok, why }
export function judgePortalName(raw, { taken, bad = () => false, photoFamily = null, nameFamily = null }) {
  const n = tidyPortalName(raw);
  if (!n) return { ok: false, why: 'the portal gives no name', name: '' };
  const ws = wordsOf(n);
  if (!ws.length) return { ok: false, why: 'no letters', name: n };
  const unknown = ws.filter((w) => !COLOR_WORDS.has(w));
  if (unknown.length) return { ok: false, why: `not an ordinary color name (${unknown.join(', ')})`, name: n };
  if (ws.length === 1 && GENERIC.has(ws[0])) return { ok: false, why: 'only a bare color word (customers could not tell the colors apart)', name: n };
  if (taken.has(n.toLowerCase())) return { ok: false, why: 'already used in this line', name: n };
  if (bad(n)) return { ok: false, why: 'contains a supplier collection name or code', name: n };
  if (photoFamily && nameFamily && photoFamily !== nameFamily && !(['Beige/Tan', 'Cream/Ivory', 'White'].includes(photoFamily) && ['Beige/Tan', 'Cream/Ivory', 'White'].includes(nameFamily)) && !(photoFamily === 'Gray' && nameFamily === 'White')) {
    return { ok: false, why: `the name says ${nameFamily} but the photo reads ${photoFamily}`, name: n };
  }
  return { ok: true, why: 'portal name', name: n };
}

// Lightness hint for a color with NO photo, from its portal name ("Light Grey" -> pale gray)
export function hintFromPortalName(raw, family) {
  const ws = wordsOf(raw), base = { 'White': 93, 'Cream/Ivory': 86, 'Beige/Tan': 72, 'Gray': 62, 'Charcoal/Black': 18, 'Brown': 38, 'Blue': 60, 'Green': 55, 'Pink/Red': 60, 'Purple': 55 }[family] ?? 60;
  let L = base; if (ws.includes('light') || ws.includes('pale')) L += 10; if (ws.includes('dark') || ws.includes('deep')) L -= 14; if (ws.includes('medium')) L -= 3; if (ws.includes('off')) L -= 4;
  return L;
}

// Names for woven wood / venetian wood colors with no photo: the portal name, and where several colors share it a descriptor in front (all provisional)
const DESCRIBERS = ['Classic', 'Heritage', 'Warm', 'Rich', 'Soft', 'Deep', 'Natural', 'Weathered'];
export function disambiguate(name, taken, bad = () => false) {
  if (!taken.has(name.toLowerCase()) && !bad(name)) return name;
  for (const d of DESCRIBERS) { const n = `${d} ${name}`; if (!taken.has(n.toLowerCase()) && !bad(n)) return n; }
  return null;
}
