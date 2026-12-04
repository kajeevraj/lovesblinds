# Supplier color update, Dec 2026: dry run on LIVE (round 2, with your answers)

Generated 2026-12-04T16:11:58.351Z by `node scripts/supplier-update.mjs --dry --target live`. **Nothing was written anywhere.** Live was only READ.

Inputs: 476 portal rows = 454 unique codes; 520 catalog photos; 104 portal price tiers. The live project holds 437 colors (1 hidden).

## 1. How many colors become visible, per line

| Line | New colors | Visible after apply | Hidden: needs price sheet | Hidden: no photo | Hidden: other | Code fixes (existing) |
|---|---|---|---|---|---|---|
| Roller | 99 | **79** | 6 | 14 | 0 | 2 |
| Zebra | 17 | **13** | 0 | 0 | 4 | 0 |
| Shangri-La | 9 | **9** | 0 | 0 | 0 | 0 |
| Cellular | 102 | **2** | 80 | 19 | 1 | 1 |
| Drapery & Tailored Roman | 2 | **0** | 0 | 2 | 0 | 0 |
| Dream Curtains | 11 | **0** | 0 | 11 | 0 | 0 |
| Roman (plain) | 95 | **0** | 95 | 0 | 0 | 0 |
| Woven Wood (inactive line) | 30 | **0** | 30 | 0 | 0 | 0 |
| Venetian wood (inactive line) | 60 | **0** | 60 | 0 | 0 | 0 |
| **Total** | 425 | **103** | | | | 3 |

The 8 BF colors are counted under Shangri-La (visible there); they are also placed hidden in Zebra and in the Butterfly line. Dream Curtains B styles to attach: 2 (0 to colors on the site, all already attached, 2 to new colors).

**Hidden for another reason (5):** DZBLW05 (photo and portal name disagree (portal says "Golden Brown" (Brown), the photo reads Gray): check the code against a physical swatch); DZBJB01 (photo and portal name disagree (portal says "Coffee" (Brown), the photo reads Gray): check the code against a physical swatch); DZBJB03 (photo and portal name disagree (portal says "Brown" (Brown), the photo reads Gray): check the code against a physical swatch); DZBZW07 (photo and portal name disagree (portal says "Black" (Charcoal/Black), the photo reads Blue): check the code against a physical swatch); YHC38LB01 (not offered as Cellular top-down/bottom-up / Cellular day & night on the portal, but our Cellular line sells that system: hidden until you decide; photo and portal name disagree (portal says "Snow White" (White), the photo reads Blue): check the code against a physical swatch)

## 2. Code fixes on existing colors

| Line | Color | Site code now | Portal code | Result |
|---|---|---|---|---|
| Cellular | "Goose Yellow" | YHC38L11 | YHC38SL11 | rename; id, name, photo, price group and history unchanged |
| Roller | "Coffee" | YSS-L1-507 | YSSL1-507 | rename; id, name, photo, price group and history unchanged |
| Roller | "Brown" | YS190005 | YS19005 | rename; id, name, photo, price group and history unchanged |

Orders and carts: the cart and saved orders point at the color's **id**, which does not change, and the order email reads the **current** supplier code from the catalog when the order is sent, so a new order carries the new code and old saved orders keep what they sent. (Checked against the code in `api/quote.js` and `src/data/catalogApi.js`; staging is tested after apply.)

### Hidden because they are not on the supplier order form any more (not deleted)

| Line | Code | Name | State now | Result |
|---|---|---|---|---|
| Zebra | DZB4301 | "Buff Beige" | visible | will be hidden |
| Zebra | DZB4303 | "Mocha Brown" | visible | will be hidden |
| Zebra | DZB4304 | "Cocoa Chocolate" | visible | will be hidden |
| Roller | YB120007 | "Nickel Gray" | visible | will be hidden |
| Shangri-La | YSLL901 | "Blossom White" | visible | will be hidden |

Cross-check: the site colors in Roller, Zebra, Shangri-La and Cellular whose code is on neither the portal list nor the price tiers: **5** (exactly the five above).

## 3. Needs a price sheet (colors hidden because no color on the site shares their price tier)

279 colors (a BF color appears once for Zebra and once for Butterfly).

| Line | Portal product | Tier (36x48 / 96x96) | Colors | Codes |
|---|---|---|---|---|
| Roller | Solar | 49.53 / 189.3 | 4 | MLH181, MLH182, MLH183, MLH185 |
| Roller | Screen View | 48.82 / 184.72 | 2 | WSS23101, WSS231919 |
| Zebra | Zebra (BF colors) | 72.76 / 228.55 | 8 | BF25051, BF25052, BF25053, BF25054, BF25031, BF25032, BF25033, BF25035 |
| Cellular | Cellular | 56.92 / 198.57 | 6 | YRC45L001, 45HSL001, 45HSL12-0105, 45HSL14-4500, 45HSL16-3915, 45HSL025 |
| Cellular | Cellular top-down/bottom-up | 65.04 / 233 | 7 | YRC45L001, 45HSL001, 45HSL12-0105, 45HSL14-4500, 45HSL14-4202, 45HSL16-3915, 45HSL025 |
| Cellular | Cellular day & night | 74.26 / 282.18 | 7 | YRC45L001, 45HSL001, 45HSL12-0105, 45HSL14-4500, 45HSL14-4202, 45HSL16-3915, 45HSL025 |
| Cellular | Cellular | not on the price list | 1 | 45HSL14-4202 |
| Cellular | Cellular | 57.94 / 204.04 | 7 | YRC45LB001, 45HSLB001, 45HSLB12-0105, 45HSLB14-4500, 45HSLB14-4202, 45HSLB16-3915, 45HSLB025 |
| Cellular | Cellular top-down/bottom-up | 66.07 / 238.46 | 7 | YRC45LB001, 45HSLB001, 45HSLB12-0105, 45HSLB14-4500, 45HSLB14-4202, 45HSLB16-3915, 45HSLB025 |
| Cellular | Cellular day & night | 75.29 / 287.65 | 7 | YRC45LB001, 45HSLB001, 45HSLB12-0105, 45HSLB14-4500, 45HSLB14-4202, 45HSLB16-3915, 45HSLB025 |
| Cellular | Cellular | 56.55 / 196.6 | 12 | YHC25LB20, YHC25LB002, YHC25LB11, YHC25LB630, YHC25LB003, YHC25LB005, YHC25LB007, YHC25LB008, YHC25LB009, YHC25LB019, YHC25LB022, YHC25LB028 |
| Cellular | Cellular top-down/bottom-up | - / - | 12 | YHC25LB20, YHC25LB002, YHC25LB11, YHC25LB630, YHC25LB003, YHC25LB005, YHC25LB007, YHC25LB008, YHC25LB009, YHC25LB019, YHC25LB022, YHC25LB028 |
| Cellular | Cellular day & night | 71.19 / 265.79 | 22 | YHC25LB20, YHC25LB002, YHC25LB11, YHC25LB630, YHC25LB003, YHC25LB005, YHC25LB007, YHC25LB008, YHC25LB009, YHC25LB019, YHC25LB022, YHC25LB028, YHC25SL20, YHC25SL11, YHC25SL630, YHC25SL01, YRC25L002, YRC25L003, YRC25L005, YRC25L007, YRC25L008, YRC25L009 |
| Cellular | Cellular | 54.91 / 187.86 | 10 | YHC25SL20, YHC25SL11, YHC25SL630, YHC25SL01, YRC25L002, YRC25L003, YRC25L005, YRC25L007, YRC25L008, YRC25L009 |
| Cellular | Cellular top-down/bottom-up | 62.83 / 221.19 | 10 | YHC25SL20, YHC25SL11, YHC25SL630, YHC25SL01, YRC25L002, YRC25L003, YRC25L005, YRC25L007, YRC25L008, YRC25L009 |
| Cellular | Cellular | 64.36 / 238.28 | 5 | ZH38FSB1101, ZH38FSB1102, ZH38FSB1104, ZH38FSB1107, ZH38FSB1119 |
| Cellular | Cellular top-down/bottom-up | 72.83 / 274.53 | 5 | ZH38FSB1101, ZH38FSB1102, ZH38FSB1104, ZH38FSB1107, ZH38FSB1119 |
| Cellular | Cellular day & night | 83.76 / 332.82 | 10 | ZH38FSB1101, ZH38FSB1102, ZH38FSB1104, ZH38FSB1107, ZH38FSB1119, ZH38FS1101, ZH38FS1102, ZH38FS1104, ZH38FS1107, ZH38FS1119 |
| Cellular | Cellular top-down/bottom-up | 71.01 / 264.82 | 5 | ZH38FS1101, ZH38FS1102, ZH38FS1104, ZH38FS1107, ZH38FS1119 |
| Cellular | Cellular | 73.47 / 286.86 | 6 | ZH38HKB101, ZH38HKB102, ZH38HKB103, ZH38HKB104, ZH38HKB106, ZH38HKB107 |
| Cellular | Cellular top-down/bottom-up | 81.94 / 323.11 | 6 | ZH38HKB101, ZH38HKB102, ZH38HKB103, ZH38HKB104, ZH38HKB106, ZH38HKB107 |
| Cellular | Cellular day & night | - / - | 20 | ZH38HKB101, ZH38HKB102, ZH38HKB103, ZH38HKB104, ZH38HKB106, ZH38HKB107, ZH38HK101, ZH38HK102, ZH38HK103, ZH38HK104, ZH38HK106, ZH38HK107, ZH45HKDB0310, ZH45HKDB0311, ZH45HKDB0312, ZH45HKDB0313, ZH45HKD0310, ZH45HKD0311, ZH45HKD0312, ZH45HKD0313 |
| Cellular | Cellular | 69.83 / 267.43 | 6 | ZH38HK101, ZH38HK102, ZH38HK103, ZH38HK104, ZH38HK106, ZH38HK107 |
| Cellular | Cellular top-down/bottom-up | 78.29 / 303.68 | 6 | ZH38HK101, ZH38HK102, ZH38HK103, ZH38HK104, ZH38HK106, ZH38HK107 |
| Cellular | Cellular | 80.76 / 325.72 | 4 | ZH45HKDB0310, ZH45HKDB0311, ZH45HKDB0312, ZH45HKDB0313 |
| Cellular | Cellular top-down/bottom-up | 89.4 / 362.94 | 4 | ZH45HKDB0310, ZH45HKDB0311, ZH45HKDB0312, ZH45HKDB0313 |
| Cellular | Cellular | 77.48 / 308.23 | 4 | ZH45HKD0310, ZH45HKD0311, ZH45HKD0312, ZH45HKD0313 |
| Cellular | Cellular top-down/bottom-up | 86.31 / 346.43 | 4 | ZH45HKD0310, ZH45HKD0311, ZH45HKD0312, ZH45HKD0313 |
| Cellular | Cellular day & night | 90.32 / 367.8 | 7 | YWC38ZXB01, YWC38ZXB02, YWC38ZXB03, YWC38ZXB05, YWC38ZXB06, YWC38ZXB07, YWC38ZXB08 |
| Cellular | Cellular | 66 / 247.03 | 7 | YWC38ZX01, YWC38ZX02, YWC38ZX03, YWC38ZX05, YWC38ZX06, YWC38ZX07, YWC38ZX08 |
| Cellular | Cellular top-down/bottom-up | 82.12 / 324.08 | 7 | YWC38ZX01, YWC38ZX02, YWC38ZX03, YWC38ZX05, YWC38ZX06, YWC38ZX07, YWC38ZX08 |
| Cellular | Cellular day & night | 89.4 / 362.94 | 7 | YWC38ZX01, YWC38ZX02, YWC38ZX03, YWC38ZX05, YWC38ZX06, YWC38ZX07, YWC38ZX08 |
| Roman (plain) | Roman (plain) | 71.6 / 0 | 38 | XL241501, XL241601, XL241101, XL241001, XLD28201, XLD28402, XLS20501, XLS20503, XLS20701, XLS20801, XLK22801, XLK22802, XL27001, XL27003, XL27004, XL27008, XLM235205, XLM235201, XLM235202, XLM235203, XLM235204, XLM230101, XLM230103, XLR230101, XLR230103, XLM236009, XLM236001, XLM236005, XL236701, XL236201, XL236301, XL236401, XL236601, XLH33315, XLH33302, XLH33307, XLH33310, XLH33313 |
| Roman (plain) | Roman (plain) | 51.9 / 0 | 3 | XL240701, XL240801, XL240901 |
| Roman (plain) | Roman (plain) | 74.61 / 0 | 13 | XLG52708, XLG52705, XLG52706, XLG52707, XLG52909, XLG52906, XLG52907, XLG52908, XLR235205, XLR235201, XLR235002, XLR235203, XLR235204 |
| Roman (plain) | Roman (plain) | 52.64 / 0 | 2 | XLF240901, XLF241801 |
| Roman (plain) | Roman (plain) | 52.64 / 222.98 | 3 | YLH0066, YLH0062, YLH0065 |
| Roman (plain) | Roman (plain) | 55.58 / 240.46 | 3 | YLHB0066, YLHB0062, YLHB0065 |
| Roman (plain) | Roman (plain) | 51.9 / 218.6 | 4 | YLH0121, YLH0122, YLH0125, YLH0123 |
| Roman (plain) | Roman (plain) | 52.64 / 221.23 | 10 | YLH0301, YLH0302, YLH0303, SLH170560001, SLH170560003, SLH170560004, SLHB17070-1, SLHB17070-2, SLHB17070-12, SLHB17070-13 |
| Roman (plain) | Roman (plain) | 58.82 / 252.71 | 2 | SLHB23021-1, SLHB23021-2 |
| Roman (plain) | Roman (plain) | 56.9 / 248.33 | 3 | SLHB12016-1, SLHB12016-2, SLHB12016-4 |
| Roman (plain) | Roman (plain) | 53.67 / 227.35 | 3 | SLH18050-1, SLH18050-2, SLH18050-3 |
| Roman (plain) | Roman (plain) | 58.82 / 259.7 | 3 | SLHB13009-1, SLHB13009-2, SLHB13009-3 |
| Roman (plain) | Roman (plain) | 53.67 / 229.1 | 4 | BLHM1201, BLH1235, BLH1271, BLH1201 |
| Roman (plain) | Roman (plain) | 56.9 / 225.6 | 2 | SLH23021-1, SLH23021-2 |
| Roman (plain) | Roman (plain) | 54.52 / 207.24 | 2 | YLH3608, YLH3602 |
| Woven Wood (inactive line) | Woven Wood | not on the price list | 30 | F1639, F1640, F1612, F1609, F1608, F1605, G1605, E1603-4, E1610-1, E1617, Z2504, Z2503, Z2501, Z2001, C1610, C1801, C1605, C1604, B1616-1, B1601, B1609, A1606, A1607, A1605, CY-D-139, CY-D-140, CY-D-146, B1604, B1616, CY-D-141 |
| Venetian wood (inactive line) | Venetian (wood) | 29.26 / 156.04 | 25 | J01, J02, J06, J07, J08, J09, J11, J12, J18, J-019, J-020, J-021, J-022, J030, J035, J-036, J-041, J-043, J045, J046, 012, B-1004, B-1007, B-1012, B-1017 |
| Venetian wood (inactive line) | Venetian (wood) | 28.08 / 149.75 | 4 | P-1015, P-1016, P-1017, P-1019 |
| Venetian wood (inactive line) | Venetian (wood) | 23.36 / 124.58 | 1 | FX001 |
| Venetian wood (inactive line) | Venetian (wood) | 81.89 / 428.1 | 30 | N001, N002, N003, N005, N006, N007, N009, N010, N011, N013, N016, N021, N025, N026, N027, N033, N034, N036, N041, N043, N045, N046, N051, N052, N053, N055, N056, N057, N058, N059 |
| Butterfly (inactive line) | Butterfly | not on the price list | 8 | BF25051, BF25052, BF25053, BF25054, BF25031, BF25032, BF25033, BF25035 |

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

- **Typo candidates you have not ruled on (7, not added):** YZB207 (YZB2007; catalog photo of YZB207 vs the site photo of YZB2007 "Teak Brown": score 17.1 (clearly different: probably a different color); price tier of YZB207 differs from YZB2007's (56.66/207.08 vs 58.82/220.93): probably a different color); YZB504 (YZB5004; catalog photo of YZB504 vs the site photo of YZB5004 "Platinum Gray": score 16.5 (clearly different: probably a different color); price tier of YZB504 differs from YZB5004's (56.66/202.77 vs 61.69/239.29): probably a different color); YRC38L028 (YHC38L028; no catalog photo); YRC38L008 (YHC38L008; no catalog photo); SP018045 (SP26018045; no catalog photo); SPT261001 (no match); SP260030004 (SP26003004/SP26030004; no catalog photo)
- **Skipped by your rulings (9):** YS0500007, YB10003, YB01015, YSLP101, SP2604801, SP2603501, SP2603901, SP2605001, SP2605401
- **Cellular colors the portal offers only as standard (not top-down/bottom-up or day & night), hidden:** 7: YHC38LB028, YHC38LB01, 38HSL14-4500, 38HSL021, 38HSL0180, 38HSL16-3915, 38HSL025. Our Cellular line sells all three systems, so I did not show them.
- **Catalog photos that differ from the site's (35):** `side-by-side.html`; none replaced.
- **Migration 29** (Woven Wood, Venetian wood, Butterfly lines) is not applied on live: 90 colors in those lines (and the BF placement in Butterfly) wait for it. Paste `supabase/migrations/20261204000029_inactive_product_lines.sql` into the SQL Editor (staging first).

## Roller

### a) Already on the site (2)

2 visible, 0 hidden.

Visible: YS19005 (was YS190005), YSSL1-507 (was YSS-L1-507)

### b) New colors with a catalog photo (85)

| Code | Proposed name | Portal name | Color family | Texture | Price group | Status |
|---|---|---|---|---|---|---|
| YS180001 | **Straw Beige** (from the photo) | Kaki | Beige/Tan | slub | Aries (price tier 50.25 / 193.87 for Solar: 4 colors on the site, price group "Aries") | visible |
| YS180005 | **Pebble White** (from the photo) | White Grey | White | slub | Aries (price tier 50.25 / 193.87 for Solar: 4 colors on the site, price group "Aries") | visible · note: photo reads Gray, the supplier calls it "White Gray" (White): family and name follow the supplier |
| YS120006 | **Henna Brown** (from the photo) | Chocolate | Brown | linen | Taurus (price tier 48.82 / 184.72 for Solar: 14 colors on the site, price group "Taurus") | visible · note: its tier has 4 price groups that price the same (Taurus, Gemini, Libra, Scorpio); "Taurus" chosen by code series: check the specs shown for it; photo reads Charcoal/Black, the supplier calls it "Chocolate" (Brown): family and name follow the supplier |
| DTL1002 | **Meringue White** (from the photo) | White | White | smooth | Taurus (price tier 48.82 / 184.72 for Solar: 14 colors on the site, price group "Taurus") | visible · note: its tier has 4 price groups that price the same (Taurus, Gemini, Libra, Scorpio); "Taurus" chosen as the one with most colors in the tier: check the specs shown for it |
| ML5108 | **Pearl White** (from the photo) | White | White | smooth | Pisces (price tier 45.94 / 169.3 for Solar: 2 colors on the site, price group "Pisces") | visible |
| YS203810 | **Off White** (portal name) | Off White | White | mesh | Leo (price tier 47.38 / 175.51 for Solar: 4 colors on the site, price group "Leo") | visible |
| YS203504 | **Storm Gray** (from the photo) | Light Grey | Gray | mesh | Leo (price tier 47.38 / 175.51 for Solar: 4 colors on the site, price group "Leo") | visible |
| MLH201 | **Pebble Gray** (from the photo) | Light Grey | Gray | slub | Taurus (price tier 48.82 / 184.72 for Solar: 14 colors on the site, price group "Taurus") | visible · note: its tier has 4 price groups that price the same (Taurus, Gemini, Libra, Scorpio); "Taurus" chosen as the one with most colors in the tier: check the specs shown for it |
| YLS1111 | **Snow White** (from the photo) | White | White | smooth | Pisces (price tier 45.94 / 169.3 for Solar: 2 colors on the site, price group "Pisces") | visible |
| YLS1112 | **Sand Beige** (from the photo) | Beige | Beige/Tan | smooth | Pisces (price tier 45.94 / 169.3 for Solar: 2 colors on the site, price group "Pisces") | visible · note: photo reads White, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| YLS1113 | **Mist Gray** (from the photo) | Silver | Gray | smooth | Pisces (price tier 45.94 / 169.3 for Solar: 2 colors on the site, price group "Pisces") | visible · note: photo reads White, the supplier calls it "Silver" (Gray): family and name follow the supplier |
| YLS1114 | **Flannel Gray** (from the photo) | Light Grey | Gray | slub | Pisces (price tier 45.94 / 169.3 for Solar: 2 colors on the site, price group "Pisces") | visible |
| YLS1115 | **Dark Gray** (portal name) | Dark Grey | Gray | slub | Pisces (price tier 45.94 / 169.3 for Solar: 2 colors on the site, price group "Pisces") | visible |
| YLU1101 | **Chalk White** (from the photo) | Off White | White | smooth | Pisces (price tier 45.94 / 169.3 for Solar: 2 colors on the site, price group "Pisces") | visible |
| YLU1102 | **Milk White** (from the photo) | White | White | smooth | Pisces (price tier 45.94 / 169.3 for Solar: 2 colors on the site, price group "Pisces") | visible |
| YLU1103 | **Oatmeal Beige** (from the photo) | Latte | Beige/Tan | slub | Pisces (price tier 45.94 / 169.3 for Solar: 2 colors on the site, price group "Pisces") | visible · note: photo reads White, the supplier calls it "Latte" (Beige/Tan): family and name follow the supplier |
| YLU1107 | **Dove Gray** (from the photo) | Light Grey | Gray | slub | Pisces (price tier 45.94 / 169.3 for Solar: 2 colors on the site, price group "Pisces") | visible · note: photo reads White, the supplier calls it "Light Gray" (Gray): family and name follow the supplier |
| YLU1108 | **Fog Gray** (from the photo) | Dark Grey | Gray | slub | Pisces (price tier 45.94 / 169.3 for Solar: 2 colors on the site, price group "Pisces") | visible |
| MLH066 | **Alabaster White** (from the photo) | Frog White | White | smooth | Taurus (price tier 48.82 / 184.72 for Solar: 14 colors on the site, price group "Taurus") | visible · note: its tier has 4 price groups that price the same (Taurus, Gemini, Libra, Scorpio); "Taurus" chosen as the one with most colors in the tier: check the specs shown for it |
| MLH064 | **Cream Beige** (portal name) | Cream Beige | Cream/Ivory | smooth | Taurus (price tier 48.82 / 184.72 for Solar: 14 colors on the site, price group "Taurus") | visible · note: its tier has 4 price groups that price the same (Taurus, Gemini, Libra, Scorpio); "Taurus" chosen as the one with most colors in the tier: check the specs shown for it; photo reads White, the supplier calls it "Cream Beige" (Cream/Ivory): family and name follow the supplier |
| MLH062 | **Flax Beige** (from the photo) | Latte | Beige/Tan | linen | Taurus (price tier 48.82 / 184.72 for Solar: 14 colors on the site, price group "Taurus") | visible · note: its tier has 4 price groups that price the same (Taurus, Gemini, Libra, Scorpio); "Taurus" chosen as the one with most colors in the tier: check the specs shown for it; photo reads Cream/Ivory, the supplier calls it "Latte" (Beige/Tan): family and name follow the supplier |
| MLH181 | **Marshmallow White** (from the photo) | White | White | slub | NEW hidden group: Roller solar (needs price sheet) | hidden: needs price sheet: no color on the site is in its price tier (49.53 / 189.3 for Solar) |
| MLH182 | **Almond Beige** (from the photo) | Beige | Beige/Tan | slub | NEW hidden group: Roller solar (needs price sheet) | hidden: needs price sheet: no color on the site is in its price tier (49.53 / 189.3 for Solar) · note: photo reads White, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| MLH183 | **Wolf Gray** (from the photo) | Coffee | Pattern/Multi | slub | NEW hidden group: Roller solar (needs price sheet) | hidden: needs price sheet: no color on the site is in its price tier (49.53 / 189.3 for Solar) |
| MLH185 | **Black Chocolate** (portal name) | Black Chocolate | Charcoal/Black | slub | NEW hidden group: Roller solar (needs price sheet) | hidden: needs price sheet: no color on the site is in its price tier (49.53 / 189.3 for Solar) |
| YB180004 | **Zinc Gray** (from the photo) | Grey | Gray | slub | Stone (price tier 54.56 / 221.5 for Blackout: 3 colors on the site, price group "Stone") | visible |
| YB180001 | **Cloud Gray** (from the photo) | Kaki | Gray | slub | Stone (price tier 54.56 / 221.5 for Blackout: 3 colors on the site, price group "Stone") | visible |
| YB180005 | **Sandy White** (from the photo) | White Grey | White | slub | Stone (price tier 54.56 / 221.5 for Blackout: 3 colors on the site, price group "Stone") | visible · note: photo reads Gray, the supplier calls it "White Gray" (White): family and name follow the supplier |
| YB120006 | **Peat Brown** (from the photo) | Chocolate | Brown | slub | Serenity (price tier 53.12 / 212.29 for Blackout: 4 colors on the site, price group "Serenity") | visible · note: its tier has 2 price groups that price the same (Serenity, Serenity); "Serenity" chosen by code series: check the specs shown for it; photo reads Charcoal/Black, the supplier calls it "Chocolate" (Brown): family and name follow the supplier |
| MB5108 | **Vapor White** (from the photo) | White | White | slub | Pansy (price tier 48.82 / 184.72 for Blackout: 12 colors on the site, price group "Pansy") | visible · note: its tier has 3 price groups that price the same (Eris, Pansy, Violet); "Pansy" chosen as the one with most colors in the tier: check the specs shown for it |
| YB050002 | **Wheat Beige** (from the photo) | Beige | Beige/Tan | slub | Eris (price tier 48.82 / 184.72 for Blackout: 12 colors on the site, price group "Eris") | visible · note: its tier has 3 price groups that price the same (Eris, Pansy, Violet); "Eris" chosen by code series: check the specs shown for it; photo reads White, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| MBF0201 | **Heather Gray** (from the photo) | Linen Grey | Gray | slub | Danaus (price tier 51.68 / 203.08 for Blackout: 3 colors on the site, price group "Danaus") | visible · note: photo reads White, the supplier calls it "Linen Gray" (Gray): family and name follow the supplier |
| XB1700-4 | **Vanilla Cream** (from the photo) | Cream | Cream/Ivory | linen | Pixels (price tier 48.09 / 0 for Blackout: 1 color on the site, price group "Pixels") | visible · note: photo reads White, the supplier calls it "Cream" (Cream/Ivory): family and name follow the supplier |
| DBU2001 | **Almond** (portal name) | Almond | White | mesh | Ushas (price tier 49.53 / 189.3 for Blackout: 3 colors on the site, price group "Ushas") | visible |
| DBU4001 | **Marshmallow** (portal name) | Marshmallow | White | slub | Ushas (price tier 49.53 / 189.3 for Blackout: 3 colors on the site, price group "Ushas") | visible |
| DBU5001 | **Soba** (portal name) | Soba | Beige/Tan | slub | Ushas (price tier 49.53 / 189.3 for Blackout: 3 colors on the site, price group "Ushas") | visible |
| DBU8001 | **Ash** (portal name) | Ash | Gray | slub | Ushas (price tier 49.53 / 189.3 for Blackout: 3 colors on the site, price group "Ushas") | visible |
| DBU9001 | **Steel** (portal name) | Steel | Charcoal/Black | mesh | Ushas (price tier 49.53 / 189.3 for Blackout: 3 colors on the site, price group "Ushas") | visible · note: the preview color the site will derive (#38383b) is 17 away from the photo average (#605f63): check it on the preview |
| DBE1001 | **Moonlight** (portal name) | Moonlight | White | mesh | Ushas (price tier 49.53 / 189.3 for Blackout: 3 colors on the site, price group "Ushas") | visible |
| DBE2001 | **Alabaster** (portal name) | Alabaster | White | slub | Ushas (price tier 49.53 / 189.3 for Blackout: 3 colors on the site, price group "Ushas") | visible |
| DBE3001 | **Dune** (portal name) | Dune | Gray | slub | Ushas (price tier 49.53 / 189.3 for Blackout: 3 colors on the site, price group "Ushas") | visible |
| DBE7001 | **Cinder** (portal name) | Cinder | Gray | slub | Ushas (price tier 49.53 / 189.3 for Blackout: 3 colors on the site, price group "Ushas") | visible |
| MBF181 | **Satin White** (from the photo) | White | White | slub | Stone (price tier 54.56 / 221.5 for Blackout: 3 colors on the site, price group "Stone") | visible |
| MBF182 | **Biscuit Beige** (from the photo) | Beige | Beige/Tan | slub | Stone (price tier 54.56 / 221.5 for Blackout: 3 colors on the site, price group "Stone") | visible · note: photo reads White, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| MBF183 | **Hazelnut Brown** (from the photo) | Coffee | Brown | slub | Stone (price tier 54.56 / 221.5 for Blackout: 3 colors on the site, price group "Stone") | visible · note: photo reads Beige/Tan, the supplier calls it "Coffee" (Brown): family and name follow the supplier |
| MBF185 | **Charcoal Black** (from the photo) | Black Chocolate | Charcoal/Black | slub | Stone (price tier 54.56 / 221.5 for Blackout: 3 colors on the site, price group "Stone") | visible |
| MBF066 | **Cotton White** (from the photo) | Frog White | White | smooth | Serenity (price tier 53.12 / 212.29 for Blackout: 4 colors on the site, price group "Serenity") | visible · note: its tier has 2 price groups that price the same (Serenity, Serenity); "Serenity" chosen as the one with most colors in the tier: check the specs shown for it |
| MBF064 | **Ivory Cream** (from the photo) | Cream Beige | Cream/Ivory | smooth | Serenity (price tier 53.12 / 212.29 for Blackout: 4 colors on the site, price group "Serenity") | visible · note: its tier has 2 price groups that price the same (Serenity, Serenity); "Serenity" chosen as the one with most colors in the tier: check the specs shown for it; photo reads White, the supplier calls it "Cream Beige" (Cream/Ivory): family and name follow the supplier |
| MBF062 | **Buff Beige** (from the photo) | Latte | Beige/Tan | linen | Serenity (price tier 53.12 / 212.29 for Blackout: 4 colors on the site, price group "Serenity") | visible · note: its tier has 2 price groups that price the same (Serenity, Serenity); "Serenity" chosen as the one with most colors in the tier: check the specs shown for it; photo reads White, the supplier calls it "Latte" (Beige/Tan): family and name follow the supplier |
| YBS1911 | **Lily White** (from the photo) | White | White | smooth | Pansy (price tier 48.82 / 184.72 for Blackout: 12 colors on the site, price group "Pansy") | visible · note: its tier has 3 price groups that price the same (Eris, Pansy, Violet); "Pansy" chosen as the one with most colors in the tier: check the specs shown for it |
| YBS1912 | **Dune Beige** (from the photo) | Beige | Beige/Tan | slub | Pansy (price tier 48.82 / 184.72 for Blackout: 12 colors on the site, price group "Pansy") | visible · note: its tier has 3 price groups that price the same (Eris, Pansy, Violet); "Pansy" chosen as the one with most colors in the tier: check the specs shown for it; photo reads White, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| YBS1913 | **Mouse Gray** (from the photo) | Silver | Gray | linen | Pansy (price tier 48.82 / 184.72 for Blackout: 12 colors on the site, price group "Pansy") | visible · note: its tier has 3 price groups that price the same (Eris, Pansy, Violet); "Pansy" chosen as the one with most colors in the tier: check the specs shown for it |
| YBS1914 | **Tin Gray** (from the photo) | Light Grey | Gray | slub | Pansy (price tier 48.82 / 184.72 for Blackout: 12 colors on the site, price group "Pansy") | visible · note: its tier has 3 price groups that price the same (Eris, Pansy, Violet); "Pansy" chosen as the one with most colors in the tier: check the specs shown for it |
| YBS1915 | **Quartz Gray** (from the photo) | Dark Grey | Gray | linen | Pansy (price tier 48.82 / 184.72 for Blackout: 12 colors on the site, price group "Pansy") | visible · note: its tier has 3 price groups that price the same (Eris, Pansy, Violet); "Pansy" chosen as the one with most colors in the tier: check the specs shown for it |
| YBU1901 | **Ice White** (from the photo) | Off White | White | smooth | Pansy (price tier 48.82 / 184.72 for Blackout: 12 colors on the site, price group "Pansy") | visible · note: its tier has 3 price groups that price the same (Eris, Pansy, Violet); "Pansy" chosen as the one with most colors in the tier: check the specs shown for it |
| YBU1902 | **Opal White** (from the photo) | White | White | slub | Pansy (price tier 48.82 / 184.72 for Blackout: 12 colors on the site, price group "Pansy") | visible · note: its tier has 3 price groups that price the same (Eris, Pansy, Violet); "Pansy" chosen as the one with most colors in the tier: check the specs shown for it |
| YBU1903 | **Hemp Beige** (from the photo) | Latte | Beige/Tan | slub | Pansy (price tier 48.82 / 184.72 for Blackout: 12 colors on the site, price group "Pansy") | visible · note: its tier has 3 price groups that price the same (Eris, Pansy, Violet); "Pansy" chosen as the one with most colors in the tier: check the specs shown for it; photo reads White, the supplier calls it "Latte" (Beige/Tan): family and name follow the supplier |
| YBU1907 | **Pigeon Gray** (from the photo) | Light Grey | Gray | slub | Pansy (price tier 48.82 / 184.72 for Blackout: 12 colors on the site, price group "Pansy") | visible · note: its tier has 3 price groups that price the same (Eris, Pansy, Violet); "Pansy" chosen as the one with most colors in the tier: check the specs shown for it; photo reads White, the supplier calls it "Light Gray" (Gray): family and name follow the supplier |
| YBU1908 | **Oyster Gray** (from the photo) | Dark Grey | Gray | slub | Pansy (price tier 48.82 / 184.72 for Blackout: 12 colors on the site, price group "Pansy") | visible · note: its tier has 3 price groups that price the same (Eris, Pansy, Violet); "Pansy" chosen as the one with most colors in the tier: check the specs shown for it |
| XSS30105 | **Marble Gray** (from the photo) | Grey | Gray | mesh | Danaus (price tier 51.68 / 203.08 for Screen View: 13 colors on the site, price group "Danaus") | visible · note: its tier has 5 price groups that price the same (Lumina, Danaus, Nestility, Spring, UrbanChic); "Danaus" chosen as the one with most colors in the tier: check the specs shown for it; photo reads White, the supplier calls it "Gray" (Gray): family and name follow the supplier |
| HSS050M01 | **Frost White** (from the photo) | White | White | mesh | Harmony (price tier 45.21 / 161.66 for Screen View: 2 colors on the site, price group "Harmony") | visible |
| HSS050M16 | **Gardenia White** (from the photo) | White Sand | White | mesh | Harmony (price tier 45.21 / 161.66 for Screen View: 2 colors on the site, price group "Harmony") | visible |
| HSS50M03 | **Frosting White** (from the photo) | White Grey | White | slub | Harmony (price tier 45.21 / 161.66 for Screen View: 2 colors on the site, price group "Harmony") | visible |
| HSS50M17 | **Titanium Gray** (from the photo) | Dark Grey | Gray | mesh | Harmony (price tier 45.21 / 161.66 for Screen View: 2 colors on the site, price group "Harmony") | visible |
| WSS23101 | **Shell White** (from the photo) | White | White | mesh | NEW hidden group: Roller screen-view (needs price sheet) | hidden: needs price sheet: no color on the site is in its price tier (48.82 / 184.72 for Screen View) |
| WSS231919 | **Chrome Gray** (from the photo) | Grey | Gray | mesh | NEW hidden group: Roller screen-view (needs price sheet) | hidden: needs price sheet: no color on the site is in its price tier (48.82 / 184.72 for Screen View) |
| HSS00101 | **Seashell White** (from the photo) | White | White | mesh | Breezy (price tier 54.56 / 221.5 for Screen View: 8 colors on the site, price group "Breezy") | visible · note: its tier has 2 price groups that price the same (Serenity, Breezy); "Breezy" chosen as the one with most colors in the tier: check the specs shown for it |
| HSS00105 | **Eggshell White** (from the photo) | White Sand | White | mesh | Breezy (price tier 54.56 / 221.5 for Screen View: 8 colors on the site, price group "Breezy") | visible · note: its tier has 2 price groups that price the same (Serenity, Breezy); "Breezy" chosen as the one with most colors in the tier: check the specs shown for it |
| HSS00107 | **Tulle White** (from the photo) | White Grey | White | mesh | Breezy (price tier 54.56 / 221.5 for Screen View: 8 colors on the site, price group "Breezy") | visible · note: its tier has 2 price groups that price the same (Serenity, Breezy); "Breezy" chosen as the one with most colors in the tier: check the specs shown for it |
| WSS050101 | **Dove White** (from the photo) | White | White | mesh | Ushas (price tier 47.38 / 175.51 for Screen View: 3 colors on the site, price group "Ushas") | visible |
| HSB0001 | **Bone White** (from the photo) | White | White | slub | Gaea (price tier 50.25 / 193.87 for Screen View: 10 colors on the site, price group "Gaea") | visible · note: its tier has 3 price groups that price the same (Gaea, Pixels, Stone); "Gaea" chosen as the one with most colors in the tier: check the specs shown for it |
| HSB0016 | **Moonstone White** (from the photo) | White Sand | White | mesh | Gaea (price tier 50.25 / 193.87 for Screen View: 10 colors on the site, price group "Gaea") | visible · note: its tier has 3 price groups that price the same (Gaea, Pixels, Stone); "Gaea" chosen as the one with most colors in the tier: check the specs shown for it |
| HSB0017 | **Oyster White** (from the photo) | White Grey | White | mesh | Gaea (price tier 50.25 / 193.87 for Screen View: 10 colors on the site, price group "Gaea") | visible · note: its tier has 3 price groups that price the same (Gaea, Pixels, Stone); "Gaea" chosen as the one with most colors in the tier: check the specs shown for it; photo reads Gray, the supplier calls it "White Gray" (White): family and name follow the supplier |
| XSS010101 | **Jasmine White** (from the photo) | White | White | slub | Danaus (price tier 51.68 / 203.08 for Screen View: 13 colors on the site, price group "Danaus") | visible · note: its tier has 5 price groups that price the same (Lumina, Danaus, Nestility, Spring, UrbanChic); "Danaus" chosen as the one with most colors in the tier: check the specs shown for it |
| XSS010105 | **Aluminum Gray** (from the photo) | Grey | Gray | mesh | Danaus (price tier 51.68 / 203.08 for Screen View: 13 colors on the site, price group "Danaus") | visible · note: its tier has 5 price groups that price the same (Lumina, Danaus, Nestility, Spring, UrbanChic); "Danaus" chosen as the one with most colors in the tier: check the specs shown for it |
| WSS010101 | **Coconut White** (from the photo) | White | White | mesh | Sundance (price tier 49.53 / 189.3 for Screen View: 5 colors on the site, price group "Sundance") | visible |
| WSS013132 | **Cashmere White** (from the photo) | White Sand | White | mesh | Sundance (price tier 49.53 / 189.3 for Screen View: 5 colors on the site, price group "Sundance") | visible |
| WSS013119 | **Stardust White** (from the photo) | White Grey | White | mesh | Sundance (price tier 49.53 / 189.3 for Screen View: 5 colors on the site, price group "Sundance") | visible · note: photo reads Gray, the supplier calls it "White Gray" (White): family and name follow the supplier |
| WSS010819 | **Carbon Gray** (from the photo) | Grey Black | Pattern/Multi | mesh | Sundance (price tier 49.53 / 189.3 for Screen View: 5 colors on the site, price group "Sundance") | visible · note: the preview color the site will derive (#646464) is 15 away from the photo average (#414141): check it on the preview |
| WSS010808 | **Ravenwood Black** (from the photo) | Black | Charcoal/Black | mesh | Sundance (price tier 49.53 / 189.3 for Screen View: 5 colors on the site, price group "Sundance") | visible |
| WSS030101 | **Angel White** (from the photo) | White | White | mesh | Solarium (price tier 48.09 / 180.09 for Screen View: 1 color on the site, price group "Solarium") | visible |
| WSS033132 | **Arctic White** (from the photo) | White Sand | White | mesh | Solarium (price tier 48.09 / 180.09 for Screen View: 1 color on the site, price group "Solarium") | visible |
| WSS033119 | **Moonlight White** (from the photo) | White Grey | White | mesh | Solarium (price tier 48.09 / 180.09 for Screen View: 1 color on the site, price group "Solarium") | visible · note: photo reads Gray, the supplier calls it "White Gray" (White): family and name follow the supplier |
| WSS030819 | **Onyx Gray** (from the photo) | Grey Black | Pattern/Multi | mesh | Solarium (price tier 48.09 / 180.09 for Screen View: 1 color on the site, price group "Solarium") | visible · note: the preview color the site will derive (#646464) is 15 away from the photo average (#414141): check it on the preview |
| WSS030808 | **Anthracite Black** (from the photo) | Black | Charcoal/Black | mesh | Solarium (price tier 48.09 / 180.09 for Screen View: 1 color on the site, price group "Solarium") | visible |

### c) New colors WITHOUT a photo (14), added hidden until a photo exists

| Code | Proposed name (provisional) | Portal name | Price group | Reason |
|---|---|---|---|---|
| XS160001 | Cappuccino Beige (from the portal name, no photo (provisional)) | Beige | Capricorn | no catalog photo yet |
| XS160002 | Buttercup Cream (from the portal name, no photo (provisional)) | Cream | Capricorn | no catalog photo yet |
| YB120017 | Ghost Gray (from the portal name, no photo (provisional)) | Grey | Serenity | no catalog photo yet |
| YB205908 | Pebble Beige (from the portal name, no photo (provisional)) | Beige | UrbanChic | no catalog photo yet |
| YB010006 | Glacier Gray (from the portal name, no photo (provisional)) | Dark Gray | Breezy | no catalog photo yet |
| XSS50M17 | Moonstone Gray (from the portal name, no photo (provisional)) | Grey | Harmony | no catalog photo yet |
| XSS050M03 | Licorice Black (from the portal name, no photo (provisional)) | Black | Harmony | no catalog photo yet |
| WSS6608640885 | Black Gray (portal name) | Black Grey | Nestility | no catalog photo yet |
| WSS66101 | Bridal White (from the portal name, no photo (provisional)) | White | Nestility | no catalog photo yet |
| WSS36152 | Crisp White (from the portal name, no photo (provisional)) | White Sand | Solarium | no catalog photo yet |
| WSS053132 | Whisper White (from the portal name, no photo (provisional)) | White Sand | Ushas | no catalog photo yet |
| WSS053119 | Silk White (from the portal name, no photo (provisional)) | White Grey | Ushas | no catalog photo yet |
| WSS050819 | Gray Black (portal name) | Grey Black | Ushas | no catalog photo yet |
| WSS050808 | Crow Black (from the portal name, no photo (provisional)) | Black | Ushas | no catalog photo yet |

### d) Catalog photo differs clearly from the site photo

8: XS170001 "Breeze White" (score 12.8, lightness +25.3); YB1901 "Feather White" (score 10.7, lightness +21.3); XB2300-4 "Toast Beige" (score 10.1, lightness +20); XS230001 "Camel Beige" (score 10.1, lightness +19.7); DBL2802 "Champagne Beige" (score 9.9, lightness +8.5); YS180002 "Clean White" (score 9.8, lightness +19.6); XS160003 "Latte" (score 9.8, lightness +19.6); YB050011 "Camel Khaki" (score 9.3, lightness +16.3). Images in `side-by-side.html`.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Zebra

### a) Already on the site (0)

None.

### b) New colors with a catalog photo (17)

| Code | Proposed name | Portal name | Color family | Texture | Price group | Status |
|---|---|---|---|---|---|---|
| TZB211 | **Linen** (portal name) | Linen | White | smooth | Neptune (price tier 56.66 / 207.08 for Zebra: 8 colors on the site, price group "Neptune") | visible · note: its tier has 2 price groups that price the same (Neptune, Nebula); "Neptune" chosen as the one with most colors in the tier: check the specs shown for it |
| DZB201 | **Flax Beige** (from the photo) | Beige | Beige/Tan | slub | Mercury (price tier 56.66 / 202.77 for Zebra: 2 colors on the site, price group "Mercury") | visible · note: photo reads White, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| YZBK101 | **Ice White** (from the photo) | White | White | slub | Earth Eclipse (price tier 61.69 / 239.29 for Zebra: 12 colors on the site, price group "Earth Eclipse") | visible · note: its tier has 3 price groups that price the same (Sun, Earth Eclipse, Pluto); "Earth Eclipse" chosen as the one with most colors in the tier: check the specs shown for it |
| YZBK103 | **Taupe Beige** (from the photo) | Beige | Beige/Tan | slub | Earth Eclipse (price tier 61.69 / 239.29 for Zebra: 12 colors on the site, price group "Earth Eclipse") | visible · note: its tier has 3 price groups that price the same (Sun, Earth Eclipse, Pluto); "Earth Eclipse" chosen as the one with most colors in the tier: check the specs shown for it; photo reads White, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier; the preview color the site will derive (#edece8) is 18 away from the photo average (#bdbbaf): check it on the preview |
| YZBK105 | **Seal Gray** (from the photo) | Grey | Gray | slub | Earth Eclipse (price tier 61.69 / 239.29 for Zebra: 12 colors on the site, price group "Earth Eclipse") | visible · note: its tier has 3 price groups that price the same (Sun, Earth Eclipse, Pluto); "Earth Eclipse" chosen as the one with most colors in the tier: check the specs shown for it |
| YZBK106 | **Dark Gray** (portal name) | Dark Grey | Gray | mesh | Earth Eclipse (price tier 61.69 / 239.29 for Zebra: 12 colors on the site, price group "Earth Eclipse") | visible · note: its tier has 3 price groups that price the same (Sun, Earth Eclipse, Pluto); "Earth Eclipse" chosen as the one with most colors in the tier: check the specs shown for it |
| DZBLW02 | **Seashell White** (from the photo) | White | White | smooth | Neptune (price tier 56.66 / 207.08 for Zebra: 8 colors on the site, price group "Neptune") | visible · note: its tier has 2 price groups that price the same (Neptune, Nebula); "Neptune" chosen as the one with most colors in the tier: check the specs shown for it |
| DZBLW03 | **Savanna Khaki** (from the photo) | Kaki | Beige/Tan | linen | Neptune (price tier 56.66 / 207.08 for Zebra: 8 colors on the site, price group "Neptune") | visible · note: its tier has 2 price groups that price the same (Neptune, Nebula); "Neptune" chosen as the one with most colors in the tier: check the specs shown for it |
| DZBLW04 | **Lead Gray** (from the photo) | Grey | Gray | linen | Neptune (price tier 56.66 / 207.08 for Zebra: 8 colors on the site, price group "Neptune") | visible · note: its tier has 2 price groups that price the same (Neptune, Nebula); "Neptune" chosen as the one with most colors in the tier: check the specs shown for it |
| DZBLW05 | **Golden Brown** (portal name) | Golden Brown | Brown | linen | Neptune (price tier 56.66 / 207.08 for Zebra: 8 colors on the site, price group "Neptune") | hidden: photo and portal name disagree (portal says "Golden Brown" (Brown), the photo reads Gray): check the code against a physical swatch · note: its tier has 2 price groups that price the same (Neptune, Nebula); "Neptune" chosen as the one with most colors in the tier: check the specs shown for it |
| DZBJB01 | **Java Brown** (from the portal name; the photo disagrees (provisional)) | Coffee | Brown | slub | Ceres (price tier 58.82 / 220.93 for Zebra: 9 colors on the site, price group "Ceres") | hidden: photo and portal name disagree (portal says "Coffee" (Brown), the photo reads Gray): check the code against a physical swatch · note: its tier has 2 price groups that price the same (Jupiter, Ceres); "Ceres" chosen as the one with most colors in the tier: check the specs shown for it |
| DZBJB02 | **Ghost Gray** (from the photo) | Grey | Gray | slub | Ceres (price tier 58.82 / 220.93 for Zebra: 9 colors on the site, price group "Ceres") | visible · note: its tier has 2 price groups that price the same (Jupiter, Ceres); "Ceres" chosen as the one with most colors in the tier: check the specs shown for it |
| DZBJB03 | **Mahogany Brown** (from the portal name; the photo disagrees (provisional)) | Brown | Brown | slub | Ceres (price tier 58.82 / 220.93 for Zebra: 9 colors on the site, price group "Ceres") | hidden: photo and portal name disagree (portal says "Brown" (Brown), the photo reads Gray): check the code against a physical swatch · note: its tier has 2 price groups that price the same (Jupiter, Ceres); "Ceres" chosen as the one with most colors in the tier: check the specs shown for it |
| DZBZW02 | **Limewash White** (from the photo) | White | White | slub | Neptune (price tier 56.66 / 207.08 for Zebra: 8 colors on the site, price group "Neptune") | visible · note: its tier has 2 price groups that price the same (Neptune, Nebula); "Neptune" chosen as the one with most colors in the tier: check the specs shown for it |
| DZBZW03 | **Wheat Beige** (from the photo) | Beige | Beige/Tan | mesh | Neptune (price tier 56.66 / 207.08 for Zebra: 8 colors on the site, price group "Neptune") | visible · note: its tier has 2 price groups that price the same (Neptune, Nebula); "Neptune" chosen as the one with most colors in the tier: check the specs shown for it; photo reads White, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| DZBZW06 | **Pumice Gray** (from the photo) | Kaki | Gray | mesh | Neptune (price tier 56.66 / 207.08 for Zebra: 8 colors on the site, price group "Neptune") | visible · note: its tier has 2 price groups that price the same (Neptune, Nebula); "Neptune" chosen as the one with most colors in the tier: check the specs shown for it |
| DZBZW07 | **Licorice Black** (from the portal name; the photo disagrees (provisional)) | Black | Charcoal/Black | mesh | Neptune (price tier 56.66 / 207.08 for Zebra: 8 colors on the site, price group "Neptune") | hidden: photo and portal name disagree (portal says "Black" (Charcoal/Black), the photo reads Blue): check the code against a physical swatch · note: its tier has 2 price groups that price the same (Neptune, Nebula); "Neptune" chosen as the one with most colors in the tier: check the specs shown for it; the preview color the site will derive (#424555) is 17 away from the photo average (#1c202e): check it on the preview |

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

### a) Already on the site (0)

None.

### b) New colors with a catalog photo (9)

| Code | Proposed name | Portal name | Color family | Texture | Price group | Status |
|---|---|---|---|---|---|---|
| BF25051 (also hidden in Zebra, Butterfly (inactive line)) | **Milk** (portal name) | Milk | White | slub | Cronus (price tier 72.76 / 228.55 for Shangri-La: 6 colors on the site, price group "Cronus") | visible: also placed hidden in Zebra (needs price sheet) and in the Butterfly line (not active) · note: its tier has 2 price groups that price the same (Hermes, Cronus); "Cronus" chosen as the one with most colors in the tier: check the specs shown for it |
| BF25052 (also hidden in Zebra, Butterfly (inactive line)) | **Pigeon Gray** (from the photo) | Silver | Gray | slub | Cronus (price tier 72.76 / 228.55 for Shangri-La: 6 colors on the site, price group "Cronus") | visible: also placed hidden in Zebra (needs price sheet) and in the Butterfly line (not active) · note: its tier has 2 price groups that price the same (Hermes, Cronus); "Cronus" chosen as the one with most colors in the tier: check the specs shown for it |
| BF25053 (also hidden in Zebra, Butterfly (inactive line)) | **Biscuit Beige** (from the photo) | Beige | Beige/Tan | slub | Cronus (price tier 72.76 / 228.55 for Shangri-La: 6 colors on the site, price group "Cronus") | visible: also placed hidden in Zebra (needs price sheet) and in the Butterfly line (not active) · note: its tier has 2 price groups that price the same (Hermes, Cronus); "Cronus" chosen as the one with most colors in the tier: check the specs shown for it; photo reads White, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| BF25054 (also hidden in Zebra, Butterfly (inactive line)) | **Savanna Beige** (from the photo) | Kaki | Beige/Tan | slub | Cronus (price tier 72.76 / 228.55 for Shangri-La: 6 colors on the site, price group "Cronus") | visible: also placed hidden in Zebra (needs price sheet) and in the Butterfly line (not active) · note: its tier has 2 price groups that price the same (Hermes, Cronus); "Cronus" chosen as the one with most colors in the tier: check the specs shown for it |
| BF25031 (also hidden in Zebra, Butterfly (inactive line)) | **Eggshell White** (from the photo) | White | White | smooth | Cronus (price tier 72.76 / 228.55 for Shangri-La: 6 colors on the site, price group "Cronus") | visible: also placed hidden in Zebra (needs price sheet) and in the Butterfly line (not active) · note: its tier has 2 price groups that price the same (Hermes, Cronus); "Cronus" chosen as the one with most colors in the tier: check the specs shown for it |
| BF25032 (also hidden in Zebra, Butterfly (inactive line)) | **Light Latte** (portal name) | Light Latte | Beige/Tan | smooth | Cronus (price tier 72.76 / 228.55 for Shangri-La: 6 colors on the site, price group "Cronus") | visible: also placed hidden in Zebra (needs price sheet) and in the Butterfly line (not active) · note: its tier has 2 price groups that price the same (Hermes, Cronus); "Cronus" chosen as the one with most colors in the tier: check the specs shown for it; photo reads White, the supplier calls it "Light Latte" (Beige/Tan): family and name follow the supplier; the preview color the site will derive (#f1ebea) is 14 away from the photo average (#ccc5c2): check it on the preview |
| BF25033 (also hidden in Zebra, Butterfly (inactive line)) | **Light Gray** (portal name) | Light Grey | Gray | linen | Cronus (price tier 72.76 / 228.55 for Shangri-La: 6 colors on the site, price group "Cronus") | visible: also placed hidden in Zebra (needs price sheet) and in the Butterfly line (not active) · note: its tier has 2 price groups that price the same (Hermes, Cronus); "Cronus" chosen as the one with most colors in the tier: check the specs shown for it |
| BF25035 (also hidden in Zebra, Butterfly (inactive line)) | **Chrome Gray** (from the photo) | Dark Grey | Gray | linen | Cronus (price tier 72.76 / 228.55 for Shangri-La: 6 colors on the site, price group "Cronus") | visible: also placed hidden in Zebra (needs price sheet) and in the Butterfly line (not active) · note: its tier has 2 price groups that price the same (Hermes, Cronus); "Cronus" chosen as the one with most colors in the tier: check the specs shown for it; the preview color the site will derive (#8b8994) is 18 away from the photo average (#5e5c67): check it on the preview |
| YSLK901 | **Heather Gray** (from the photo) | Light Grey | Gray | slub | Alastor (price tier 79.76 / 0 for Shangri-La: 1 color on the site, price group "Alastor") | visible |

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Cellular

### a) Already on the site (1)

1 visible, 0 hidden.

Visible: YHC38SL11 (was YHC38L11)

### b) New colors with a catalog photo (68)

| Code | Proposed name | Portal name | Color family | Texture | Price group | Status |
|---|---|---|---|---|---|---|
| YHC38LB008 | **Ink Blue** (from the photo) | Tile Clan | Blue | smooth | Cellular Shades (price tiers 66.91 / 251.88 | 83.03 / 328.94 | 89.4 / 362.94 (standard | top-down-bottom-up | day & night) each hold colors on the site in this collection's lining) | visible |
| YHC38LB01 | **Bridal White** (from the portal name; the photo disagrees (provisional)) | Snow White | White | smooth | Cellular Shades (its price tier matches colors on the site) | hidden: not offered as Cellular top-down/bottom-up / Cellular day & night on the portal, but our Cellular line sells that system: hidden until you decide; photo and portal name disagree (portal says "Snow White" (White), the photo reads Blue): check the code against a physical swatch |
| YHC38L008 | **Cadet Blue** (from the photo) | Tile Clan | Blue | smooth | Cellular Shades (price tiers 62.54 / 228.57 | 70.01 / 268.4 | 86.22 / 345.94 (standard | top-down-bottom-up | day & night) each hold colors on the site in this collection's lining) | visible |
| YRC45L001 | **Moonstone White** (from the photo) | White | White | smooth | NEW hidden group: Cellular 45 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 56.92 / 198.57 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 65.04 / 233 has no color on the site; needs price sheet: Cellular day & night price tier 74.26 / 282.18 has no color on the site |
| YRC45LB001 | **Feather White** (from the portal name; the photo disagrees (provisional)) | White | White | smooth | NEW hidden group: Cellular 45 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 57.94 / 204.04 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 66.07 / 238.46 has no color on the site; needs price sheet: Cellular day & night price tier 75.29 / 287.65 has no color on the site; photo and portal name disagree (portal says "White" (White), the photo reads Blue): check the code against a physical swatch |
| YHC25LB20 | **Coal Black** (from the photo) | Night Black | Charcoal/Black | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 56.55 / 196.6 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier - / - has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site |
| YHC25LB002 | **Tumbleweed Khaki** (from the photo) | Light Khaki | Beige/Tan | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 56.55 / 196.6 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier - / - has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site · note: photo reads Brown, the supplier calls it "Light Khaki" (Beige/Tan): family and name follow the supplier |
| YHC25LB11 | **Toast Beige** (from the photo) | Goose Yellow | Beige/Tan | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 56.55 / 196.6 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier - / - has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site |
| YHC25LB630 | **Haze Gray** (from the photo) | Silver Mist | Gray | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 56.55 / 196.6 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier - / - has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site · note: photo reads Charcoal/Black, the supplier calls it "Silver Mist" (Gray): family and name follow the supplier; the preview color the site will derive (#343939) is 22 away from the photo average (#666c6c): check it on the preview |
| YHC25LB003 | **Basil Green** (from the portal name; the photo disagrees (provisional)) | Avocado Green | Green | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 56.55 / 196.6 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier - / - has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site; photo and portal name disagree (portal says "Avocado Green" (Green), the photo reads Brown): check the code against a physical swatch |
| YHC25LB005 | **Harbor Blue** (from the portal name; the photo disagrees (provisional)) | Blue | Blue | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 56.55 / 196.6 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier - / - has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site; photo and portal name disagree (portal says "Blue" (Blue), the photo reads Gray): check the code against a physical swatch |
| YHC25LB007 | **Light Gray** (portal name) | Light Grey | Gray | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 56.55 / 196.6 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier - / - has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site; photo and portal name disagree (portal says "Light Gray" (Gray), the photo reads Purple): check the code against a physical swatch |
| YHC25LB008 | **Mulberry Purple** (from the photo) | Tile Clan | Purple | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 56.55 / 196.6 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier - / - has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site |
| YHC25LB009 | **Rust Pink** (from the photo) | Pink | Pink/Red | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 56.55 / 196.6 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier - / - has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site |
| YHC25SL20 | **Pepper Black** (from the photo) | Night Black | Charcoal/Black | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 54.91 / 187.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 62.83 / 221.19 has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site |
| YHC25SL11 | **Dune Beige** (from the photo) | Goose Yellow | Beige/Tan | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 54.91 / 187.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 62.83 / 221.19 has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site |
| YHC25SL630 | **Elephant Gray** (from the photo) | Silver Mist | Gray | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 54.91 / 187.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 62.83 / 221.19 has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site |
| YHC25SL01 | **Silk White** (from the photo) | Snow White | White | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 54.91 / 187.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 62.83 / 221.19 has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site |
| YRC25L002 | **Seashell Khaki** (from the photo) | Light Khaki | Beige/Tan | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 54.91 / 187.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 62.83 / 221.19 has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site |
| YRC25L003 | **Moss Green** (from the photo) | Avocado Green | Green | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 54.91 / 187.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 62.83 / 221.19 has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site |
| YRC25L005 | **Glacier Blue** (from the photo) | Blue | Blue | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 54.91 / 187.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 62.83 / 221.19 has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site |
| YRC25L007 | **Flannel Gray** (from the portal name; the photo disagrees (provisional)) | Light Grey | Gray | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 54.91 / 187.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 62.83 / 221.19 has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site; photo and portal name disagree (portal says "Light Gray" (Gray), the photo reads Blue): check the code against a physical swatch |
| YRC25L008 | **Amethyst Purple** (from the photo) | Tile Clan | Purple | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 54.91 / 187.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 62.83 / 221.19 has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site |
| YRC25L009 | **Poppy Pink** (from the photo) | Pink | Pink/Red | smooth | NEW hidden group: Cellular 25 mm cells (needs price sheet) | hidden: needs price sheet: Cellular price tier 54.91 / 187.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 62.83 / 221.19 has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site |
| ZH38FSB1101 | **Crisp White** (from the portal name; the photo disagrees (provisional)) | Snow White | White | smooth | NEW hidden group: Cellular ZH38 FS (needs price sheet) | hidden: needs price sheet: Cellular price tier 64.36 / 238.28 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 72.83 / 274.53 has no color on the site; needs price sheet: Cellular day & night price tier 83.76 / 332.82 has no color on the site; photo and portal name disagree (portal says "Snow White" (White), the photo reads Purple): check the code against a physical swatch |
| ZH38FSB1102 | **Barley Beige** (from the photo) | Beige | Beige/Tan | smooth | NEW hidden group: Cellular ZH38 FS (needs price sheet) | hidden: needs price sheet: Cellular price tier 64.36 / 238.28 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 72.83 / 274.53 has no color on the site; needs price sheet: Cellular day & night price tier 83.76 / 332.82 has no color on the site |
| ZH38FSB1104 | **Khaki Beige** (from the photo) | Light Khaki | Beige/Tan | smooth | NEW hidden group: Cellular ZH38 FS (needs price sheet) | hidden: needs price sheet: Cellular price tier 64.36 / 238.28 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 72.83 / 274.53 has no color on the site; needs price sheet: Cellular day & night price tier 83.76 / 332.82 has no color on the site · note: photo reads Gray, the supplier calls it "Light Khaki" (Beige/Tan): family and name follow the supplier |
| ZH38FSB1107 | **Seal Gray** (from the photo) | Light Grey | Gray | smooth | NEW hidden group: Cellular ZH38 FS (needs price sheet) | hidden: needs price sheet: Cellular price tier 64.36 / 238.28 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 72.83 / 274.53 has no color on the site; needs price sheet: Cellular day & night price tier 83.76 / 332.82 has no color on the site |
| ZH38FSB1119 | **Tuxedo Black** (from the photo) | Night Black | Charcoal/Black | smooth | NEW hidden group: Cellular ZH38 FS (needs price sheet) | hidden: needs price sheet: Cellular price tier 64.36 / 238.28 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 72.83 / 274.53 has no color on the site; needs price sheet: Cellular day & night price tier 83.76 / 332.82 has no color on the site |
| ZH38FS1101 | **Whitewash White** (from the photo) | Snow White | White | smooth | NEW hidden group: Cellular ZH38 FS (needs price sheet) | hidden: needs price sheet: Cellular top-down/bottom-up price tier 71.01 / 264.82 has no color on the site; needs price sheet: Cellular day & night price tier 83.76 / 332.82 has no color on the site |
| ZH38FS1102 | **Camel Beige** (from the photo) | Beige | Beige/Tan | smooth | NEW hidden group: Cellular ZH38 FS (needs price sheet) | hidden: needs price sheet: Cellular top-down/bottom-up price tier 71.01 / 264.82 has no color on the site; needs price sheet: Cellular day & night price tier 83.76 / 332.82 has no color on the site |
| ZH38FS1104 | **Praline Beige** (from the photo) | Light Khaki | Beige/Tan | smooth | NEW hidden group: Cellular ZH38 FS (needs price sheet) | hidden: needs price sheet: Cellular top-down/bottom-up price tier 71.01 / 264.82 has no color on the site; needs price sheet: Cellular day & night price tier 83.76 / 332.82 has no color on the site |
| ZH38FS1107 | **Zinc Gray** (from the photo) | Light Grey | Gray | smooth | NEW hidden group: Cellular ZH38 FS (needs price sheet) | hidden: needs price sheet: Cellular top-down/bottom-up price tier 71.01 / 264.82 has no color on the site; needs price sheet: Cellular day & night price tier 83.76 / 332.82 has no color on the site |
| ZH38FS1119 | **Jet Black** (from the photo) | Night Black | Charcoal/Black | smooth | NEW hidden group: Cellular ZH38 FS (needs price sheet) | hidden: needs price sheet: Cellular top-down/bottom-up price tier 71.01 / 264.82 has no color on the site; needs price sheet: Cellular day & night price tier 83.76 / 332.82 has no color on the site |
| ZH38HKB101 | **Whisper White** (from the portal name; the photo disagrees (provisional)) | Snow White | White | smooth | NEW hidden group: Cellular ZH38 HK (needs price sheet) | hidden: needs price sheet: Cellular price tier 73.47 / 286.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 81.94 / 323.11 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site; photo and portal name disagree (portal says "Snow White" (White), the photo reads Purple): check the code against a physical swatch |
| ZH38HKB102 | **Cashew Beige** (from the photo) | Light Beige | Beige/Tan | smooth | NEW hidden group: Cellular ZH38 HK (needs price sheet) | hidden: needs price sheet: Cellular price tier 73.47 / 286.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 81.94 / 323.11 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site · note: photo reads Gray, the supplier calls it "Light Beige" (Beige/Tan): family and name follow the supplier |
| ZH38HKB103 | **Oat Beige** (from the photo) | Beige | Beige/Tan | smooth | NEW hidden group: Cellular ZH38 HK (needs price sheet) | hidden: needs price sheet: Cellular price tier 73.47 / 286.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 81.94 / 323.11 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site · note: photo reads Gray, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| ZH38HKB104 | **Cedar Beige** (from the photo) | Khaki Grey | Beige/Tan | smooth | NEW hidden group: Cellular ZH38 HK (needs price sheet) | hidden: needs price sheet: Cellular price tier 73.47 / 286.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 81.94 / 323.11 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site · note: photo reads Gray, the supplier calls it "Khaki Gray" (Beige/Tan): family and name follow the supplier |
| ZH38HKB106 | **Dust Gray** (portal name) | Dust Grey | Gray | smooth | NEW hidden group: Cellular ZH38 HK (needs price sheet) | hidden: needs price sheet: Cellular price tier 73.47 / 286.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 81.94 / 323.11 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site |
| ZH38HKB107 | **Sterling Gray** (from the photo) | Light Grey | Gray | smooth | NEW hidden group: Cellular ZH38 HK (needs price sheet) | hidden: needs price sheet: Cellular price tier 73.47 / 286.86 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 81.94 / 323.11 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site |
| ZH38HK101 | **Fresh White** (from the portal name; the photo disagrees (provisional)) | Snow White | White | smooth | NEW hidden group: Cellular ZH38 HK (needs price sheet) | hidden: needs price sheet: Cellular price tier 69.83 / 267.43 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 78.29 / 303.68 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site; photo and portal name disagree (portal says "Snow White" (White), the photo reads Purple): check the code against a physical swatch |
| ZH38HK102 | **Hemp Beige** (from the photo) | Light Beige | Beige/Tan | smooth | NEW hidden group: Cellular ZH38 HK (needs price sheet) | hidden: needs price sheet: Cellular price tier 69.83 / 267.43 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 78.29 / 303.68 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site · note: photo reads Gray, the supplier calls it "Light Beige" (Beige/Tan): family and name follow the supplier |
| ZH38HK103 | **Pearl Beige** (from the photo) | Beige | Beige/Tan | smooth | NEW hidden group: Cellular ZH38 HK (needs price sheet) | hidden: needs price sheet: Cellular price tier 69.83 / 267.43 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 78.29 / 303.68 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site · note: photo reads Gray, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| ZH38HK104 | **Sesame Beige** (from the photo) | Khaki Grey | Beige/Tan | smooth | NEW hidden group: Cellular ZH38 HK (needs price sheet) | hidden: needs price sheet: Cellular price tier 69.83 / 267.43 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 78.29 / 303.68 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site · note: photo reads Gray, the supplier calls it "Khaki Gray" (Beige/Tan): family and name follow the supplier |
| ZH38HK106 | **Heather Gray** (from the photo) | Dust Grey | Gray | smooth | NEW hidden group: Cellular ZH38 HK (needs price sheet) | hidden: needs price sheet: Cellular price tier 69.83 / 267.43 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 78.29 / 303.68 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site |
| ZH38HK107 | **Iron Gray** (from the photo) | Light Grey | Gray | smooth | NEW hidden group: Cellular ZH38 HK (needs price sheet) | hidden: needs price sheet: Cellular price tier 69.83 / 267.43 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 78.29 / 303.68 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site |
| ZH45HKDB0310 | **Bone White** (from the portal name; the photo disagrees (provisional)) | Snow White | White | smooth | NEW hidden group: Cellular ZH45 HKD (needs price sheet) | hidden: needs price sheet: Cellular price tier 80.76 / 325.72 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 89.4 / 362.94 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site; photo and portal name disagree (portal says "Snow White" (White), the photo reads Purple): check the code against a physical swatch |
| ZH45HKDB0311 | **Twine Beige** (from the photo) | Beige | Beige/Tan | smooth | NEW hidden group: Cellular ZH45 HKD (needs price sheet) | hidden: needs price sheet: Cellular price tier 80.76 / 325.72 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 89.4 / 362.94 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site · note: photo reads Gray, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| ZH45HKDB0312 | **Ginger Beige** (from the photo) | Light Khaki | Beige/Tan | smooth | NEW hidden group: Cellular ZH45 HKD (needs price sheet) | hidden: needs price sheet: Cellular price tier 80.76 / 325.72 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 89.4 / 362.94 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site · note: photo reads Gray, the supplier calls it "Light Khaki" (Beige/Tan): family and name follow the supplier |
| ZH45HKDB0313 | **Quartz Gray** (from the photo) | Light Grey | Gray | smooth | NEW hidden group: Cellular ZH45 HKD (needs price sheet) | hidden: needs price sheet: Cellular price tier 80.76 / 325.72 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 89.4 / 362.94 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site · note: photo reads Charcoal/Black, the supplier calls it "Light Gray" (Gray): family and name follow the supplier; the preview color the site will derive (#39373b) is 20 away from the photo average (#68666a): check it on the preview |
| ZH45HKD0310 | **Dove White** (from the portal name; the photo disagrees (provisional)) | Snow White | White | smooth | NEW hidden group: Cellular ZH45 HKD (needs price sheet) | hidden: needs price sheet: Cellular price tier 77.48 / 308.23 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 86.31 / 346.43 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site; photo and portal name disagree (portal says "Snow White" (White), the photo reads Purple): check the code against a physical swatch |
| ZH45HKD0311 | **Flax Beige** (from the photo) | Beige | Beige/Tan | smooth | NEW hidden group: Cellular ZH45 HKD (needs price sheet) | hidden: needs price sheet: Cellular price tier 77.48 / 308.23 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 86.31 / 346.43 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site · note: photo reads White, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| ZH45HKD0312 | **Shortbread Beige** (from the photo) | Light Khaki | Beige/Tan | smooth | NEW hidden group: Cellular ZH45 HKD (needs price sheet) | hidden: needs price sheet: Cellular price tier 77.48 / 308.23 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 86.31 / 346.43 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site · note: photo reads Gray, the supplier calls it "Light Khaki" (Beige/Tan): family and name follow the supplier |
| ZH45HKD0313 | **Glacier Gray** (from the photo) | Light Grey | Gray | smooth | NEW hidden group: Cellular ZH45 HKD (needs price sheet) | hidden: needs price sheet: Cellular price tier 77.48 / 308.23 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 86.31 / 346.43 has no color on the site; needs price sheet: Cellular day & night price tier - / - has no color on the site · note: photo reads Charcoal/Black, the supplier calls it "Light Gray" (Gray): family and name follow the supplier; the preview color the site will derive (#39373b) is 20 away from the photo average (#68666a): check it on the preview |
| YWC38ZXB01 | **Wisp White** (from the photo) | Snow White | White | smooth | NEW hidden group: Cellular YWC38 ZX (needs price sheet) | hidden: needs price sheet: Cellular day & night price tier 90.32 / 367.8 has no color on the site · note: photo reads Gray, the supplier calls it "Snow White" (White): family and name follow the supplier |
| YWC38ZXB02 | **Mouse Gray** (from the photo) | Light Grey | Gray | smooth | NEW hidden group: Cellular YWC38 ZX (needs price sheet) | hidden: needs price sheet: Cellular day & night price tier 90.32 / 367.8 has no color on the site |
| YWC38ZXB03 | **Titanium Gray** (from the photo) | Dark Grey | Gray | smooth | NEW hidden group: Cellular YWC38 ZX (needs price sheet) | hidden: needs price sheet: Cellular day & night price tier 90.32 / 367.8 has no color on the site · note: photo reads Charcoal/Black, the supplier calls it "Dark Gray" (Gray): family and name follow the supplier; the preview color the site will derive (#343938) is 18 away from the photo average (#5c6261): check it on the preview |
| YWC38ZXB05 | **Onyx Black** (from the photo) | Night Black | Charcoal/Black | smooth | NEW hidden group: Cellular YWC38 ZX (needs price sheet) | hidden: needs price sheet: Cellular day & night price tier 90.32 / 367.8 has no color on the site |
| YWC38ZXB06 | **Antique Khaki** (from the photo) | Khaki | Beige/Tan | smooth | NEW hidden group: Cellular YWC38 ZX (needs price sheet) | hidden: needs price sheet: Cellular day & night price tier 90.32 / 367.8 has no color on the site · note: photo reads Brown, the supplier calls it "Khaki" (Beige/Tan): family and name follow the supplier |
| YWC38ZXB07 | **Wicker Khaki** (from the photo) | Beige | Beige/Tan | smooth | NEW hidden group: Cellular YWC38 ZX (needs price sheet) | hidden: needs price sheet: Cellular day & night price tier 90.32 / 367.8 has no color on the site · note: photo reads Brown, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| YWC38ZXB08 | **Light Beige** (portal name) | Light Beige | Beige/Tan | smooth | NEW hidden group: Cellular YWC38 ZX (needs price sheet) | hidden: needs price sheet: Cellular day & night price tier 90.32 / 367.8 has no color on the site |
| YWC38ZX01 | **Tulle White** (from the photo) | Snow White | White | smooth | NEW hidden group: Cellular YWC38 ZX (needs price sheet) | hidden: needs price sheet: Cellular price tier 66 / 247.03 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 82.12 / 324.08 has no color on the site; needs price sheet: Cellular day & night price tier 89.4 / 362.94 has no color on the site (the colors on the site in this tier are blackout, this color is light-filtering) |
| YWC38ZX02 | **Wolf Gray** (from the photo) | Light Grey | Gray | smooth | NEW hidden group: Cellular YWC38 ZX (needs price sheet) | hidden: needs price sheet: Cellular price tier 66 / 247.03 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 82.12 / 324.08 has no color on the site; needs price sheet: Cellular day & night price tier 89.4 / 362.94 has no color on the site (the colors on the site in this tier are blackout, this color is light-filtering) |
| YWC38ZX03 | **Dark Gray** (portal name) | Dark Grey | Gray | smooth | NEW hidden group: Cellular YWC38 ZX (needs price sheet) | hidden: needs price sheet: Cellular price tier 66 / 247.03 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 82.12 / 324.08 has no color on the site; needs price sheet: Cellular day & night price tier 89.4 / 362.94 has no color on the site (the colors on the site in this tier are blackout, this color is light-filtering) |
| YWC38ZX05 | **Carbon Black** (from the photo) | Night Black | Charcoal/Black | linen | NEW hidden group: Cellular YWC38 ZX (needs price sheet) | hidden: needs price sheet: Cellular price tier 66 / 247.03 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 82.12 / 324.08 has no color on the site; needs price sheet: Cellular day & night price tier 89.4 / 362.94 has no color on the site (the colors on the site in this tier are blackout, this color is light-filtering) |
| YWC38ZX06 | **Desert Beige** (from the photo) | Khaki | Beige/Tan | smooth | NEW hidden group: Cellular YWC38 ZX (needs price sheet) | hidden: needs price sheet: Cellular price tier 66 / 247.03 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 82.12 / 324.08 has no color on the site; needs price sheet: Cellular day & night price tier 89.4 / 362.94 has no color on the site (the colors on the site in this tier are blackout, this color is light-filtering) · note: photo reads Brown, the supplier calls it "Khaki" (Beige/Tan): family and name follow the supplier |
| YWC38ZX07 | **Mushroom Khaki** (from the photo) | Beige | Beige/Tan | smooth | NEW hidden group: Cellular YWC38 ZX (needs price sheet) | hidden: needs price sheet: Cellular price tier 66 / 247.03 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 82.12 / 324.08 has no color on the site; needs price sheet: Cellular day & night price tier 89.4 / 362.94 has no color on the site (the colors on the site in this tier are blackout, this color is light-filtering) |
| YWC38ZX08 | **Oatmeal Beige** (from the photo) | Light Beige | Beige/Tan | smooth | NEW hidden group: Cellular YWC38 ZX (needs price sheet) | hidden: needs price sheet: Cellular price tier 66 / 247.03 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 82.12 / 324.08 has no color on the site; needs price sheet: Cellular day & night price tier 89.4 / 362.94 has no color on the site (the colors on the site in this tier are blackout, this color is light-filtering) · note: photo reads White, the supplier calls it "Light Beige" (Beige/Tan): family and name follow the supplier |

### c) New colors WITHOUT a photo (34), added hidden until a photo exists

| Code | Proposed name (provisional) | Portal name | Price group | Reason |
|---|---|---|---|---|
| YHC38LB028 | Sky Blue (portal name) | Sky Blue | Cellular Shades | not offered as Cellular top-down/bottom-up on the portal, but our Cellular line sells that system: hidden until you decide; no catalog photo yet |
| 38HSLB0617 | Java Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | no catalog photo yet |
| 38HSLB005 | Mahogany Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | no catalog photo yet |
| 38HSLB008 | Sable Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | no catalog photo yet |
| 38HSLB0315 | Clove Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | no catalog photo yet |
| 38HSLB14-4500 | Espresso Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | no catalog photo yet |
| 38HSLB021 | Sepia Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | no catalog photo yet |
| 38HSLB5180 | Ghost Gray (from the portal name, no photo (provisional)) | Grey | Cellular Shades | no catalog photo yet |
| 38HSLB16-3915 | Whale Gray (from the portal name, no photo (provisional)) | Grey | Cellular Shades | no catalog photo yet |
| 38HSLB025 | Licorice Black (from the portal name, no photo (provisional)) | Black | Cellular Shades | no catalog photo yet |
| 38HSL0617 | Teak Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | no catalog photo yet |
| 38HSL005 | Bark Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | no catalog photo yet |
| 38HSL008 | Maple Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | no catalog photo yet |
| 38HSL0315 | Walnut Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | no catalog photo yet |
| 38HSL14-4500 | Acorn Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | not offered as Cellular day & night on the portal, but our Cellular line sells that system: hidden until you decide; no catalog photo yet |
| 38HSL021 | Truffle Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | not offered as Cellular day & night on the portal, but our Cellular line sells that system: hidden until you decide; no catalog photo yet |
| 38HSL0180 | Burnt Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | not offered as Cellular day & night on the portal, but our Cellular line sells that system: hidden until you decide; no catalog photo yet |
| 38HSL16-3915 | Tobacco Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | not offered as Cellular day & night on the portal, but our Cellular line sells that system: hidden until you decide; no catalog photo yet |
| 38HSL025 | Pretzel Brown (from the portal name, no photo (provisional)) | Brown | Cellular Shades | not offered as Cellular day & night on the portal, but our Cellular line sells that system: hidden until you decide; no catalog photo yet |
| 45HSL001 | Pigeon Gray (from the portal name, no photo (provisional)) | Grey | NEW hidden group: Cellular 45 mm cells (needs price sheet) | needs price sheet: Cellular price tier 56.92 / 198.57 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 65.04 / 233 has no color on the site; needs price sheet: Cellular day & night price tier 74.26 / 282.18 has no color on the site; no catalog photo yet |
| 45HSL12-0105 | Umber Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 45 mm cells (needs price sheet) | needs price sheet: Cellular price tier 56.92 / 198.57 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 65.04 / 233 has no color on the site; needs price sheet: Cellular day & night price tier 74.26 / 282.18 has no color on the site; no catalog photo yet |
| 45HSL14-4500 | Gingerbread Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 45 mm cells (needs price sheet) | needs price sheet: Cellular price tier 56.92 / 198.57 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 65.04 / 233 has no color on the site; needs price sheet: Cellular day & night price tier 74.26 / 282.18 has no color on the site; no catalog photo yet |
| 45HSL14-4202 | Coffee Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 45 mm cells (needs price sheet) | needs price sheet: Cellular price tier not listed; needs price sheet: Cellular top-down/bottom-up price tier 65.04 / 233 has no color on the site; needs price sheet: Cellular day & night price tier 74.26 / 282.18 has no color on the site; no catalog photo yet |
| 45HSL16-3915 | Platinum Gray (from the portal name, no photo (provisional)) | Grey | NEW hidden group: Cellular 45 mm cells (needs price sheet) | needs price sheet: Cellular price tier 56.92 / 198.57 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 65.04 / 233 has no color on the site; needs price sheet: Cellular day & night price tier 74.26 / 282.18 has no color on the site; no catalog photo yet |
| 45HSL025 | Noir Black (from the portal name, no photo (provisional)) | Black | NEW hidden group: Cellular 45 mm cells (needs price sheet) | needs price sheet: Cellular price tier 56.92 / 198.57 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 65.04 / 233 has no color on the site; needs price sheet: Cellular day & night price tier 74.26 / 282.18 has no color on the site; no catalog photo yet |
| 45HSLB001 | Oyster Gray (from the portal name, no photo (provisional)) | Grey | NEW hidden group: Cellular 45 mm cells (needs price sheet) | needs price sheet: Cellular price tier 57.94 / 204.04 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 66.07 / 238.46 has no color on the site; needs price sheet: Cellular day & night price tier 75.29 / 287.65 has no color on the site; no catalog photo yet |
| 45HSLB12-0105 | Molasses Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 45 mm cells (needs price sheet) | needs price sheet: Cellular price tier 57.94 / 204.04 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 66.07 / 238.46 has no color on the site; needs price sheet: Cellular day & night price tier 75.29 / 287.65 has no color on the site; no catalog photo yet |
| 45HSLB14-4500 | Russet Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 45 mm cells (needs price sheet) | needs price sheet: Cellular price tier 57.94 / 204.04 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 66.07 / 238.46 has no color on the site; needs price sheet: Cellular day & night price tier 75.29 / 287.65 has no color on the site; no catalog photo yet |
| 45HSLB14-4202 | Cola Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 45 mm cells (needs price sheet) | needs price sheet: Cellular price tier 57.94 / 204.04 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 66.07 / 238.46 has no color on the site; needs price sheet: Cellular day & night price tier 75.29 / 287.65 has no color on the site; no catalog photo yet |
| 45HSLB16-3915 | Tin Gray (from the portal name, no photo (provisional)) | Grey | NEW hidden group: Cellular 45 mm cells (needs price sheet) | needs price sheet: Cellular price tier 57.94 / 204.04 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 66.07 / 238.46 has no color on the site; needs price sheet: Cellular day & night price tier 75.29 / 287.65 has no color on the site; no catalog photo yet |
| 45HSLB025 | Cognac Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 45 mm cells (needs price sheet) | needs price sheet: Cellular price tier 57.94 / 204.04 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier 66.07 / 238.46 has no color on the site; needs price sheet: Cellular day & night price tier 75.29 / 287.65 has no color on the site; no catalog photo yet |
| YHC25LB019 | Ecru Beige (from the portal name, no photo (provisional)) | Light Khaki | NEW hidden group: Cellular 25 mm cells (needs price sheet) | needs price sheet: Cellular price tier 56.55 / 196.6 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier - / - has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site; no catalog photo yet |
| YHC25LB022 | Olive Green (from the portal name, no photo (provisional)) | Avocado Green | NEW hidden group: Cellular 25 mm cells (needs price sheet) | needs price sheet: Cellular price tier 56.55 / 196.6 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier - / - has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site; no catalog photo yet |
| YHC25LB028 | Cobalt Blue (from the portal name, no photo (provisional)) | Blue | NEW hidden group: Cellular 25 mm cells (needs price sheet) | needs price sheet: Cellular price tier 56.55 / 196.6 has no color on the site; needs price sheet: Cellular top-down/bottom-up price tier - / - has no color on the site; needs price sheet: Cellular day & night price tier 71.19 / 265.79 has no color on the site; no catalog photo yet |

### d) Catalog photo differs clearly from the site photo

16: YHC38SL11 "Goose Yellow" (score 15.8, lightness -1.8); YHC38LB11 "Goose Yellow" (score 15.6, lightness -5.5); YHC38LB002 "Light Khaki" (score 15, lightness -25.7); YHC38SL630 "Silver Mist" (score 13, lightness -24.3); YHC38LB009 "Pink" (score 12.9, lightness -12.7); YHCKB003 "Latte Linen" (score 12, lightness -17.2); YHCKB002 "White Linen" (score 11.9, lightness -14.8); YHCKB001 "Beige Linen" (score 11.3, lightness -10.8); YHCK003 "Latte Linen" (score 11.2, lightness -12.8); YHCK002 "White Linen" (score 11.1, lightness -2.6); YHC38LB630 "Silver Mist" (score 10.9, lightness -20.6); YHC38SL01 "Snow White" (score 10.4, lightness -8.3); YHCKB004 "Coffee Linen" (score 9.9, lightness -10.7); YHC38LB007 "Light Grey" (score 9.7, lightness -13.6); YHC38LB005 "Blue" (score 9.6, lightness -17.4); YHCK001 "Beige Linen" (score 9.5, lightness -2.8). Images in `side-by-side.html`.

### e) Codes that look like supplier typos (listed, NOT added)

| Portal code | Portal name | Looks like | Why | Evidence |
|---|---|---|---|---|
| YRC38L028 | Sky Blue | YHC38L028 (not on the site either) | one letter of the series differs (all 38 mm cellular codes start YHC38) (unknown) | no catalog photo |
| YRC38L008 | Tile Clan | YHC38L008 "Tile Clan" (also in the portal list) | one letter of the series differs (all 38 mm cellular codes start YHC38) (same portal name: probably the same color) | no catalog photo |

## Drapery & Tailored Roman

### a) Already on the site (0)

None.

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (2), added hidden until a photo exists

| Code | Proposed name (provisional) | Portal name | Price group | Reason |
|---|---|---|---|---|
| SP26045002 | Ghost Gray (from the portal name, no photo (provisional)) |  | NEW hidden group: Drapery (needs fabric collection) | no fabric collection for this code series; no catalog photo yet |
| SP26018045 | Dark Gray (portal name) | Dark Gray | Impression | no catalog photo yet |

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

| Portal code | Portal name | Looks like | Why | Evidence |
|---|---|---|---|---|
| SP018045 | Black | SP26018045 (on the site or in the portal list) | the "26" is missing (unknown) | no catalog photo |
| SPT261001 | Gray | (no match) | malformed: not the usual SP26 + 6 digits shape, and no code on the site is one digit away |  |
| SP260030004 | Gray | SP26003004 "Storm Gray" (on the site) | a zero missing or extra (unknown) | no catalog photo |
| SP260030004 | Gray | SP26030004 "Marble White" (on the site, hidden) | a zero missing or extra (unknown) | no catalog photo |

## Dream Curtains

### a) Already on the site (8)

8 visible, 0 hidden.

Visible: ZDS3901-1 (style B of ZDS3001-1), ZDS3901-17 (style B of ZDS3001-17), ZDS3901-42 (style B of ZDS3001-42), ZDS3902-1 (style B of ZDS3002-1), ZDS3903-1 (style B of ZDS3003-1), ZDS3904-1 (style B of ZDS3004-1), ZDS3905-1 (style B of ZDS3005-1), ZDS3907-1 (style B of ZDS3007-1)

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (11), added hidden until a photo exists

| Code | Proposed name (provisional) | Portal name | Price group | Reason |
|---|---|---|---|---|
| ZDS3006-1 (+ B ZDS3906-1) | Pearl White (portal name) | Pearl White | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet (every Dream color prices the same, so this is not a price question); no catalog photo yet |
| ZDS3006-2 | Cream Yellow (portal name) | Cream Yellow | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet (every Dream color prices the same, so this is not a price question); no catalog photo yet |
| ZDS3006-17 | Fog Gray (portal name) | Fog Gray | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet (every Dream color prices the same, so this is not a price question); no catalog photo yet |
| ZDS3006-27 | Snow White (portal name) | Snow White | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet (every Dream color prices the same, so this is not a price question); no catalog photo yet |
| ZDS3006-42 | Plum Purple (from the portal name, no photo (provisional)) | Nebula Purple | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet (every Dream color prices the same, so this is not a price question); no catalog photo yet |
| ZDS3008-8 | Dark Pink (portal name) | Dark Pink | Marigold | no catalog photo yet |
| ZDS3009-1 (+ B ZDS3909-1) | Cappuccino Beige (from the portal name, no photo (provisional)) | Beige | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet (every Dream color prices the same, so this is not a price question); no catalog photo yet |
| ZDS3009-2 | Flannel Gray (from the portal name, no photo (provisional)) | Light Gray | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet (every Dream color prices the same, so this is not a price question); no catalog photo yet |
| ZDS3009-3 | Dark Gray (portal name) | Dark Gray | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet (every Dream color prices the same, so this is not a price question); no catalog photo yet |
| ZDS3009-4 | Obsidian Blue (portal name) | Obsidian Blue | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet (every Dream color prices the same, so this is not a price question); no catalog photo yet |
| ZDS3009-5 | Licorice Black (from the portal name, no photo (provisional)) | Black | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet (every Dream color prices the same, so this is not a price question); no catalog photo yet |

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Roman (plain)

### a) Already on the site (0)

None.

### b) New colors with a catalog photo (41)

| Code | Proposed name | Portal name | Color family | Texture | Price group | Status |
|---|---|---|---|---|---|---|
| XL240701 | **Custard Cream** (from the photo) | Cream | Cream/Ivory | smooth | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads White, the supplier calls it "Cream" (Cream/Ivory): family and name follow the supplier |
| XLF241801 | **Buttercream Cream** (from the photo) | Cream | Cream/Ivory | slub | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads White, the supplier calls it "Cream" (Cream/Ivory): family and name follow the supplier |
| YLH0066 | **Eggshell White** (from the photo) | H0066-L | White | smooth | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| YLH0062 | **Primrose Cream** (from the photo) | H0062-L | Cream/Ivory | linen | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| YLH0065 | **Silver Gray** (from the photo) | H0065-L | Gray | linen | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| YLHB0066 | **Coconut White** (from the photo) | Snow White | White | smooth | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| YLHB0062 | **Beige Brown** (portal name) | Beige Brown | Beige/Tan | linen | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads White, the supplier calls it "Beige Brown" (Beige/Tan): family and name follow the supplier |
| YLHB0065 | **Light Coffee** (portal name) | Light Coffee | Brown | linen | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; photo and portal name disagree (portal says "Light Coffee" (Brown), the photo reads Gray): check the code against a physical swatch |
| YLH0121 | **Ivory White** (portal name) | Ivory White | Cream/Ivory | smooth | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads White, the supplier calls it "Ivory White" (Cream/Ivory): family and name follow the supplier |
| YLH0122 | **Toffee Brown** (from the photo) | Light Coffee | Brown | slub | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads Beige/Tan, the supplier calls it "Light Coffee" (Brown): family and name follow the supplier |
| YLH0125 | **Medium Brown** (portal name) | Medium Brown | Brown | tweed | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| YLH0123 | **Gray Black** (portal name) | Gray Black | Gray | slub | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| YLH0301 | **Sand Beige** (from the photo) | Beige | Beige/Tan | slub | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads White, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| YLH0302 | **Buff Beige** (from the photo) | Beige Gray | Beige/Tan | slub | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads Gray, the supplier calls it "Beige Gray" (Beige/Tan): family and name follow the supplier |
| YLH0303 | **Fog Gray** (from the photo) | Medium Gray | Gray | linen | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads Beige/Tan, the supplier calls it "Medium Gray" (Gray): family and name follow the supplier |
| SLH170560001 | **Meringue White** (from the photo) | White | White | smooth | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| SLH170560003 | **Oatmeal Beige** (from the photo) | Beige | Beige/Tan | smooth | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads White, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| SLH170560004 | **Light Beige Gray** (portal name) | Light Beige Gray | Beige/Tan | smooth | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| SLHB23021-1 | **Mix Beige** (portal name) | Mix Beige | Beige/Tan | smooth | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads White, the supplier calls it "Mix Beige" (Beige/Tan): family and name follow the supplier |
| SLHB23021-2 | **Cloud Gray** (from the photo) | Mix Gray | Gray | slub | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads White, the supplier calls it "Mix Gray" (Gray): family and name follow the supplier |
| SLHB12016-1 | **Marshmallow White** (from the photo) | White | White | smooth | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| SLHB12016-2 | **Java Brown** (from the portal name; the photo disagrees (provisional)) | Brown | Brown | linen | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; photo and portal name disagree (portal says "Brown" (Brown), the photo reads White): check the code against a physical swatch |
| SLHB12016-4 | **Hazelnut Brown** (from the photo) | Coffee | Brown | slub | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads Beige/Tan, the supplier calls it "Coffee" (Brown): family and name follow the supplier |
| SLH18050-1 | **Fawn Beige** (from the photo) | Light Beige Gray | Beige/Tan | slub | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| SLH18050-2 | **Satin White** (from the photo) | White | White | smooth | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| SLH18050-3 | **Almond Beige** (from the photo) | Beige | Beige/Tan | slub | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads White, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| SLHB13009-1 | **Seashell White** (from the photo) | White | White | smooth | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| SLHB13009-2 | **Flax Beige** (from the photo) | Beige | Beige/Tan | slub | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads White, the supplier calls it "Beige" (Beige/Tan): family and name follow the supplier |
| SLHB13009-3 | **Silvery Gray** (portal name) | Silvery Gray | Gray | slub | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| BLHM1201 | **Linen White** (portal name) | Linen White | White | slub | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| BLH1235 | **Straw Beige** (from the photo) | Linen Khaki | Beige/Tan | slub | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads Gray, the supplier calls it "Linen Khaki" (Beige/Tan): family and name follow the supplier |
| BLH1271 | **Chantilly White** (from the photo) | Snow White | White | stripe | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| BLH1201 | **Pure White** (portal name) | Pure White | White | smooth | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| SLH23021-1 | **Wheat Beige** (from the photo) | Mix Beige | Beige/Tan | smooth | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads White, the supplier calls it "Mix Beige" (Beige/Tan): family and name follow the supplier |
| SLH23021-2 | **Dove Gray** (from the photo) | Mix Gray | Gray | slub | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads White, the supplier calls it "Mix Gray" (Gray): family and name follow the supplier |
| SLHB17070-1 | **Shell White** (from the photo) | White | White | smooth | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| SLHB17070-2 | **Ecru Khaki** (from the photo) | Beige | Beige/Tan | linen | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| SLHB17070-12 | **Mist Gray** (from the photo) | Light Grey | Gray | linen | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| SLHB17070-13 | **Light Silver Gray** (portal name) | Light Silver Grey | Gray | linen | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet |
| YLH3608 | **Dandelion White** (from the photo) | Linen White | White | linen | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads Cream/Ivory, the supplier calls it "Linen White" (White): family and name follow the supplier |
| YLH3602 | **Linen Beige** (portal name) | Linen Beige | Beige/Tan | linen | NEW hidden group: Roman plain (needs price sheet) | hidden: plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet · note: photo reads White, the supplier calls it "Linen Beige" (Beige/Tan): family and name follow the supplier |

### c) New colors WITHOUT a photo (54), added hidden until a photo exists

| Code | Proposed name (provisional) | Portal name | Price group | Reason |
|---|---|---|---|---|
| XL241501 | Buttercup Cream (from the portal name, no photo (provisional)) | Cream | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XL241601 | Lemon Cream (from the portal name, no photo (provisional)) | Cream | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XL241101 | Canary Cream (from the portal name, no photo (provisional)) | Cream | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XL241001 | Linen (portal name) | Linen | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XL240801 | Champagne Cream (from the portal name, no photo (provisional)) | Cream | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XL240901 | Daffodil Cream (from the portal name, no photo (provisional)) | Cream | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLD28201 | Cream White (portal name) | Cream White | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLD28402 | Whale Gray (from the portal name, no photo (provisional)) | Linen | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLS20501 | Light Green (portal name) | Light Green | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLS20503 | Sea Blue (portal name) | Sea Blue | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLS20701 | Platinum Gray (from the portal name, no photo (provisional)) | Linen | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLS20801 | Candle Cream (from the portal name, no photo (provisional)) | Cream | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLK22801 | Plain White (portal name) | Plain White | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLK22802 | White Stripes (portal name) | White Stripes | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XL27001 | Cream With White Stripes (portal name) | Cream With White Stripes | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XL27003 | Cream With Linen Stripes (portal name) | Cream With Linen Stripes | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XL27004 | Cream With Gray Stripes (portal name) | Cream With Grey Stripes | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XL27008 | Cream With Black Stripes (portal name) | Cream With Black Stripes | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLG52708 | Frost Gray (from the portal name, no photo (provisional)) | Dark Grey | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLG52705 | Cappuccino Beige (from the portal name, no photo (provisional)) | Khaki | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLG52706 | Light Gray (portal name) | Light Grey | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLG52707 | Moss Green (from the portal name, no photo (provisional)) | Light Green | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLG52909 | Flannel Gray (from the portal name, no photo (provisional)) | Light Grey | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLG52906 | Bridal White (from the portal name, no photo (provisional)) | White | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLG52907 | Nougat Beige (from the portal name, no photo (provisional)) | Beige | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLG52908 | Bamboo Beige (from the portal name, no photo (provisional)) | Tan | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLR235205 | Dark Khaki (portal name) | Dark Khaki | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLR235201 | Snow White (portal name) | Snow White | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLR235002 | Parchment Beige (from the portal name, no photo (provisional)) | Beige | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLR235203 | Honey Cream (from the portal name, no photo (provisional)) | Cream | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLR235204 | Raffia Beige (from the portal name, no photo (provisional)) | Khaki | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLM235205 | Burlap Beige (from the portal name, no photo (provisional)) | Dark Khaki | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLM235201 | Silk White (from the portal name, no photo (provisional)) | White | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLM235202 | Cashew Beige (from the portal name, no photo (provisional)) | Beige | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLM235203 | Chiffon Cream (from the portal name, no photo (provisional)) | Cream | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLM235204 | Cream Beige (from the portal name, no photo (provisional)) | Khaki | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLM230101 | Bone White (from the portal name, no photo (provisional)) | White | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLM230103 | Latte Beige (from the portal name, no photo (provisional)) | Beige | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLR230101 | Moonstone White (from the portal name, no photo (provisional)) | White | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLR230103 | Driftwood Beige (from the portal name, no photo (provisional)) | Beige | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLM236009 | Cream With Khaki Stripes (portal name) | Cream With Khaki Stripes | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLM236001 | Tin Gray (from the portal name, no photo (provisional)) | Linen | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLM236005 | Pearl Beige (from the portal name, no photo (provisional)) | Khaki | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XL236701 | Camel Beige (from the portal name, no photo (provisional)) | Beige | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XL236201 | Barley Beige (from the portal name, no photo (provisional)) | Khaki | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XL236301 | Goose Cream (from the portal name, no photo (provisional)) | Cream | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XL236401 | Butter Cream (from the portal name, no photo (provisional)) | Cream | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XL236601 | Banana Cream (from the portal name, no photo (provisional)) | Cream | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLH33315 | Glacier Gray (from the portal name, no photo (provisional)) | Dark Grey | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLH33302 | Off White (portal name) | Off White | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLH33307 | Sisal Beige (from the portal name, no photo (provisional)) | Dark Khaki | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLH33310 | Mouse Gray (from the portal name, no photo (provisional)) | Light Grey | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLH33313 | Hemp Beige (from the portal name, no photo (provisional)) | Khaki | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |
| XLF240901 | Sunbeam Cream (from the portal name, no photo (provisional)) | Cream | NEW hidden group: Roman plain (needs price sheet) | plain Roman has its own, much cheaper price (not the tailored Roman grids): needs price sheet; no catalog photo yet |

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Woven Wood (inactive line)

### a) Already on the site (0)

None.

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (30), added hidden until a photo exists

| Code | Proposed name (provisional) | Portal name | Price group | Reason |
|---|---|---|---|---|
| F1639 | Grain Rain (portal name) | Grain Rain | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| F1640 | Vernal Equinox (portal name) | Vernal Equinox | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| F1612 | Linen Whisper (portal name) | Linen Whisper | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| F1609 | Harvest Light (portal name) | Harvest Light | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| F1608 | Summer Start (portal name) | Summer Start | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| F1605 | Hemp Breeze (portal name) | Hemp Breeze | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| G1605 | Parchment Light (portal name) | Parchment Light | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| E1603-4 | Moss Grain (portal name) | Moss Grain | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| E1610-1 | Clay Canvas (portal name) | Clay Canvas | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| E1617 | Dune Weave (portal name) | Dune Weave | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| Z2504 | Minor Cold (portal name) | Minor Cold | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| Z2503 | Mangrove Shade (portal name) | Mangrove Shade | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| Z2501 | Reed Fold (portal name) | Reed Fold | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| Z2001 | Pure Clarity (portal name) | Pure Clarity | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| C1610 | End Heat (portal name) | End Heat | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| C1801 | Autumn Whisper (portal name) | Autumn Whisper | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| C1605 | Equinox Light (portal name) | Equinox Light | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| C1604 | Major Snow (portal name) | Major Snow | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| B1616-1 | Winter Veil (portal name) | Winter Veil | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| B1601 | Cold Dew (portal name) | Cold Dew | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| B1609 | White Dew (portal name) | White Dew | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| A1606 | Solar Heat (portal name) | Solar Heat | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| A1607 | Lush Grain (portal name) | Lush Grain | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| A1605 | Great Fire (portal name) | Great Fire | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| CY-D-139 | Java Brown (from the portal name, no photo (provisional)) | Spring Wind | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| CY-D-140 | Rain Water (portal name) | Rain Water | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| CY-D-146 | Awakening (portal name) | Awakening | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| B1604 | Minor Snow (portal name) | Minor Snow | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| B1616 | Frost Lace (portal name) | Frost Lace | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |
| CY-D-141 | Major Cold (portal name) | Major Cold | NEW hidden group: Woven Wood (needs price sheet) | Woven Wood: the line is not active and there is no price sheet; no catalog photo yet |

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Venetian wood (inactive line)

### a) Already on the site (0)

None.

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (60), added hidden until a photo exists

| Code | Proposed name (provisional) | Portal name | Price group | Reason |
|---|---|---|---|---|
| J01 | White (portal name) | White | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J02 | Cream (portal name) | Cream | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J06 | Natural (portal name) | Natural | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J07 | Teak (portal name) | Teak | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J08 | Golden Oak (portal name) | Golden Oak | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J09 | Medium Green (portal name) | Medium Green | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J11 | Cherry (portal name) | Cherry | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J12 | Medium Brown (portal name) | Medium Brown | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J18 | Light Gray (portal name) | Light Grey | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J-019 | Maple (portal name) | Maple | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J-020 | Pecan (portal name) | Pecan | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J-021 | Oak (portal name) | Oak | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J-022 | Rosewood (portal name) | Rosewood | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J030 | Gray (portal name) | Grey | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J035 | Charcoal Gray (portal name) | Charcoal Grey | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J-036 | Marble (portal name) | Marble | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J-041 | Walnut (portal name) | Walnut | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J-043 | Black (portal name) | Black | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J045 | Silk White (portal name) | Silk White | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| J046 | Zebrano (portal name) | Zebrano | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| 012 | Classic Black (portal name + descriptor (provisional)) | Black | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| B-1004 | Classic Natural (portal name + descriptor (provisional)) | Natural | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| B-1007 | Classic Cherry (portal name + descriptor (provisional)) | Cherry | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| B-1012 | Nut Brown (portal name) | Nut Brown | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| B-1017 | Heritage Black (portal name + descriptor (provisional)) | Black | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| P-1015 | Classic Teak (portal name + descriptor (provisional)) | Teak | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| P-1016 | Heritage Cherry (portal name + descriptor (provisional)) | Cherry | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| P-1017 | Mahogany (portal name) | Mahogany | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| P-1019 | Classic Walnut (portal name + descriptor (provisional)) | Walnut | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| FX001 | Classic White (portal name + descriptor (provisional)) | White | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N001 | Pure White (portal name) | Pure White | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N002 | Light Oak (portal name) | Light Oak | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N003 | Yellow Oak (portal name) | Yellow Oak | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N005 | Classic Light Gray (portal name + descriptor (provisional)) | Light Gray | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N006 | White Oak (portal name) | White Oak | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N007 | Light Walnut (portal name) | Light Walnut | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N009 | Jet Black (portal name) | Jet Black | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N010 | Off White (portal name) | Off White | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N011 | Light Brown (portal name) | Light Brown | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N013 | Dark Green (portal name) | Dark Green | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N016 | Dark Brown (portal name) | Dark Brown | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N021 | Coffee Brown (portal name) | Coffee Brown | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N025 | Cream White (portal name) | Cream White | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N026 | Grayish White (portal name) | Grayish White | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N027 | Light Gray Wood (portal name) | Light Gray Wood | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N033 | Dark Walnut (portal name) | Dark Walnut | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N034 | Light Ash Wood (portal name) | Light Ash Wood | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N036 | Orange Brown (portal name) | Orange Brown | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N041 | Dark Coffee (portal name) | Dark Coffee | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N043 | Medium Gray Wood (portal name) | Medium Gray Wood | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N045 | Deep Gray Wood (portal name) | Deep Gray Wood | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N046 | Black Walnut (portal name) | Black Walnut | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N051 | Ivory White (portal name) | Ivory White | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N052 | Beige (portal name) | Beige | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N053 | Silver Gray (portal name) | Silver Gray | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N055 | Medium Gray (portal name) | Medium Gray | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N056 | Light Coffee (portal name) | Light Coffee | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N057 | Light Blue (portal name) | Light Blue | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N058 | Dark Blue (portal name) | Dark Blue | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |
| N059 | Charcoal Black (portal name) | Charcoal Black | NEW hidden group: Venetian wood (needs price sheet) | Venetian wood: the line is not active and there is no price sheet; no catalog photo yet |

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Other findings

- Catalog photos not used (6): drapery/SP26030004 (site photo not in the local cache (hidden color)); cellular/YHC25LB01 (the catalog shows it, the portal list does not have it and the site does not have it: not added); cellular/ZH38HT8700 (the catalog shows it, the portal list does not have it and the site does not have it: not added); cellular/ZH25HTS8700 (the catalog shows it, the portal list does not have it and the site does not have it: not added); cellular/YRC38L002 (the catalog shows it, the portal list does not have it and the site does not have it: not added); cellular/YRC38L003 (the catalog shows it, the portal list does not have it and the site does not have it: not added)

## Roman (plain)

Plain Roman (portal product 29, 95 fabrics) is added **hidden**, in the Roman line only, in a hidden holder price group, and is on the needs-price-sheet list: its portal price (about 52 to 75 at 36x48) is far below the tailored Roman tiers (106 and up), so it must not be priced from the tailored grids.
