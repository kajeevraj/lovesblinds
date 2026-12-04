# Supplier color update, Dec 2026: dry run on STAGING (round 2, with your answers)

Generated 2026-12-04T16:02:12.020Z by `node scripts/supplier-update.mjs --dry --target staging`. **Nothing was written anywhere.** 

Inputs: 476 portal rows = 454 unique codes; 520 catalog photos; 104 portal price tiers. The staging project holds 862 colors (328 hidden).

## 1. How many colors become visible, per line

| Line | New colors | Visible after apply | Hidden: needs price sheet | Hidden: no photo | Hidden: other | Code fixes (existing) |
|---|---|---|---|---|---|---|
| **Total** | 0 | **0** | | | | 0 |

The 8 BF colors are counted under Shangri-La (visible there); they are also placed hidden in Zebra and in the Butterfly line. Dream Curtains B styles to attach: 0 (0 to colors on the site, all already attached, 0 to new colors).

## 2. Code fixes on existing colors

| Line | Color | Site code now | Portal code | Result |
|---|---|---|---|---|
| Roller |  | YS190005 | YS19005 | **not found on the site, nothing to rename** |
| Roller |  | YSS-L1-507 | YSSL1-507 | **not found on the site, nothing to rename** |
| Cellular |  | YHC38L11 | YHC38SL11 | **not found on the site, nothing to rename** |

Orders and carts: the cart and saved orders point at the color's **id**, which does not change, and the order email reads the **current** supplier code from the catalog when the order is sent, so a new order carries the new code and old saved orders keep what they sent. (Checked against the code in `api/quote.js` and `src/data/catalogApi.js`; staging is tested after apply.)

### Hidden because they are not on the supplier order form any more (not deleted)

| Line | Code | Name | State now | Result |
|---|---|---|---|---|
| Zebra | DZB4301 | "Buff Beige" | already hidden | nothing to do |
| Zebra | DZB4303 | "Mocha Brown" | already hidden | nothing to do |
| Zebra | DZB4304 | "Cocoa Chocolate" | already hidden | nothing to do |
| Roller | YB120007 | "Nickel Gray" | already hidden | nothing to do |
| Shangri-La | YSLL901 | "Blossom White" | already hidden | nothing to do |

Cross-check: the site colors in Roller, Zebra, Shangri-La and Cellular whose code is on neither the portal list nor the price tiers: **5** (exactly the five above).

## 3. Needs a price sheet (colors hidden because no color on the site shares their price tier)

0 colors (a BF color appears once for Zebra and once for Butterfly).

| Line | Portal product | Tier (36x48 / 96x96) | Colors | Codes |
|---|---|---|---|---|

## 4. Check: do our price groups order the same way as the portal tiers?

For every tier, the price groups of its starred colors and what **our supplier grid** costs for them at 36x48 and 96x96 (cost, not the portal price: only the order is compared).

**Solar** (portal 19)

| Portal tier | Colors on site | New | Our price group(s): grid cost 36x48 / 96x96 |
|---|---|---|---|
| 45.21 / 161.66 | 3 | 0 | SAG 74.33 / 223.75 |
| 45.94 / 0 | 2 | 0 | Aquarius 74.33 / - |
| 45.94 / 169.3 | 2 | 12 | Pisces 74.33 / 223.75 |
| 46.65 / 170.87 | 2 | 0 | Virgo 76.05 / 236.01 |
| 47.38 / 0 | 3 | 2 | Capricorn 76.05 / - |
| 47.38 / 175.51 | 4 | 2 | Leo 76.05 / 236.01 |
| 48.82 / 184.72 | 14 | 7 | Taurus 77.78 / 245.03; Gemini 77.78 / 245.03; Libra 77.78 / 245.03; Scorpio 77.78 / 245.03 |
| 49.53 / 189.3 | 0 | 4 | (none) |
| 50.25 / 193.87 | 4 | 2 | Aries 79.49 / 253.98 |

Same order as the portal tiers.

**Blackout** (portal 20)

| Portal tier | Colors on site | New | Our price group(s): grid cost 36x48 / 96x96 |
|---|---|---|---|
| 48.09 / 0 | 1 | 1 | Pixels 77.78 / - |
| 48.09 / 180.09 | 4 | 0 | Gaea 77.78 / 245.03; Sundance 77.78 / 245.03 |
| 48.82 / 184.72 | 12 | 12 | Eris 77.78 / 245.03; Pansy 77.78 / 245.03; Violet 77.78 / 245.03 |
| 49.53 / 0 | 2 | 3 | Breezy 79.49 / - |
| 49.53 / 189.3 | 3 | 9 | Ushas 79.49 / 253.98 |
| 50.97 / 198.51 | 7 | 1 | UrbanChic 80.36 / 258.52 |
| 51.68 / 203.08 | 3 | 1 | Danaus 82.95 / 272.02 |
| 52.41 / 207.72 | 4 | 0 | Magic 82.95 / 272.02 |
| 53.12 / 212.29 | 4 | 5 | Serenity 82.95 / 272.02; Serenity 82.95 / 272.02 |
| 54.56 / 221.5 | 3 | 7 | Stone 84.67 / 281.04 |

Same order as the portal tiers.

**Screen View** (portal 21)

| Portal tier | Colors on site | New | Our price group(s): grid cost 36x48 / 96x96 |
|---|---|---|---|
| 45.21 / 161.66 | 2 | 6 | Harmony 74.33 / 223.75 |
| 47.38 / 175.51 | 3 | 5 | Ushas 76.05 / 236.01 |
| 48.09 / 180.09 | 1 | 6 | Solarium 77.78 / 245.03 |
| 48.82 / 184.72 | 0 | 2 | (none) |
| 49.53 / 189.3 | 5 | 6 | Sundance 79.49 / 253.98 |
| 50.25 / 193.87 | 10 | 3 | Gaea 79.49 / 253.98; Pixels 79.49 / 253.98; Stone 79.49 / 253.98 |
| 51.68 / 203.08 | 13 | 5 | Lumina 82.95 / 272.02; Danaus 82.95 / 272.02; Nestility 82.95 / 272.02; Spring 82.95 / 272.02; UrbanChic 82.95 / 272.02 |
| 54.56 / 221.5 | 8 | 3 | Serenity 84.67 / 281.04; Breezy 84.67 / 281.04 |
| 55.28 / 226.08 | 3 | 0 | Eris 88.99 / 303.55 |
| 58.16 / 244.5 | 8 | 0 | Purity 88.99 / 303.55 |

Same order as the portal tiers.

**Zebra** (portal 22)

| Portal tier | Colors on site | New | Our price group(s): grid cost 36x48 / 96x96 |
|---|---|---|---|
| 56.66 / 202.77 | 2 | 2 | Mercury 71.59 / 238.09 |
| 56.66 / 207.08 | 8 | 10 | Neptune 71.59 / 238.09; Nebula 71.59 / 238.09 |
| 57.38 / 211.72 | 10 | 0 | Uranus 72.46 / 243.23; Mars 72.46 / 242.13 |
| 58.82 / 220.93 | 9 | 3 | Jupiter 74.19 / 252.09; Ceres 74.19 / 252.09 |
| 59.54 / 225.5 | 12 | 0 | Galaxy 75.05 / 257.08; Meteor 75.05 / 257.08 |
| 60.25 / 230.08 | 10 | 0 | Venus 75.90 / 262.07; Earth 75.90 / 262.07 |
| 60.98 / 234.71 | 5 | 0 | Polaris 76.77 / 267.06 |
| 61.69 / 239.29 | 12 | 4 | Sun 77.63 / 272.05; Earth Eclipse 77.63 / 272.05; Pluto 77.63 / 272.05 |
| 62.42 / 230.65 | 13 | 0 | Saturn 78.50 / 277.04; Tulip 78.50 / 277.04; Orchid 78.50 / 277.04 |
| 63.86 / 253.14 | 4 | 0 | Comet 80.23 / 289.09 |
| 72.76 / 228.55 | 0 | 8 | (none) |

Order differs: at 96 x 96 the portal charges 230.65 (tier 62.42/230.65) less than 234.71 (tier 60.98/234.71), but our grid costs 277.04 vs 267.06; at 96 x 96 the portal charges 230.65 (tier 62.42/230.65) less than 239.29 (tier 61.69/239.29), but our grid costs 277.04 vs 272.05

**Cellular** (portal 26)

| Portal tier | Colors on site | New | Our price group(s): grid cost 36x48 / 96x96 |
|---|---|---|---|
| 54.91 / 187.86 | 0 | 10 | (none) |
| 56.55 / 196.6 | 0 | 12 | (none) |
| 56.92 / 198.57 | 0 | 6 | (none) |
| 57.94 / 204.04 | 0 | 7 | (none) |
| 62.54 / 228.57 | 19 | 18 | light-filtering (standard) 76.53 / 238.55 |
| 64.36 / 238.28 | 0 | 5 | (none) |
| 66.91 / 251.88 | 16 | 19 | blackout (standard) 80.07 / 255.54 |
| 66 / 247.03 | 0 | 7 | (none) |
| 69.83 / 267.43 | 0 | 6 | (none) |
| 73.47 / 286.86 | 0 | 6 | (none) |
| 77.48 / 308.23 | 0 | 4 | (none) |
| 80.76 / 325.72 | 0 | 4 | (none) |

Same order as the portal tiers.

**Cellular top-down/bottom-up** (portal 27)

| Portal tier | Colors on site | New | Our price group(s): grid cost 36x48 / 96x96 |
|---|---|---|---|
| - / - | 0 | 12 | (none) |
| 62.83 / 221.19 | 0 | 10 | (none) |
| 65.04 / 233 | 0 | 7 | (none) |
| 66.07 / 238.46 | 0 | 7 | (none) |
| 70.01 / 268.4 | 16 | 12 | light-filtering (top-down-bottom-up) 84.49 / 276.78 |
| 71.01 / 264.82 | 0 | 5 | (none) |
| 72.83 / 274.53 | 0 | 5 | (none) |
| 78.29 / 303.68 | 0 | 6 | (none) |
| 81.94 / 323.11 | 0 | 6 | (none) |
| 82.12 / 324.08 | 0 | 7 | (none) |
| 83.03 / 328.94 | 16 | 17 | blackout (top-down-bottom-up) 95.11 / 327.74 |
| 86.31 / 346.43 | 0 | 4 | (none) |
| 89.4 / 362.94 | 0 | 4 | (none) |

Same order as the portal tiers.

**Cellular day & night** (portal 28)

| Portal tier | Colors on site | New | Our price group(s): grid cost 36x48 / 96x96 |
|---|---|---|---|
| - / - | 0 | 20 | (none) |
| 71.19 / 265.79 | 0 | 22 | (none) |
| 74.26 / 282.18 | 0 | 7 | (none) |
| 75.29 / 287.65 | 0 | 7 | (none) |
| 83.76 / 332.82 | 0 | 10 | (none) |
| 86.22 / 345.94 | 16 | 7 | light-filtering (day-night) 88.03 / 293.76 |
| 89.4 / 362.94 | 16 | 18 | blackout (day-night) 98.65 / 344.73 |
| 90.32 / 367.8 | 0 | 7 | (none) |

Same order as the portal tiers.

**Shangri-La** (portal 30)

| Portal tier | Colors on site | New | Our price group(s): grid cost 36x48 / 96x96 |
|---|---|---|---|
| 72.76 / 228.55 | 6 | 9 | Hermes 72.76 / 228.55; Cronus 72.76 / 228.55 |
| 79.76 / 0 | 1 | 1 | Alastor 79.76 / 252.33 |
| 79.76 / 252.33 | 6 | 0 | Hera 79.76 / 252.33; Apollo 79.76 / 252.33 |
| 94.78 / 0 | 4 | 0 | Aphrodite 94.78 / - |
| 94.78 / 279.97 | 3 | 0 | Erebus 94.78 / 279.97 |

Same order as the portal tiers.

## 5. Still open

- **Typo candidates you have not ruled on (7, not added):** YZB207 (YZB2007; catalog photo of YZB207 vs the site photo of YZB2007 "Teak Brown": score 17.1 (clearly different: probably a different color); price tier of YZB207 differs from YZB2007's (56.66/207.08 vs 58.82/220.93): probably a different color); YZB504 (YZB5004; catalog photo of YZB504 vs the site photo of YZB5004 "Platinum Gray": score 16.5 (clearly different: probably a different color); price tier of YZB504 differs from YZB5004's (56.66/202.77 vs 61.69/239.29): probably a different color); YRC38L028 (YHC38L028; no catalog photo); YRC38L008 (YHC38L008; no catalog photo; price tier of YRC38L008 is the same as YHC38L008's (62.54/228.57)); SP018045 (SP26018045/SP26018045; no catalog photo); SPT261001 (no match); SP260030004 (SP26003004/SP26030004; no catalog photo)
- **Skipped by your rulings (9):** YS0500007, YB10003, YB01015, YSLP101, SP2604801, SP2603501, SP2603901, SP2605001, SP2605401
- **Catalog photos that differ from the site's (35):** `side-by-side.html`; none replaced.
- **Migration 29** (Woven Wood, Venetian wood, Butterfly lines) is not applied on staging: 0 colors in those lines (and the BF placement in Butterfly) wait for it. Paste `supabase/migrations/20261204000029_inactive_product_lines.sql` into the SQL Editor (staging first).

## Roller

### a) Already on the site (101)

81 visible, 20 hidden. **Hidden** (you may want them shown): XS160001 "Cappuccino Beige" (color hidden); XS160002 "Buttercup Cream" (color hidden); MLH181 "Marshmallow White" (color hidden, price group "Roller solar (needs price sheet) · supplier update 2026-12" hidden); MLH182 "Almond Beige" (color hidden, price group "Roller solar (needs price sheet) · supplier update 2026-12" hidden); MLH183 "Wolf Gray" (color hidden, price group "Roller solar (needs price sheet) · supplier update 2026-12" hidden); MLH185 "Black Chocolate" (color hidden, price group "Roller solar (needs price sheet) · supplier update 2026-12" hidden); YB120017 "Ghost Gray" (color hidden); YB205908 "Pebble Beige" (color hidden); YB010006 "Glacier Gray" (color hidden); XSS50M17 "Moonstone Gray" (color hidden); XSS050M03 "Licorice Black" (color hidden); WSS23101 "Shell White" (color hidden, price group "Roller screen-view (needs price sheet) · supplier update 2026-12" hidden); WSS231919 "Chrome Gray" (color hidden, price group "Roller screen-view (needs price sheet) · supplier update 2026-12" hidden); WSS6608640885 "Black Gray" (color hidden); WSS66101 "Bridal White" (color hidden); WSS36152 "Crisp White" (color hidden); WSS053132 "Whisper White" (color hidden); WSS053119 "Silk White" (color hidden); WSS050819 "Gray Black" (color hidden); WSS050808 "Crow Black" (color hidden)

Visible: YS180001, YS180005, YS120006, DTL1002, YS19005, ML5108, YS203810, YS203504, MLH201, YLS1111, YLS1112, YLS1113, YLS1114, YLS1115, YLU1101, YLU1102, YLU1103, YLU1107, YLU1108, MLH066, MLH064, MLH062, YB180004, YB180001, YB180005, YB120006, MB5108, YB050002, MBF0201, XB1700-4, DBU2001, DBU4001, DBU5001, DBU8001, DBU9001, DBE1001, DBE2001, DBE3001, DBE7001, MBF181, MBF182, MBF183, MBF185, MBF066, MBF064, MBF062, YBS1911, YBS1912, YBS1913, YBS1914, YBS1915, YBU1901, YBU1902, YBU1903, YBU1907, YBU1908, XSS30105, HSS050M01, HSS050M16, HSS50M03, HSS50M17, YSSL1-507, HSS00101, HSS00105, HSS00107, WSS050101, HSB0001, HSB0016, HSB0017, XSS010101, XSS010105, WSS010101, WSS013132, WSS013119, WSS010819, WSS010808, WSS030101, WSS033132, WSS033119, WSS030819, WSS030808

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### d) Catalog photo differs clearly from the site photo

8: XS170001 "Breeze White" (score 12.8, lightness +25.3); YB1901 "Feather White" (score 10.7, lightness +21.3); XB2300-4 "Toast Beige" (score 10.1, lightness +20); XS230001 "Camel Beige" (score 10.1, lightness +19.7); DBL2802 "Champagne Beige" (score 9.9, lightness +8.5); YS180002 "Clean White" (score 9.8, lightness +19.6); XS160003 "Latte" (score 9.8, lightness +19.6); YB050011 "Camel Khaki" (score 9.3, lightness +16.3). Images in `side-by-side.html`.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Zebra

### a) Already on the site (17)

13 visible, 4 hidden. **Hidden** (you may want them shown): DZBLW05 "Golden Brown" (color hidden); DZBJB01 "Java Brown" (color hidden); DZBJB03 "Mahogany Brown" (color hidden); DZBZW07 "Licorice Black" (color hidden)

Visible: TZB211, DZB201, YZBK101, YZBK103, YZBK105, YZBK106, DZBLW02, DZBLW03, DZBLW04, DZBJB02, DZBZW02, DZBZW03, DZBZW06

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### d) Catalog photo differs clearly from the site photo

11: YZB3302 "Biscuit Khaki" (score 15.2, lightness -6.4); YZB3006 "Roasted Coffee" (score 12.6, lightness -25); YZB210 "Truffle Brown" (score 12.5, lightness -7.6); YZB5105 "Almond Latte" (score 10.7, lightness -13.7); YZB1007 "Cinnamon Brown" (score 10.7, lightness -3.2); YZB3-101 "Parchment Beige" (score 10.7, lightness +5.1); YZB3007 "Bittersweet Chocolate" (score 10.4, lightness -20.3); YZB1001 "Dove White" (score 10.4, lightness +3.2); YZB208 "Twilight Gray" (score 10.2, lightness -13.3); YZB3-104 "Umber Brown" (score 9.2, lightness -16.9); YZB801 "Silver Gray" (score 9.1, lightness +1.5). Images in `side-by-side.html`.

### e) Codes that look like supplier typos (listed, NOT added)

| Portal code | Portal name | Looks like | Why | Evidence |
|---|---|---|---|---|
| YZB207 | Light Grey | YZB2007 "Teak Brown" (on the site) | a zero missing or extra (portal names differ: probably a different color, your call) | catalog photo of YZB207 vs the site photo of YZB2007 "Teak Brown": score 17.1 (clearly different: probably a different color); price tier of YZB207 differs from YZB2007's (56.66/207.08 vs 58.82/220.93): probably a different color |
| YZB504 | Brown | YZB5004 "Platinum Gray" (on the site) | a zero missing or extra (portal names differ: probably a different color, your call) | catalog photo of YZB504 vs the site photo of YZB5004 "Platinum Gray": score 16.5 (clearly different: probably a different color); price tier of YZB504 differs from YZB5004's (56.66/202.77 vs 61.69/239.29): probably a different color |

## Shangri-La

### a) Already on the site (1)

1 visible, 0 hidden.

Visible: YSLK901

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Cellular

### a) Already on the site (103)

3 visible, 100 hidden. **Hidden** (you may want them shown): YHC38LB028 "Sky Blue" (color hidden); YHC38LB01 "Bridal White" (color hidden); 38HSLB0617 "Java Brown" (color hidden); 38HSLB005 "Mahogany Brown" (color hidden); 38HSLB008 "Sable Brown" (color hidden); 38HSLB0315 "Clove Brown" (color hidden); 38HSLB14-4500 "Espresso Brown" (color hidden); 38HSLB021 "Sepia Brown" (color hidden); 38HSLB5180 "Ghost Gray" (color hidden); 38HSLB16-3915 "Whale Gray" (color hidden); 38HSLB025 "Licorice Black" (color hidden); 38HSL0617 "Teak Brown" (color hidden); 38HSL005 "Bark Brown" (color hidden); 38HSL008 "Maple Brown" (color hidden); 38HSL0315 "Walnut Brown" (color hidden); 38HSL14-4500 "Acorn Brown" (color hidden); 38HSL021 "Truffle Brown" (color hidden); 38HSL0180 "Burnt Brown" (color hidden); 38HSL16-3915 "Tobacco Brown" (color hidden); 38HSL025 "Pretzel Brown" (color hidden); YRC45L001 "Moonstone White" (color hidden, price group "Cellular 45 mm cells (needs price sheet) · supplier update 2026-12" hidden); 45HSL001 "Pigeon Gray" (color hidden, price group "Cellular 45 mm cells (needs price sheet) · supplier update 2026-12" hidden); 45HSL12-0105 "Umber Brown" (color hidden, price group "Cellular 45 mm cells (needs price sheet) · supplier update 2026-12" hidden); 45HSL14-4500 "Gingerbread Brown" (color hidden, price group "Cellular 45 mm cells (needs price sheet) · supplier update 2026-12" hidden); 45HSL14-4202 "Coffee Brown" (color hidden, price group "Cellular 45 mm cells (needs price sheet) · supplier update 2026-12" hidden); 45HSL16-3915 "Platinum Gray" (color hidden, price group "Cellular 45 mm cells (needs price sheet) · supplier update 2026-12" hidden); 45HSL025 "Noir Black" (color hidden, price group "Cellular 45 mm cells (needs price sheet) · supplier update 2026-12" hidden); YRC45LB001 "Feather White" (color hidden, price group "Cellular 45 mm cells (needs price sheet) · supplier update 2026-12" hidden); 45HSLB001 "Oyster Gray" (color hidden, price group "Cellular 45 mm cells (needs price sheet) · supplier update 2026-12" hidden); 45HSLB12-0105 "Molasses Brown" (color hidden, price group "Cellular 45 mm cells (needs price sheet) · supplier update 2026-12" hidden); 45HSLB14-4500 "Russet Brown" (color hidden, price group "Cellular 45 mm cells (needs price sheet) · supplier update 2026-12" hidden); 45HSLB14-4202 "Cola Brown" (color hidden, price group "Cellular 45 mm cells (needs price sheet) · supplier update 2026-12" hidden); 45HSLB16-3915 "Tin Gray" (color hidden, price group "Cellular 45 mm cells (needs price sheet) · supplier update 2026-12" hidden); 45HSLB025 "Cognac Brown" (color hidden, price group "Cellular 45 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25LB20 "Coal Black" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25LB002 "Tumbleweed Khaki" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25LB11 "Toast Beige" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25LB630 "Haze Gray" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25LB003 "Basil Green" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25LB005 "Harbor Blue" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25LB007 "Light Gray" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25LB008 "Mulberry Purple" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25LB009 "Rust Pink" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25LB019 "Ecru Beige" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25LB022 "Olive Green" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25LB028 "Cobalt Blue" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25SL20 "Pepper Black" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25SL11 "Dune Beige" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25SL630 "Elephant Gray" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YHC25SL01 "Silk White" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YRC25L002 "Seashell Khaki" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YRC25L003 "Moss Green" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YRC25L005 "Glacier Blue" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YRC25L007 "Flannel Gray" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YRC25L008 "Amethyst Purple" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); YRC25L009 "Poppy Pink" (color hidden, price group "Cellular 25 mm cells (needs price sheet) · supplier update 2026-12" hidden); ZH38FSB1101 "Crisp White" (color hidden, price group "Cellular ZH38 FS (needs price sheet) · supplier update 2026-12" hidden); ZH38FSB1102 "Barley Beige" (color hidden, price group "Cellular ZH38 FS (needs price sheet) · supplier update 2026-12" hidden); ZH38FSB1104 "Khaki Beige" (color hidden, price group "Cellular ZH38 FS (needs price sheet) · supplier update 2026-12" hidden); ZH38FSB1107 "Seal Gray" (color hidden, price group "Cellular ZH38 FS (needs price sheet) · supplier update 2026-12" hidden); ZH38FSB1119 "Tuxedo Black" (color hidden, price group "Cellular ZH38 FS (needs price sheet) · supplier update 2026-12" hidden); ZH38FS1101 "Whitewash White" (color hidden, price group "Cellular ZH38 FS (needs price sheet) · supplier update 2026-12" hidden); ZH38FS1102 "Camel Beige" (color hidden, price group "Cellular ZH38 FS (needs price sheet) · supplier update 2026-12" hidden); ZH38FS1104 "Praline Beige" (color hidden, price group "Cellular ZH38 FS (needs price sheet) · supplier update 2026-12" hidden); ZH38FS1107 "Zinc Gray" (color hidden, price group "Cellular ZH38 FS (needs price sheet) · supplier update 2026-12" hidden); ZH38FS1119 "Jet Black" (color hidden, price group "Cellular ZH38 FS (needs price sheet) · supplier update 2026-12" hidden); ZH38HKB101 "Whisper White" (color hidden, price group "Cellular ZH38 HK (needs price sheet) · supplier update 2026-12" hidden); ZH38HKB102 "Cashew Beige" (color hidden, price group "Cellular ZH38 HK (needs price sheet) · supplier update 2026-12" hidden); ZH38HKB103 "Oat Beige" (color hidden, price group "Cellular ZH38 HK (needs price sheet) · supplier update 2026-12" hidden); ZH38HKB104 "Cedar Beige" (color hidden, price group "Cellular ZH38 HK (needs price sheet) · supplier update 2026-12" hidden); ZH38HKB106 "Dust Gray" (color hidden, price group "Cellular ZH38 HK (needs price sheet) · supplier update 2026-12" hidden); ZH38HKB107 "Sterling Gray" (color hidden, price group "Cellular ZH38 HK (needs price sheet) · supplier update 2026-12" hidden); ZH38HK101 "Fresh White" (color hidden, price group "Cellular ZH38 HK (needs price sheet) · supplier update 2026-12" hidden); ZH38HK102 "Hemp Beige" (color hidden, price group "Cellular ZH38 HK (needs price sheet) · supplier update 2026-12" hidden); ZH38HK103 "Pearl Beige" (color hidden, price group "Cellular ZH38 HK (needs price sheet) · supplier update 2026-12" hidden); ZH38HK104 "Sesame Beige" (color hidden, price group "Cellular ZH38 HK (needs price sheet) · supplier update 2026-12" hidden); ZH38HK106 "Heather Gray" (color hidden, price group "Cellular ZH38 HK (needs price sheet) · supplier update 2026-12" hidden); ZH38HK107 "Iron Gray" (color hidden, price group "Cellular ZH38 HK (needs price sheet) · supplier update 2026-12" hidden); ZH45HKDB0310 "Bone White" (color hidden, price group "Cellular ZH45 HKD (needs price sheet) · supplier update 2026-12" hidden); ZH45HKDB0311 "Twine Beige" (color hidden, price group "Cellular ZH45 HKD (needs price sheet) · supplier update 2026-12" hidden); ZH45HKDB0312 "Ginger Beige" (color hidden, price group "Cellular ZH45 HKD (needs price sheet) · supplier update 2026-12" hidden); ZH45HKDB0313 "Quartz Gray" (color hidden, price group "Cellular ZH45 HKD (needs price sheet) · supplier update 2026-12" hidden); ZH45HKD0310 "Dove White" (color hidden, price group "Cellular ZH45 HKD (needs price sheet) · supplier update 2026-12" hidden); ZH45HKD0311 "Flax Beige" (color hidden, price group "Cellular ZH45 HKD (needs price sheet) · supplier update 2026-12" hidden); ZH45HKD0312 "Shortbread Beige" (color hidden, price group "Cellular ZH45 HKD (needs price sheet) · supplier update 2026-12" hidden); ZH45HKD0313 "Glacier Gray" (color hidden, price group "Cellular ZH45 HKD (needs price sheet) · supplier update 2026-12" hidden); YWC38ZXB01 "Wisp White" (color hidden, price group "Cellular YWC38 ZX (needs price sheet) · supplier update 2026-12" hidden); YWC38ZXB02 "Mouse Gray" (color hidden, price group "Cellular YWC38 ZX (needs price sheet) · supplier update 2026-12" hidden); YWC38ZXB03 "Titanium Gray" (color hidden, price group "Cellular YWC38 ZX (needs price sheet) · supplier update 2026-12" hidden); YWC38ZXB05 "Onyx Black" (color hidden, price group "Cellular YWC38 ZX (needs price sheet) · supplier update 2026-12" hidden); YWC38ZXB06 "Antique Khaki" (color hidden, price group "Cellular YWC38 ZX (needs price sheet) · supplier update 2026-12" hidden); YWC38ZXB07 "Wicker Khaki" (color hidden, price group "Cellular YWC38 ZX (needs price sheet) · supplier update 2026-12" hidden); YWC38ZXB08 "Light Beige" (color hidden, price group "Cellular YWC38 ZX (needs price sheet) · supplier update 2026-12" hidden); YWC38ZX01 "Tulle White" (color hidden, price group "Cellular YWC38 ZX (needs price sheet) · supplier update 2026-12" hidden); YWC38ZX02 "Wolf Gray" (color hidden, price group "Cellular YWC38 ZX (needs price sheet) · supplier update 2026-12" hidden); YWC38ZX03 "Dark Gray" (color hidden, price group "Cellular YWC38 ZX (needs price sheet) · supplier update 2026-12" hidden); YWC38ZX05 "Carbon Black" (color hidden, price group "Cellular YWC38 ZX (needs price sheet) · supplier update 2026-12" hidden); YWC38ZX06 "Desert Beige" (color hidden, price group "Cellular YWC38 ZX (needs price sheet) · supplier update 2026-12" hidden); YWC38ZX07 "Mushroom Khaki" (color hidden, price group "Cellular YWC38 ZX (needs price sheet) · supplier update 2026-12" hidden); YWC38ZX08 "Oatmeal Beige" (color hidden, price group "Cellular YWC38 ZX (needs price sheet) · supplier update 2026-12" hidden)

Visible: YHC38LB008, YHC38SL11, YHC38L008

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### d) Catalog photo differs clearly from the site photo

16: YHC38SL11 "Goose Yellow" (score 15.8, lightness -1.8); YHC38LB11 "Goose Yellow" (score 15.6, lightness -5.5); YHC38LB002 "Light Khaki" (score 15, lightness -25.7); YHC38SL630 "Silver Mist" (score 13, lightness -24.3); YHC38LB009 "Pink" (score 12.9, lightness -12.7); YHCKB003 "Latte Linen" (score 12, lightness -17.2); YHCKB002 "White Linen" (score 11.9, lightness -14.8); YHCKB001 "Beige Linen" (score 11.3, lightness -10.8); YHCK003 "Latte Linen" (score 11.2, lightness -12.8); YHCK002 "White Linen" (score 11.1, lightness -2.6); YHC38LB630 "Silver Mist" (score 10.9, lightness -20.6); YHC38SL01 "Snow White" (score 10.4, lightness -8.3); YHCKB004 "Coffee Linen" (score 9.9, lightness -10.7); YHC38LB007 "Light Grey" (score 9.7, lightness -13.6); YHC38LB005 "Blue" (score 9.6, lightness -17.4); YHCK001 "Beige Linen" (score 9.5, lightness -2.8). Images in `side-by-side.html`.

### e) Codes that look like supplier typos (listed, NOT added)

| Portal code | Portal name | Looks like | Why | Evidence |
|---|---|---|---|---|
| YRC38L028 | Sky Blue | YHC38L028 (not on the site either) | one letter of the series differs (all 38 mm cellular codes start YHC38) (unknown) | no catalog photo |
| YRC38L008 | Tile Clan | YHC38L008 "Tile Clan" (on the site) | one letter of the series differs (all 38 mm cellular codes start YHC38) (same portal name: probably the same color) | no catalog photo; price tier of YRC38L008 is the same as YHC38L008's (62.54/228.57) |

## Drapery & Tailored Roman

### a) Already on the site (2)

0 visible, 2 hidden. **Hidden** (you may want them shown): SP26045002 "Ghost Gray" (color hidden, price group "Drapery (needs fabric collection) · supplier update 2026-12" hidden); SP26018045 "Dark Gray" (color hidden)

Visible: none

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

| Portal code | Portal name | Looks like | Why | Evidence |
|---|---|---|---|---|
| SP018045 | Black | SP26018045 "Dark Gray" (on the site or in the portal list, hidden) | the "26" is missing (portal names differ: probably a different color, your call) | no catalog photo |
| SP018045 | Black | SP26018045 "Dark Gray" (on the site or in the portal list, hidden) | the "26" is missing (portal names differ: probably a different color, your call) | no catalog photo |
| SPT261001 | Gray | (no match) | malformed: not the usual SP26 + 6 digits shape, and no code on the site is one digit away |  |
| SP260030004 | Gray | SP26003004 "Storm Gray" (on the site) | a zero missing or extra (unknown) | no catalog photo |
| SP260030004 | Gray | SP26030004 "Marble White" (on the site, hidden) | a zero missing or extra (unknown) | no catalog photo |

## Dream Curtains

### a) Already on the site (21)

8 visible, 13 hidden. **Hidden** (you may want them shown): ZDS3006-1 "Pearl White" (color hidden, price group "Dream Curtains (needs collection) · supplier update 2026-12" hidden); ZDS3006-1 "Pearl White" (color hidden, price group "Dream Curtains (needs collection) · supplier update 2026-12" hidden); ZDS3006-2 "Cream Yellow" (color hidden, price group "Dream Curtains (needs collection) · supplier update 2026-12" hidden); ZDS3006-17 "Fog Gray" (color hidden, price group "Dream Curtains (needs collection) · supplier update 2026-12" hidden); ZDS3006-27 "Snow White" (color hidden, price group "Dream Curtains (needs collection) · supplier update 2026-12" hidden); ZDS3006-42 "Plum Purple" (color hidden, price group "Dream Curtains (needs collection) · supplier update 2026-12" hidden); ZDS3008-8 "Dark Pink" (color hidden); ZDS3009-1 "Cappuccino Beige" (color hidden, price group "Dream Curtains (needs collection) · supplier update 2026-12" hidden); ZDS3009-2 "Flannel Gray" (color hidden, price group "Dream Curtains (needs collection) · supplier update 2026-12" hidden); ZDS3009-3 "Dark Gray" (color hidden, price group "Dream Curtains (needs collection) · supplier update 2026-12" hidden); ZDS3009-4 "Obsidian Blue" (color hidden, price group "Dream Curtains (needs collection) · supplier update 2026-12" hidden); ZDS3009-5 "Licorice Black" (color hidden, price group "Dream Curtains (needs collection) · supplier update 2026-12" hidden); ZDS3009-1 "Cappuccino Beige" (color hidden, price group "Dream Curtains (needs collection) · supplier update 2026-12" hidden)

Visible: ZDS3901-1 (style B of ZDS3001-1), ZDS3901-17 (style B of ZDS3001-17), ZDS3901-42 (style B of ZDS3001-42), ZDS3902-1 (style B of ZDS3002-1), ZDS3903-1 (style B of ZDS3003-1), ZDS3904-1 (style B of ZDS3004-1), ZDS3905-1 (style B of ZDS3005-1), ZDS3907-1 (style B of ZDS3007-1)

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Roman (plain)

### a) Already on the site (95)

0 visible, 95 hidden. **Hidden** (you may want them shown): XL241501 "Buttercup Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL241601 "Lemon Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL241101 "Canary Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL241001 "Linen" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL240701 "Custard Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL240801 "Champagne Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL240901 "Daffodil Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLD28201 "Cream White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLD28402 "Whale Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLS20501 "Light Green" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLS20503 "Sea Blue" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLS20701 "Platinum Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLS20801 "Candle Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLK22801 "Plain White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLK22802 "White Stripes" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL27001 "Cream With White Stripes" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL27003 "Cream With Linen Stripes" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL27004 "Cream With Gray Stripes" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL27008 "Cream With Black Stripes" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLG52708 "Frost Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLG52705 "Cappuccino Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLG52706 "Light Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLG52707 "Moss Green" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLG52909 "Flannel Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLG52906 "Bridal White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLG52907 "Nougat Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLG52908 "Bamboo Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLR235205 "Dark Khaki" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLR235201 "Snow White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLR235002 "Parchment Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLR235203 "Honey Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLR235204 "Raffia Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLM235205 "Burlap Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLM235201 "Silk White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLM235202 "Cashew Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLM235203 "Chiffon Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLM235204 "Cream Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLM230101 "Bone White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLM230103 "Latte Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLR230101 "Moonstone White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLR230103 "Driftwood Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLM236009 "Cream With Khaki Stripes" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLM236001 "Tin Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLM236005 "Pearl Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL236701 "Camel Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL236201 "Barley Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL236301 "Goose Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL236401 "Butter Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XL236601 "Banana Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLH33315 "Glacier Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLH33302 "Off White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLH33307 "Sisal Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLH33310 "Mouse Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLH33313 "Hemp Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLF240901 "Sunbeam Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); XLF241801 "Buttercream Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLH0066 "Eggshell White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLH0062 "Primrose Cream" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLH0065 "Silver Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLHB0066 "Coconut White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLHB0062 "Beige Brown" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLHB0065 "Light Coffee" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLH0121 "Ivory White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLH0122 "Toffee Brown" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLH0125 "Medium Brown" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLH0123 "Gray Black" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLH0301 "Sand Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLH0302 "Buff Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLH0303 "Fog Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLH170560001 "Meringue White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLH170560003 "Oatmeal Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLH170560004 "Light Beige Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLHB23021-1 "Mix Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLHB23021-2 "Cloud Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLHB12016-1 "Marshmallow White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLHB12016-2 "Java Brown" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLHB12016-4 "Hazelnut Brown" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLH18050-1 "Fawn Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLH18050-2 "Satin White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLH18050-3 "Almond Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLHB13009-1 "Seashell White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLHB13009-2 "Flax Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLHB13009-3 "Silvery Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); BLHM1201 "Linen White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); BLH1235 "Straw Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); BLH1271 "Chantilly White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); BLH1201 "Pure White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLH23021-1 "Wheat Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLH23021-2 "Dove Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLHB17070-1 "Shell White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLHB17070-2 "Ecru Khaki" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLHB17070-12 "Mist Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); SLHB17070-13 "Light Silver Gray" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLH3608 "Dandelion White" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden); YLH3602 "Linen Beige" (color hidden, price group "Roman plain (needs price sheet) · supplier update 2026-12" hidden)

Visible: none

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Woven Wood (inactive line)

### a) Already on the site (30)

0 visible, 30 hidden. **Hidden** (you may want them shown): F1639 "Grain Rain" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); F1640 "Vernal Equinox" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); F1612 "Linen Whisper" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); F1609 "Harvest Light" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); F1608 "Summer Start" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); F1605 "Hemp Breeze" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); G1605 "Parchment Light" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); E1603-4 "Moss Grain" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); E1610-1 "Clay Canvas" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); E1617 "Dune Weave" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); Z2504 "Minor Cold" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); Z2503 "Mangrove Shade" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); Z2501 "Reed Fold" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); Z2001 "Pure Clarity" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); C1610 "End Heat" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); C1801 "Autumn Whisper" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); C1605 "Equinox Light" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); C1604 "Major Snow" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); B1616-1 "Winter Veil" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); B1601 "Cold Dew" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); B1609 "White Dew" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); A1606 "Solar Heat" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); A1607 "Lush Grain" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); A1605 "Great Fire" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); CY-D-139 "Java Brown" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); CY-D-140 "Rain Water" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); CY-D-146 "Awakening" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); B1604 "Minor Snow" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); B1616 "Frost Lace" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden); CY-D-141 "Major Cold" (color hidden, price group "Woven Wood (needs price sheet) · supplier update 2026-12" hidden)

Visible: none

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Venetian wood (inactive line)

### a) Already on the site (60)

0 visible, 60 hidden. **Hidden** (you may want them shown): J01 "White" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J02 "Cream" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J06 "Natural" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J07 "Teak" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J08 "Golden Oak" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J09 "Medium Green" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J11 "Cherry" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J12 "Medium Brown" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J18 "Light Gray" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J-019 "Maple" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J-020 "Pecan" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J-021 "Oak" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J-022 "Rosewood" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J030 "Gray" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J035 "Charcoal Gray" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J-036 "Marble" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J-041 "Walnut" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J-043 "Black" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J045 "Silk White" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); J046 "Zebrano" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); 012 "Classic Black" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); B-1004 "Classic Natural" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); B-1007 "Classic Cherry" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); B-1012 "Nut Brown" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); B-1017 "Heritage Black" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); P-1015 "Classic Teak" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); P-1016 "Heritage Cherry" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); P-1017 "Mahogany" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); P-1019 "Classic Walnut" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); FX001 "Classic White" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N001 "Pure White" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N002 "Light Oak" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N003 "Yellow Oak" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N005 "Classic Light Gray" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N006 "White Oak" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N007 "Light Walnut" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N009 "Jet Black" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N010 "Off White" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N011 "Light Brown" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N013 "Dark Green" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N016 "Dark Brown" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N021 "Coffee Brown" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N025 "Cream White" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N026 "Grayish White" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N027 "Light Gray Wood" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N033 "Dark Walnut" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N034 "Light Ash Wood" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N036 "Orange Brown" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N041 "Dark Coffee" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N043 "Medium Gray Wood" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N045 "Deep Gray Wood" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N046 "Black Walnut" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N051 "Ivory White" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N052 "Beige" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N053 "Silver Gray" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N055 "Medium Gray" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N056 "Light Coffee" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N057 "Light Blue" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N058 "Dark Blue" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden); N059 "Charcoal Black" (color hidden, price group "Venetian wood (needs price sheet) · supplier update 2026-12" hidden)

Visible: none

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Butterfly (inactive line)

### a) Already on the site (8)

8 visible, 0 hidden.

Visible: BF25051, BF25052, BF25053, BF25054, BF25031, BF25032, BF25033, BF25035

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Other findings

- Catalog photos not used (185): cellular/YHC25SL20 (site photo not in the local cache (hidden color)); cellular/YHC25LB20 (site photo not in the local cache (hidden color)); cellular/YHC25SL11 (site photo not in the local cache (hidden color)); cellular/YHC25LB11 (site photo not in the local cache (hidden color)); cellular/YHC25SL630 (site photo not in the local cache (hidden color)); cellular/YHC25LB630 (site photo not in the local cache (hidden color)); cellular/YHC25SL01 (site photo not in the local cache (hidden color)); cellular/YRC25L002 (site photo not in the local cache (hidden color)); cellular/YHC25LB002 (site photo not in the local cache (hidden color)); cellular/YRC25L003 (site photo not in the local cache (hidden color)); cellular/YHC25LB003 (site photo not in the local cache (hidden color)); cellular/YRC25L005 (site photo not in the local cache (hidden color)); cellular/YHC25LB005 (site photo not in the local cache (hidden color)); cellular/YRC25L007 (site photo not in the local cache (hidden color)); cellular/YHC25LB007 (site photo not in the local cache (hidden color)); cellular/YRC25L008 (site photo not in the local cache (hidden color)); cellular/YHC25LB008 (site photo not in the local cache (hidden color)); cellular/YRC25L009 (site photo not in the local cache (hidden color)); cellular/YHC25LB009 (site photo not in the local cache (hidden color)); cellular/YRC45LB001 (site photo not in the local cache (hidden color)); cellular/YRC45L001 (site photo not in the local cache (hidden color)); cellular/YHC38LB01 (site photo not in the local cache (hidden color)); cellular/YHC38L008 (site photo not in the local cache (visible color)); cellular/YHC38LB008 (site photo not in the local cache (visible color)); cellular/ZH38FS1104 (site photo not in the local cache (hidden color)); cellular/ZH38FS1107 (site photo not in the local cache (hidden color)); cellular/ZH38FSB1104 (site photo not in the local cache (hidden color)); cellular/ZH38FSB1107 (site photo not in the local cache (hidden color)); cellular/ZH38FS1102 (site photo not in the local cache (hidden color)); cellular/ZH38FSB1102 (site photo not in the local cache (hidden color)); cellular/ZH38FS1101 (site photo not in the local cache (hidden color)); cellular/ZH38FSB1101 (site photo not in the local cache (hidden color)); cellular/ZH38FS1119 (site photo not in the local cache (hidden color)); cellular/ZH38FSB1119 (site photo not in the local cache (hidden color)); cellular/ZH38HK104 (site photo not in the local cache (hidden color)); cellular/ZH38HKB104 (site photo not in the local cache (hidden color)); cellular/ZH38HK101 (site photo not in the local cache (hidden color)); cellular/ZH38HKB101 (site photo not in the local cache (hidden color)); cellular/ZH38HK102 (site photo not in the local cache (hidden color)); cellular/ZH38HKB102 (site photo not in the local cache (hidden color)); cellular/ZH38HK103 (site photo not in the local cache (hidden color)); cellular/ZH38HKB103 (site photo not in the local cache (hidden color)); cellular/ZH38HK106 (site photo not in the local cache (hidden color)); cellular/ZH38HKB106 (site photo not in the local cache (hidden color)); cellular/ZH38HK107 (site photo not in the local cache (hidden color)); cellular/ZH38HKB107 (site photo not in the local cache (hidden color)); cellular/YWC38ZX02 (site photo not in the local cache (hidden color)); cellular/YWC38ZXB02 (site photo not in the local cache (hidden color)); cellular/YWC38ZX03 (site photo not in the local cache (hidden color)); cellular/YWC38ZXB03 (site photo not in the local cache (hidden color)); cellular/YWC38ZX05 (site photo not in the local cache (hidden color)); cellular/YWC38ZXB05 (site photo not in the local cache (hidden color)); cellular/YWC38ZX01 (site photo not in the local cache (hidden color)); cellular/YWC38ZXB01 (site photo not in the local cache (hidden color)); cellular/YWC38ZX07 (site photo not in the local cache (hidden color)); cellular/YWC38ZXB07 (site photo not in the local cache (hidden color)); cellular/YWC38ZX08 (site photo not in the local cache (hidden color)); cellular/YWC38ZXB08 (site photo not in the local cache (hidden color)); cellular/YWC38ZX06 (site photo not in the local cache (hidden color)); cellular/YWC38ZXB06 (site photo not in the local cache (hidden color)); cellular/ZH45HKD0311 (site photo not in the local cache (hidden color)); cellular/ZH45HKDB0311 (site photo not in the local cache (hidden color)); cellular/ZH45HKDB0312 (site photo not in the local cache (hidden color)); cellular/ZH45HKD0313 (site photo not in the local cache (hidden color)); cellular/ZH45HKDB0313 (site photo not in the local cache (hidden color)); cellular/ZH45HKD0310 (site photo not in the local cache (hidden color)); cellular/ZH45HKDB0310 (site photo not in the local cache (hidden color)); cellular/ZH45HKD0312 (site photo not in the local cache (hidden color)); shangri-la/YSLK901 (site photo not in the local cache (visible color)); zebra/TZB211 (site photo not in the local cache (visible color)); zebra/DZB201 (site photo not in the local cache (visible color)); zebra/YZBK101 (site photo not in the local cache (visible color)); zebra/YZBK103 (site photo not in the local cache (visible color)); zebra/YZBK105 (site photo not in the local cache (visible color)); zebra/YZBK106 (site photo not in the local cache (visible color)); zebra/DZBLW02 (site photo not in the local cache (visible color)); zebra/DZBLW03 (site photo not in the local cache (visible color)); zebra/DZBLW04 (site photo not in the local cache (visible color)); zebra/DZBLW05 (site photo not in the local cache (hidden color)); zebra/DZBJB01 (site photo not in the local cache (hidden color)); zebra/DZBJB02 (site photo not in the local cache (visible color)); zebra/DZBJB03 (site photo not in the local cache (hidden color)); zebra/DZBZW02 (site photo not in the local cache (visible color)); zebra/DZBZW03 (site photo not in the local cache (visible color)); zebra/DZBZW06 (site photo not in the local cache (visible color)); zebra/DZBZW07 (site photo not in the local cache (hidden color)); zebra/BF25051 (site photo not in the local cache (visible color)); zebra/BF25052 (site photo not in the local cache (visible color)); zebra/BF25053 (site photo not in the local cache (visible color)); zebra/BF25054 (site photo not in the local cache (visible color)); zebra/BF25031 (site photo not in the local cache (visible color)); zebra/BF25032 (site photo not in the local cache (visible color)); zebra/BF25033 (site photo not in the local cache (visible color)); zebra/BF25035 (site photo not in the local cache (visible color)); drapery/SP26030004 (site photo not in the local cache (hidden color)); roller/YB180001 (site photo not in the local cache (visible color)); roller/YB180004 (site photo not in the local cache (visible color)); roller/YB180005 (site photo not in the local cache (visible color)); roller/YB120006 (site photo not in the local cache (visible color)); roller/MB5108 (site photo not in the local cache (visible color)); roller/YB050002 (site photo not in the local cache (visible color)); roller/MBF0201 (site photo not in the local cache (visible color)); roller/XB1700-4 (site photo not in the local cache (visible color)); roller/DBU2001 (site photo not in the local cache (visible color)); roller/DBU4001 (site photo not in the local cache (visible color)); roller/DBU5001 (site photo not in the local cache (visible color)); roller/DBU8001 (site photo not in the local cache (visible color)); roller/DBU9001 (site photo not in the local cache (visible color)); roller/DBE1001 (site photo not in the local cache (visible color)); roller/DBE2001 (site photo not in the local cache (visible color)); roller/DBE3001 (site photo not in the local cache (visible color)); roller/DBE7001 (site photo not in the local cache (visible color)); roller/MBF181 (site photo not in the local cache (visible color)); roller/MBF182 (site photo not in the local cache (visible color)); roller/MBF183 (site photo not in the local cache (visible color)); roller/MBF185 (site photo not in the local cache (visible color)); roller/MBF066 (site photo not in the local cache (visible color)); roller/MBF064 (site photo not in the local cache (visible color)); roller/MBF062 (site photo not in the local cache (visible color)); roller/YBS1911 (site photo not in the local cache (visible color)); roller/YBS1912 (site photo not in the local cache (visible color)); roller/YBS1913 (site photo not in the local cache (visible color)); roller/YBS1914 (site photo not in the local cache (visible color)); roller/YBS1915 (site photo not in the local cache (visible color)); roller/YBU1901 (site photo not in the local cache (visible color)); roller/YBU1902 (site photo not in the local cache (visible color)); roller/YBU1903 (site photo not in the local cache (visible color)); roller/YBU1907 (site photo not in the local cache (visible color)); roller/YBU1908 (site photo not in the local cache (visible color)); roller/YS180001 (site photo not in the local cache (visible color)); roller/YS180005 (site photo not in the local cache (visible color)); roller/DTL1002 (site photo not in the local cache (visible color)); roller/YS120006 (site photo not in the local cache (visible color)); roller/ML5108 (site photo not in the local cache (visible color)); roller/YS203810 (site photo not in the local cache (visible color)); roller/YS203504 (site photo not in the local cache (visible color)); roller/MLH201 (site photo not in the local cache (visible color)); roller/YLS1111 (site photo not in the local cache (visible color)); roller/YLS1112 (site photo not in the local cache (visible color)); roller/YLS1113 (site photo not in the local cache (visible color)); roller/YLS1114 (site photo not in the local cache (visible color)); roller/YLS1115 (site photo not in the local cache (visible color)); roller/YLU1101 (site photo not in the local cache (visible color)); roller/YLU1102 (site photo not in the local cache (visible color)); roller/YLU1103 (site photo not in the local cache (visible color)); roller/YLU1107 (site photo not in the local cache (visible color)); roller/YLU1108 (site photo not in the local cache (visible color)); roller/MLH066 (site photo not in the local cache (visible color)); roller/MLH064 (site photo not in the local cache (visible color)); roller/MLH062 (site photo not in the local cache (visible color)); roller/MLH181 (site photo not in the local cache (hidden color)); roller/MLH182 (site photo not in the local cache (hidden color)); roller/MLH183 (site photo not in the local cache (hidden color)); roller/MLH185 (site photo not in the local cache (hidden color)); roller/HSS00101 (site photo not in the local cache (visible color)); roller/HSS00105 (site photo not in the local cache (visible color)); roller/HSS00107 (site photo not in the local cache (visible color)); roller/WSS010101 (site photo not in the local cache (visible color)); roller/WSS030101 (site photo not in the local cache (visible color)); roller/WSS050101 (site photo not in the local cache (visible color)); roller/WSS033132 (site photo not in the local cache (visible color)); roller/WSS013132 (site photo not in the local cache (visible color)); roller/WSS033119 (site photo not in the local cache (visible color)); roller/WSS013119 (site photo not in the local cache (visible color)); roller/WSS030819 (site photo not in the local cache (visible color)); roller/WSS010819 (site photo not in the local cache (visible color)); roller/WSS030808 (site photo not in the local cache (visible color)); roller/WSS010808 (site photo not in the local cache (visible color)); roller/HSB0001 (site photo not in the local cache (visible color)); roller/HSB0016 (site photo not in the local cache (visible color)); roller/HSB0017 (site photo not in the local cache (visible color)); roller/XSS010101 (site photo not in the local cache (visible color)); roller/XSS010105 (site photo not in the local cache (visible color)); roller/XSS30105 (site photo not in the local cache (visible color)); roller/HSS050M01 (site photo not in the local cache (visible color)); roller/HSS050M16 (site photo not in the local cache (visible color)); roller/HSS50M03 (site photo not in the local cache (visible color)); roller/HSS50M17 (site photo not in the local cache (visible color)); roller/WSS23101 (site photo not in the local cache (hidden color)); roller/WSS231919 (site photo not in the local cache (hidden color)); cellular/YHC25LB01 (the catalog shows it, the portal list does not have it and the site does not have it: not added); cellular/ZH38HT8700 (the catalog shows it, the portal list does not have it and the site does not have it: not added); cellular/ZH25HTS8700 (the catalog shows it, the portal list does not have it and the site does not have it: not added); cellular/YRC38L002 (the catalog shows it, the portal list does not have it and the site does not have it: not added); cellular/YRC38L003 (the catalog shows it, the portal list does not have it and the site does not have it: not added)

## Roman (plain)

Plain Roman (portal product 29, 0 fabrics) is added **hidden**, in the Roman line only, in a hidden holder price group, and is on the needs-price-sheet list: its portal price (about 52 to 75 at 36x48) is far below the tailored Roman tiers (106 and up), so it must not be priced from the tailored grids.
