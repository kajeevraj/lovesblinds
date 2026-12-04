# Supplier color update, Dec 2026: dry run on LIVE

Generated 2026-12-04T03:46:16.921Z by `node scripts/supplier-update.mjs --dry --target live`. **Nothing was written anywhere.** Live was only READ (colors, price groups, links, product lines, price grid list).

Inputs: 476 portal rows = 454 unique codes; 520 catalog photos. The live project holds 437 colors (1 hidden).

## Summary (colors per line)

| Line | (a) on site, visible | (a) on site, HIDDEN | (b) new with photo, shown | (b) new with photo, hidden for another reason | (c) new, no photo (hidden) | held for your decision | (e) typo candidates (not added) |
|---|---|---|---|---|---|---|---|
| Roller | 0 | 0 | 10 | 76 | 16 | 0 | 2 |
| Zebra | 0 | 0 | 0 | 17 | 0 | 0 | 2 |
| Shangri-La | 0 | 0 | 1 | 0 | 0 | 0 | 1 |
| Cellular | 0 | 0 | 2 | 66 | 34 | 0 | 3 |
| Drapery & Tailored Roman | 0 | 0 | 0 | 0 | 2 | 0 | 8 |
| Dream Curtains | 8 | 0 | 0 | 0 | 11 | 0 | 0 |
| Roman (plain), held | 0 | 0 | 0 | 0 | 0 | 95 | 0 |
| Woven Wood (inactive line) | 0 | 0 | 0 | 0 | 30 | 0 | 0 |
| Venetian wood (inactive line) | 0 | 0 | 0 | 0 | 60 | 0 | 0 |
| Butterfly (inactive line) | 0 | 0 | 0 | 8 | 0 | 0 | 0 |

Dream Curtains B styles to attach to a matching A color: **2** (0 to a color on the site, all already attached, 2 to a new color).

**After --apply 13 of the 428 new colors would be visible to customers; the other 415 are added hidden (or held), by the first reason that applies:**

- needs a price group / collection (code series the site has not seen): 111
- no catalog photo yet: 11
- photo and portal name disagree: 2
- line not active yet: 98
- new cellular collection: no price table: 98
- held: plain Roman (your decision): 95
- (for reference, new colors with no catalog photo at all, whatever else applies: 207; with a photo: 221)

Hidden colors that already exist in the live database: **1** (SP26030004 "Marble White" in drapery). None of the portal codes is on the site as a hidden color; the only possible link is a typo candidate in (e).

## What I need from you

1. **Plain Roman (portal 29, 95 fabrics, XL/YLH/SLH/BLH codes): held, not added.** See "Roman" below: the price table cannot tell me whether plain Roman fabrics price like our Roman line.
2. **Cellular price tables missing for: 38HS, 45 mm cells, 25 mm cells, ZH38 FS, ZH38 HK, ZH45 HKD, YWC38 ZX.** Those colors are planned hidden, each collection in its own hidden price group.
3. **Price groups:** 111 new colors are in code series the site has never seen (or whose series is split across groups), so I did not guess a price group: they are planned hidden in a "needs price group" holder. Colors whose series matches existing colors take that group (basis shown in the lists).
4. **A new migration (28) is needed for Woven Wood, Venetian wood and Butterfly**: the database only accepts six product lines (`product_line` and `shown_in` checks on fabrics, swatches, swatch_links), and the admin screens know only those six. `supabase/migrations/20261204000028_inactive_product_lines.sql` is written but NOT applied anywhere; those 98 colors cannot be added before you paste it into the SQL Editor (staging first).
5. **Butterfly:** the 8 BF codes are offered in the portal under Zebra, Shangri-La and Butterfly with the same names. I placed them once, in Butterfly (hidden), and did not add them to Zebra or Shangri-La: tell me if they should also sell as Zebra or Shangri-La colors (their price groups would then have to be chosen).
6. **Typo candidates (16):** none added. Their listing in (e) says what I think the real code is.
7. **Catalog photos that differ from the site's (34):** side by side in `side-by-side.html`; no photo replaced.

## Roller

### a) Already on the site (0)

None.

### b) New colors with a catalog photo (86)

| Code | Proposed name | Portal name | Color family | Texture | Price group | Status |
|---|---|---|---|---|---|---|
| YS180001 | **Straw Beige** (from the photo) | Kaki | Beige/Tan | slub | Aries (code series YS180x: 4 colors already in "Aries") | visible |
| YS180005 | **Pigeon Gray** (from the photo) | White Grey | Gray | slub | Aries (code series YS180x: 4 colors already in "Aries") | visible |
| YS120006 | **Tar Black** (from the photo) | Chocolate | Charcoal/Black | linen | Taurus (code series YS120x: 4 colors already in "Taurus") | visible |
| DTL1002 | **Meringue White** (from the photo) | White | White | smooth | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| ML5108 | **Pearl White** (from the photo) | White | White | smooth | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YS203810 | **Off White** (portal name) | Off White | White | mesh | Leo (code series YS203x: 1 color already in "Leo") | visible |
| YS203504 | **Storm Gray** (from the photo) | Light Grey | Gray | mesh | Leo (code series YS203x: 1 color already in "Leo") | visible |
| MLH201 | **Pebble Gray** (from the photo) | Light Grey | Gray | slub | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YLS1111 | **Snow White** (from the photo) | White | White | smooth | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YLS1112 | **Shell White** (from the photo) | Beige | White | smooth | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YLS1113 | **Gesso White** (from the photo) | Silver | White | smooth | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YLS1114 | **Flannel Gray** (from the photo) | Light Grey | Gray | slub | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YLS1115 | **Dark Gray** (portal name) | Dark Grey | Gray | slub | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YLU1101 | **Chalk White** (from the photo) | Off White | White | smooth | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YLU1102 | **Milk White** (from the photo) | White | White | smooth | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YLU1103 | **Blizzard White** (from the photo) | Latte | White | slub | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YLU1107 | **Calico White** (from the photo) | Light Grey | White | slub | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YLU1108 | **Fog Gray** (from the photo) | Dark Grey | Gray | slub | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| MLH066 | **Alabaster White** (from the photo) | Frog White | White | smooth | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| MLH064 | **Cream Beige** (portal name) | Cream Beige | White | smooth | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| MLH062 | **Daffodil Cream** (from the photo) | Latte | Cream/Ivory | linen | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| MLH181 | **Marshmallow White** (from the photo) | White | White | slub | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| MLH182 | **Moonstone White** (from the photo) | Beige | White | slub | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| MLH183 | **Wolf Gray** (from the photo) | Coffee | Pattern/Multi | slub | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| MLH185 | **Black Chocolate** (portal name) | Black Chocolate | Charcoal/Black | slub | NEW hidden group: Roller solar (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YB180004 | **Zinc Gray** (from the photo) | Grey | Gray | slub | Stone (code series YB180x: 3 colors already in "Stone") | visible |
| YB180001 | **Dove Gray** (from the photo) | Kaki | Gray | slub | Stone (code series YB180x: 3 colors already in "Stone") | visible |
| YB180005 | **Tin Gray** (from the photo) | White Grey | Gray | slub | Stone (code series YB180x: 3 colors already in "Stone") | visible |
| YB120006 | **Ebony Black** (from the photo) | Chocolate | Charcoal/Black | slub | Serenity (code series YB120x: 4 colors already in "Serenity") | visible |
| MB5108 | **Vapor White** (from the photo) | White | White | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YB050002 | **Arctic White** (from the photo) | Beige | White | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (code series YB050x is split across Eris / Sundance) |
| YB01015 | **Harbor Blue** (from the portal name; the photo disagrees (provisional)) | Blue | Blue | smooth | Breezy (code series YB010x: 2 colors already in "Breezy") | hidden: photo and portal name disagree (portal says "Blue" (Blue), the photo reads Charcoal/Black): check the code against a physical swatch |
| MBF0201 | **Dandelion White** (from the photo) | Linen Grey | White | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| XB1700-4 | **Bridal White** (from the photo) | Cream | White | linen | Pixels (code series XB170x: 1 color already in "Pixels") | visible |
| DBU2001 | **Almond** (portal name) | Almond | White | mesh | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DBU4001 | **Marshmallow** (portal name) | Marshmallow | White | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DBU5001 | **Soba** (portal name) | Soba | Beige/Tan | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DBU8001 | **Ash** (portal name) | Ash | Gray | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DBU9001 | **Steel** (portal name) | Steel | Charcoal/Black | mesh | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) · note: the preview color the site will derive (#38383b) is 17 away from the photo average (#605f63): check it on the preview |
| DBE1001 | **Moonlight** (portal name) | Moonlight | White | mesh | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DBE2001 | **Alabaster** (portal name) | Alabaster | White | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DBE3001 | **Dune** (portal name) | Dune | Gray | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DBE7001 | **Cinder** (portal name) | Cinder | Gray | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| MBF181 | **Satin White** (from the photo) | White | White | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| MBF182 | **Sugar White** (from the photo) | Beige | White | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| MBF183 | **Shortbread Beige** (from the photo) | Coffee | Beige/Tan | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| MBF185 | **Charcoal Black** (from the photo) | Black Chocolate | Charcoal/Black | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| MBF066 | **Cotton White** (from the photo) | Frog White | White | smooth | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| MBF064 | **Gardenia White** (from the photo) | Cream Beige | White | smooth | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| MBF062 | **Magnolia White** (from the photo) | Latte | White | linen | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YBS1911 | **Lily White** (from the photo) | White | White | smooth | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YBS1912 | **Frosting White** (from the photo) | Beige | White | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YBS1913 | **Heather Gray** (from the photo) | Silver | Gray | linen | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YBS1914 | **Mouse Gray** (from the photo) | Light Grey | Gray | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YBS1915 | **Quartz Gray** (from the photo) | Dark Grey | Gray | linen | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YBU1901 | **Ice White** (from the photo) | Off White | White | smooth | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YBU1902 | **Opal White** (from the photo) | White | White | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YBU1903 | **Iceberg White** (from the photo) | Latte | White | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YBU1907 | **Cloud White** (from the photo) | Light Grey | White | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YBU1908 | **Oyster Gray** (from the photo) | Dark Grey | Gray | slub | NEW hidden group: Roller blackout (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| XSS30105 | **Moonlight White** (from the photo) | Grey | White | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| HSS050M01 | **Frost White** (from the photo) | White | White | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| HSS050M16 | **Seashell White** (from the photo) | White Sand | White | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| HSS50M03 | **Icing White** (from the photo) | White Grey | White | slub | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| HSS50M17 | **Cloud Gray** (from the photo) | Dark Grey | Gray | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| WSS23101 | **Eggshell White** (from the photo) | White | White | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| WSS231919 | **Moonstone Gray** (from the photo) | Grey | Gray | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| HSS00101 | **Dove White** (from the photo) | White | White | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| HSS00105 | **Bone White** (from the photo) | White Sand | White | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| HSS00107 | **Tulle White** (from the photo) | White Grey | White | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| WSS050101 | **Silk White** (from the photo) | White | White | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| HSB0001 | **Cashmere White** (from the photo) | White | White | slub | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| HSB0016 | **Angel White** (from the photo) | White Sand | White | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| HSB0017 | **Mist Gray** (from the photo) | White Grey | Gray | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| XSS010101 | **Polar White** (from the photo) | White | White | slub | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| XSS010105 | **Titanium Gray** (from the photo) | Grey | Gray | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| WSS010101 | **Salt White** (from the photo) | White | White | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| WSS013132 | **Paper White** (from the photo) | White Sand | White | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| WSS013119 | **Chrome Gray** (from the photo) | White Grey | Gray | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| WSS010819 | **Carbon Gray** (from the photo) | Grey Black | Pattern/Multi | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) · note: the preview color the site will derive (#646464) is 15 away from the photo average (#414141): check it on the preview |
| WSS010808 | **Ravenwood Black** (from the photo) | Black | Charcoal/Black | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| WSS030101 | **Flour White** (from the photo) | White | White | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| WSS033132 | **Lace White** (from the photo) | White Sand | White | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| WSS033119 | **Aluminum Gray** (from the photo) | White Grey | Gray | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| WSS030819 | **Onyx Gray** (from the photo) | Grey Black | Pattern/Multi | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) · note: the preview color the site will derive (#646464) is 15 away from the photo average (#414141): check it on the preview |
| WSS030808 | **Anthracite Black** (from the photo) | Black | Charcoal/Black | mesh | NEW hidden group: Roller screen-view (needs price group) | hidden: needs a price group (a code series the site has not seen) |

### c) New colors WITHOUT a photo (16), added hidden until a photo exists

| Code | Proposed name (provisional) | Portal name | Price group | Reason |
|---|---|---|---|---|
| XS160001 | Cappuccino Beige (from the portal name, no photo (provisional)) | Beige | Capricorn | no catalog photo yet |
| XS160002 | Buttercup Cream (from the portal name, no photo (provisional)) | Cream | Capricorn | no catalog photo yet |
| YB120017 | Ghost Gray (from the portal name, no photo (provisional)) | Grey | Serenity | no catalog photo yet |
| YB205908 | Pebble Beige (from the portal name, no photo (provisional)) | Beige | UrbanChic | no catalog photo yet |
| YB10003 | Bamboo Beige (from the portal name, no photo (provisional)) | Beige | NEW hidden group: Roller blackout (needs price group) | needs a price group (a code series the site has not seen); no catalog photo yet |
| YB010006 | Glacier Gray (from the portal name, no photo (provisional)) | Dark Gray | Breezy | no catalog photo yet |
| XSS50M17 | Marble Gray (from the portal name, no photo (provisional)) | Grey | NEW hidden group: Roller screen-view (needs price group) | needs a price group (a code series the site has not seen); no catalog photo yet |
| XSS050M03 | Licorice Black (from the portal name, no photo (provisional)) | Black | Harmony | no catalog photo yet |
| YSSL1-507 | Java Brown (from the portal name, no photo (provisional)) | Coffee | NEW hidden group: Roller screen-view (needs price group) | needs a price group (a code series the site has not seen); no catalog photo yet |
| WSS6608640885 | Black Gray (portal name) | Black Grey | Nestility | no catalog photo yet |
| WSS66101 | Crisp White (from the portal name, no photo (provisional)) | White | Nestility | no catalog photo yet |
| WSS36152 | Whisper White (from the portal name, no photo (provisional)) | White Sand | NEW hidden group: Roller screen-view (needs price group) | needs a price group (code series WSS36x is split across Solarium / Ushas); no catalog photo yet |
| WSS053132 | Jasmine White (from the portal name, no photo (provisional)) | White Sand | NEW hidden group: Roller screen-view (needs price group) | needs a price group (a code series the site has not seen); no catalog photo yet |
| WSS053119 | Coconut White (from the portal name, no photo (provisional)) | White Grey | NEW hidden group: Roller screen-view (needs price group) | needs a price group (a code series the site has not seen); no catalog photo yet |
| WSS050819 | Gray Black (portal name) | Grey Black | NEW hidden group: Roller screen-view (needs price group) | needs a price group (a code series the site has not seen); no catalog photo yet |
| WSS050808 | Crow Black (from the portal name, no photo (provisional)) | Black | NEW hidden group: Roller screen-view (needs price group) | needs a price group (a code series the site has not seen); no catalog photo yet |

### d) Catalog photo differs clearly from the site photo

8: XS170001 "Breeze White" (score 12.8, lightness +25.3); YB1901 "Feather White" (score 10.7, lightness +21.3); XB2300-4 "Toast Beige" (score 10.1, lightness +20); XS230001 "Camel Beige" (score 10.1, lightness +19.7); DBL2802 "Champagne Beige" (score 9.9, lightness +8.5); YS180002 "Clean White" (score 9.8, lightness +19.6); XS160003 "Latte" (score 9.8, lightness +19.6); YB050011 "Camel Khaki" (score 9.3, lightness +16.3). Images in `side-by-side.html`.

### e) Codes that look like supplier typos (listed, NOT added)

| Portal code | Portal name | Looks like | Why | Evidence |
|---|---|---|---|---|
| YS19005 | Brown | YS190005 "Brown" (on the site) | a zero missing or extra (same portal name: probably the same color) | no catalog photo |
| YS0500007 | Light Grey | YS050007 (not on the site) | usual length is 8: a zero too many (siblings: YS050002, YS050009) (unknown) |  |

## Zebra

### a) Already on the site (0)

None.

### b) New colors with a catalog photo (17)

| Code | Proposed name | Portal name | Color family | Texture | Price group | Status |
|---|---|---|---|---|---|---|
| TZB211 | **Linen** (portal name) | Linen | White | smooth | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DZB201 | **Gardenia White** (from the photo) | Beige | White | slub | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YZBK101 | **Ice White** (from the photo) | White | White | slub | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YZBK103 | **Wisp White** (from the photo) | Beige | White | slub | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen) · note: the preview color the site will derive (#edece8) is 18 away from the photo average (#bdbbaf): check it on the preview |
| YZBK105 | **Seal Gray** (from the photo) | Grey | Gray | slub | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| YZBK106 | **Dark Gray** (portal name) | Dark Grey | Gray | mesh | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DZBLW02 | **Seashell White** (from the photo) | White | White | smooth | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DZBLW03 | **Savanna Khaki** (from the photo) | Kaki | Beige/Tan | linen | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DZBLW04 | **Lead Gray** (from the photo) | Grey | Gray | linen | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DZBLW05 | **Golden Brown** (portal name) | Golden Brown | Brown | linen | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen); photo and portal name disagree (portal says "Golden Brown" (Brown), the photo reads Gray): check the code against a physical swatch |
| DZBJB01 | **Java Brown** (from the portal name; the photo disagrees (provisional)) | Coffee | Brown | slub | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen); photo and portal name disagree (portal says "Coffee" (Brown), the photo reads Gray): check the code against a physical swatch |
| DZBJB02 | **Ghost Gray** (from the photo) | Grey | Gray | slub | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DZBJB03 | **Mahogany Brown** (from the portal name; the photo disagrees (provisional)) | Brown | Brown | slub | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen); photo and portal name disagree (portal says "Brown" (Brown), the photo reads Gray): check the code against a physical swatch |
| DZBZW02 | **Limewash White** (from the photo) | White | White | slub | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DZBZW03 | **Cloud White** (from the photo) | Beige | White | mesh | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DZBZW06 | **Pumice Gray** (from the photo) | Kaki | Gray | mesh | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen) |
| DZBZW07 | **Licorice Black** (from the portal name; the photo disagrees (provisional)) | Black | Charcoal/Black | mesh | NEW hidden group: Zebra (needs price group) | hidden: needs a price group (a code series the site has not seen); photo and portal name disagree (portal says "Black" (Charcoal/Black), the photo reads Blue): check the code against a physical swatch · note: the preview color the site will derive (#424555) is 17 away from the photo average (#1c202e): check it on the preview |

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### d) Catalog photo differs clearly from the site photo

11: YZB3302 "Biscuit Khaki" (score 15.2, lightness -6.4); YZB3006 "Roasted Coffee" (score 12.6, lightness -25); YZB210 "Truffle Brown" (score 12.5, lightness -7.6); YZB5105 "Almond Latte" (score 10.7, lightness -13.7); YZB1007 "Cinnamon Brown" (score 10.7, lightness -3.2); YZB3-101 "Parchment Beige" (score 10.7, lightness +5.1); YZB3007 "Bittersweet Chocolate" (score 10.4, lightness -20.3); YZB1001 "Dove White" (score 10.4, lightness +3.2); YZB208 "Twilight Gray" (score 10.2, lightness -13.3); YZB3-104 "Umber Brown" (score 9.2, lightness -16.9); YZB801 "Silver Gray" (score 9.1, lightness +1.5). Images in `side-by-side.html`.

### e) Codes that look like supplier typos (listed, NOT added)

| Portal code | Portal name | Looks like | Why | Evidence |
|---|---|---|---|---|
| YZB207 | Light Grey | YZB2007 "Teak Brown" (on the site) | a zero missing or extra (portal names differ: probably a different color, your call) | catalog photo of YZB207 vs the site photo of YZB2007 "Teak Brown": score 17.1 (clearly different: probably a different color) |
| YZB504 | Brown | YZB5004 "Platinum Gray" (on the site) | a zero missing or extra (portal names differ: probably a different color, your call) | catalog photo of YZB504 vs the site photo of YZB5004 "Platinum Gray": score 16.5 (clearly different: probably a different color) |

## Shangri-La

### a) Already on the site (0)

None.

### b) New colors with a catalog photo (1)

| Code | Proposed name | Portal name | Color family | Texture | Price group | Status |
|---|---|---|---|---|---|---|
| YSLK901 | **Light Gray** (portal name) | Light Grey | Gray | slub | Alastor (code series YSLK90x: 1 color already in "Alastor") | visible |

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

| Portal code | Portal name | Looks like | Why | Evidence |
|---|---|---|---|---|
| YSLP101 | Snow White | YSLP1001 "Clean White" (on the site) | a zero missing or extra (portal names differ: probably a different color, your call) | catalog photo of YSLP101 vs the site photo of YSLP1001 "Clean White": score 2 (looks the same: probably the same color) |

## Cellular

### a) Already on the site (0)

None.

### b) New colors with a catalog photo (68)

| Code | Proposed name | Portal name | Color family | Texture | Price group | Status |
|---|---|---|---|---|---|---|
| YHC38LB008 | **Ink Blue** (from the photo) | Tile Clan | Blue | smooth | Cellular Shades (our 38 mm cellular collection (one price table for the whole line)) | visible |
| YHC38LB01 | **Bridal White** (from the portal name; the photo disagrees (provisional)) | Snow White | White | smooth | Cellular Shades (our 38 mm cellular collection (one price table for the whole line)) | hidden: photo and portal name disagree (portal says "Snow White" (White), the photo reads Blue): check the code against a physical swatch |
| YHC38L008 | **Cadet Blue** (from the photo) | Tile Clan | Blue | smooth | Cellular Shades (our 38 mm cellular collection (one price table for the whole line)) | visible |
| YRC45L001 | **Moonstone White** (from the photo) | White | White | smooth | NEW hidden group: Cellular 45 mm cells (no price table yet) | hidden: new cellular collection (45 mm cells): no price table for it |
| YRC45LB001 | **Feather White** (from the portal name; the photo disagrees (provisional)) | White | White | smooth | NEW hidden group: Cellular 45 mm cells (no price table yet) | hidden: new cellular collection (45 mm cells): no price table for it; photo and portal name disagree (portal says "White" (White), the photo reads Blue): check the code against a physical swatch |
| YHC25LB20 | **Coal Black** (from the photo) | Night Black | Charcoal/Black | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it |
| YHC25LB002 | **Bronze Brown** (from the photo) | Light Khaki | Brown | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it |
| YHC25LB11 | **Toast Beige** (from the photo) | Goose Yellow | Beige/Tan | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it |
| YHC25LB630 | **Charcoal Black** (from the photo) | Silver Mist | Charcoal/Black | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it · note: the preview color the site will derive (#343939) is 22 away from the photo average (#666c6c): check it on the preview |
| YHC25LB003 | **Basil Green** (from the portal name; the photo disagrees (provisional)) | Avocado Green | Green | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it; photo and portal name disagree (portal says "Avocado Green" (Green), the photo reads Brown): check the code against a physical swatch |
| YHC25LB005 | **Harbor Blue** (from the portal name; the photo disagrees (provisional)) | Blue | Blue | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it; photo and portal name disagree (portal says "Blue" (Blue), the photo reads Gray): check the code against a physical swatch |
| YHC25LB007 | **Light Gray** (portal name) | Light Grey | Gray | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it; photo and portal name disagree (portal says "Light Gray" (Gray), the photo reads Purple): check the code against a physical swatch |
| YHC25LB008 | **Mulberry Purple** (from the photo) | Tile Clan | Purple | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it |
| YHC25LB009 | **Rust Pink** (from the photo) | Pink | Pink/Red | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it |
| YHC25SL20 | **Pepper Black** (from the photo) | Night Black | Charcoal/Black | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it |
| YHC25SL11 | **Dune Beige** (from the photo) | Goose Yellow | Beige/Tan | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it |
| YHC25SL630 | **Elephant Gray** (from the photo) | Silver Mist | Gray | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it |
| YHC25SL01 | **Silk White** (from the photo) | Snow White | White | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it |
| YRC25L002 | **Seashell Khaki** (from the photo) | Light Khaki | Beige/Tan | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it |
| YRC25L003 | **Moss Green** (from the photo) | Avocado Green | Green | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it |
| YRC25L005 | **Glacier Blue** (from the photo) | Blue | Blue | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it |
| YRC25L007 | **Flannel Gray** (from the portal name; the photo disagrees (provisional)) | Light Grey | Gray | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it; photo and portal name disagree (portal says "Light Gray" (Gray), the photo reads Blue): check the code against a physical swatch |
| YRC25L008 | **Amethyst Purple** (from the photo) | Tile Clan | Purple | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it |
| YRC25L009 | **Poppy Pink** (from the photo) | Pink | Pink/Red | smooth | NEW hidden group: Cellular 25 mm cells (no price table yet) | hidden: new cellular collection (25 mm cells): no price table for it |
| ZH38FSB1101 | **Crisp White** (from the portal name; the photo disagrees (provisional)) | Snow White | White | smooth | NEW hidden group: Cellular ZH38 FS (no price table yet) | hidden: new cellular collection (ZH38 FS): no price table for it; photo and portal name disagree (portal says "Snow White" (White), the photo reads Purple): check the code against a physical swatch |
| ZH38FSB1102 | **Barley Beige** (from the photo) | Beige | Beige/Tan | smooth | NEW hidden group: Cellular ZH38 FS (no price table yet) | hidden: new cellular collection (ZH38 FS): no price table for it |
| ZH38FSB1104 | **Dolphin Gray** (from the photo) | Light Khaki | Gray | smooth | NEW hidden group: Cellular ZH38 FS (no price table yet) | hidden: new cellular collection (ZH38 FS): no price table for it |
| ZH38FSB1107 | **Seal Gray** (from the photo) | Light Grey | Gray | smooth | NEW hidden group: Cellular ZH38 FS (no price table yet) | hidden: new cellular collection (ZH38 FS): no price table for it |
| ZH38FSB1119 | **Tuxedo Black** (from the photo) | Night Black | Charcoal/Black | smooth | NEW hidden group: Cellular ZH38 FS (no price table yet) | hidden: new cellular collection (ZH38 FS): no price table for it |
| ZH38FS1101 | **Whitewash White** (from the photo) | Snow White | White | smooth | NEW hidden group: Cellular ZH38 FS (no price table yet) | hidden: new cellular collection (ZH38 FS): no price table for it |
| ZH38FS1102 | **Camel Beige** (from the photo) | Beige | Beige/Tan | smooth | NEW hidden group: Cellular ZH38 FS (no price table yet) | hidden: new cellular collection (ZH38 FS): no price table for it |
| ZH38FS1104 | **Praline Beige** (from the photo) | Light Khaki | Beige/Tan | smooth | NEW hidden group: Cellular ZH38 FS (no price table yet) | hidden: new cellular collection (ZH38 FS): no price table for it |
| ZH38FS1107 | **Zinc Gray** (from the photo) | Light Grey | Gray | smooth | NEW hidden group: Cellular ZH38 FS (no price table yet) | hidden: new cellular collection (ZH38 FS): no price table for it |
| ZH38FS1119 | **Jet Black** (from the photo) | Night Black | Charcoal/Black | smooth | NEW hidden group: Cellular ZH38 FS (no price table yet) | hidden: new cellular collection (ZH38 FS): no price table for it |
| ZH38HKB101 | **Whisper White** (from the portal name; the photo disagrees (provisional)) | Snow White | White | smooth | NEW hidden group: Cellular ZH38 HK (no price table yet) | hidden: new cellular collection (ZH38 HK): no price table for it; photo and portal name disagree (portal says "Snow White" (White), the photo reads Purple): check the code against a physical swatch |
| ZH38HKB102 | **Cinder Gray** (from the photo) | Light Beige | Gray | smooth | NEW hidden group: Cellular ZH38 HK (no price table yet) | hidden: new cellular collection (ZH38 HK): no price table for it |
| ZH38HKB103 | **Mouse Gray** (from the photo) | Beige | Gray | smooth | NEW hidden group: Cellular ZH38 HK (no price table yet) | hidden: new cellular collection (ZH38 HK): no price table for it |
| ZH38HKB104 | **Drizzle Gray** (from the photo) | Khaki Grey | Gray | smooth | NEW hidden group: Cellular ZH38 HK (no price table yet) | hidden: new cellular collection (ZH38 HK): no price table for it |
| ZH38HKB106 | **Dust Gray** (portal name) | Dust Grey | Gray | smooth | NEW hidden group: Cellular ZH38 HK (no price table yet) | hidden: new cellular collection (ZH38 HK): no price table for it |
| ZH38HKB107 | **Sterling Gray** (from the photo) | Light Grey | Gray | smooth | NEW hidden group: Cellular ZH38 HK (no price table yet) | hidden: new cellular collection (ZH38 HK): no price table for it |
| ZH38HK101 | **Fresh White** (from the portal name; the photo disagrees (provisional)) | Snow White | White | smooth | NEW hidden group: Cellular ZH38 HK (no price table yet) | hidden: new cellular collection (ZH38 HK): no price table for it; photo and portal name disagree (portal says "Snow White" (White), the photo reads Purple): check the code against a physical swatch |
| ZH38HK102 | **Nickel Gray** (from the photo) | Light Beige | Gray | smooth | NEW hidden group: Cellular ZH38 HK (no price table yet) | hidden: new cellular collection (ZH38 HK): no price table for it |
| ZH38HK103 | **Concrete Gray** (from the photo) | Beige | Gray | smooth | NEW hidden group: Cellular ZH38 HK (no price table yet) | hidden: new cellular collection (ZH38 HK): no price table for it |
| ZH38HK104 | **Granite Gray** (from the photo) | Khaki Grey | Gray | smooth | NEW hidden group: Cellular ZH38 HK (no price table yet) | hidden: new cellular collection (ZH38 HK): no price table for it |
| ZH38HK106 | **Heather Gray** (from the photo) | Dust Grey | Gray | smooth | NEW hidden group: Cellular ZH38 HK (no price table yet) | hidden: new cellular collection (ZH38 HK): no price table for it |
| ZH38HK107 | **Iron Gray** (from the photo) | Light Grey | Gray | smooth | NEW hidden group: Cellular ZH38 HK (no price table yet) | hidden: new cellular collection (ZH38 HK): no price table for it |
| ZH45HKDB0310 | **Bone White** (from the portal name; the photo disagrees (provisional)) | Snow White | White | smooth | NEW hidden group: Cellular ZH45 HKD (no price table yet) | hidden: new cellular collection (ZH45 HKD): no price table for it; photo and portal name disagree (portal says "Snow White" (White), the photo reads Purple): check the code against a physical swatch |
| ZH45HKDB0311 | **Wolf Gray** (from the photo) | Beige | Gray | smooth | NEW hidden group: Cellular ZH45 HKD (no price table yet) | hidden: new cellular collection (ZH45 HKD): no price table for it |
| ZH45HKDB0312 | **Lead Gray** (from the photo) | Light Khaki | Gray | smooth | NEW hidden group: Cellular ZH45 HKD (no price table yet) | hidden: new cellular collection (ZH45 HKD): no price table for it |
| ZH45HKDB0313 | **Graphite Black** (from the photo) | Light Grey | Charcoal/Black | smooth | NEW hidden group: Cellular ZH45 HKD (no price table yet) | hidden: new cellular collection (ZH45 HKD): no price table for it · note: the preview color the site will derive (#39373b) is 20 away from the photo average (#68666a): check it on the preview |
| ZH45HKD0310 | **Dove White** (from the portal name; the photo disagrees (provisional)) | Snow White | White | smooth | NEW hidden group: Cellular ZH45 HKD (no price table yet) | hidden: new cellular collection (ZH45 HKD): no price table for it; photo and portal name disagree (portal says "Snow White" (White), the photo reads Purple): check the code against a physical swatch |
| ZH45HKD0311 | **Glacier White** (from the photo) | Beige | White | smooth | NEW hidden group: Cellular ZH45 HKD (no price table yet) | hidden: new cellular collection (ZH45 HKD): no price table for it |
| ZH45HKD0312 | **Cement Gray** (from the photo) | Light Khaki | Gray | smooth | NEW hidden group: Cellular ZH45 HKD (no price table yet) | hidden: new cellular collection (ZH45 HKD): no price table for it |
| ZH45HKD0313 | **Carbon Black** (from the photo) | Light Grey | Charcoal/Black | smooth | NEW hidden group: Cellular ZH45 HKD (no price table yet) | hidden: new cellular collection (ZH45 HKD): no price table for it · note: the preview color the site will derive (#39373b) is 20 away from the photo average (#68666a): check it on the preview |
| YWC38ZXB01 | **Shadow Gray** (from the photo) | Snow White | Gray | smooth | NEW hidden group: Cellular YWC38 ZX (no price table yet) | hidden: new cellular collection (YWC38 ZX): no price table for it |
| YWC38ZXB02 | **Anchor Gray** (from the photo) | Light Grey | Gray | smooth | NEW hidden group: Cellular YWC38 ZX (no price table yet) | hidden: new cellular collection (YWC38 ZX): no price table for it |
| YWC38ZXB03 | **Soot Black** (from the photo) | Dark Grey | Charcoal/Black | smooth | NEW hidden group: Cellular YWC38 ZX (no price table yet) | hidden: new cellular collection (YWC38 ZX): no price table for it · note: the preview color the site will derive (#343938) is 18 away from the photo average (#5c6261): check it on the preview |
| YWC38ZXB05 | **Onyx Black** (from the photo) | Night Black | Charcoal/Black | smooth | NEW hidden group: Cellular YWC38 ZX (no price table yet) | hidden: new cellular collection (YWC38 ZX): no price table for it |
| YWC38ZXB06 | **Chestnut Brown** (from the photo) | Khaki | Brown | smooth | NEW hidden group: Cellular YWC38 ZX (no price table yet) | hidden: new cellular collection (YWC38 ZX): no price table for it |
| YWC38ZXB07 | **Nutmeg Brown** (from the photo) | Beige | Brown | smooth | NEW hidden group: Cellular YWC38 ZX (no price table yet) | hidden: new cellular collection (YWC38 ZX): no price table for it |
| YWC38ZXB08 | **Light Beige** (portal name) | Light Beige | Beige/Tan | smooth | NEW hidden group: Cellular YWC38 ZX (no price table yet) | hidden: new cellular collection (YWC38 ZX): no price table for it |
| YWC38ZX01 | **Tulle White** (from the photo) | Snow White | White | smooth | NEW hidden group: Cellular YWC38 ZX (no price table yet) | hidden: new cellular collection (YWC38 ZX): no price table for it |
| YWC38ZX02 | **Asphalt Gray** (from the photo) | Light Grey | Gray | smooth | NEW hidden group: Cellular YWC38 ZX (no price table yet) | hidden: new cellular collection (YWC38 ZX): no price table for it |
| YWC38ZX03 | **Dark Gray** (portal name) | Dark Grey | Gray | smooth | NEW hidden group: Cellular YWC38 ZX (no price table yet) | hidden: new cellular collection (YWC38 ZX): no price table for it |
| YWC38ZX05 | **Ebony Black** (from the photo) | Night Black | Charcoal/Black | linen | NEW hidden group: Cellular YWC38 ZX (no price table yet) | hidden: new cellular collection (YWC38 ZX): no price table for it |
| YWC38ZX06 | **Mocha Brown** (from the photo) | Khaki | Brown | smooth | NEW hidden group: Cellular YWC38 ZX (no price table yet) | hidden: new cellular collection (YWC38 ZX): no price table for it |
| YWC38ZX07 | **Mushroom Khaki** (from the photo) | Beige | Beige/Tan | smooth | NEW hidden group: Cellular YWC38 ZX (no price table yet) | hidden: new cellular collection (YWC38 ZX): no price table for it |
| YWC38ZX08 | **Lotus White** (from the photo) | Light Beige | White | smooth | NEW hidden group: Cellular YWC38 ZX (no price table yet) | hidden: new cellular collection (YWC38 ZX): no price table for it |

### c) New colors WITHOUT a photo (34), added hidden until a photo exists

| Code | Proposed name (provisional) | Portal name | Price group | Reason |
|---|---|---|---|---|
| YHC38LB028 | Sky Blue (portal name) | Sky Blue | Cellular Shades | no catalog photo yet |
| 38HSLB0617 | Java Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSLB005 | Mahogany Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSLB008 | Sable Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSLB0315 | Clove Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSLB14-4500 | Espresso Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSLB021 | Sepia Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSLB5180 | Ghost Gray (from the portal name, no photo (provisional)) | Grey | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSLB16-3915 | Whale Gray (from the portal name, no photo (provisional)) | Grey | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSLB025 | Licorice Black (from the portal name, no photo (provisional)) | Black | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSL0617 | Teak Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSL005 | Bark Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSL008 | Maple Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSL0315 | Walnut Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSL14-4500 | Acorn Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSL021 | Truffle Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSL0180 | Burnt Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSL16-3915 | Tobacco Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 38HSL025 | Pretzel Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 38HS (no price table yet) | new cellular collection (38HS): no price table for it; no catalog photo yet |
| 45HSL001 | Pigeon Gray (from the portal name, no photo (provisional)) | Grey | NEW hidden group: Cellular 45 mm cells (no price table yet) | new cellular collection (45 mm cells): no price table for it; no catalog photo yet |
| 45HSL12-0105 | Umber Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 45 mm cells (no price table yet) | new cellular collection (45 mm cells): no price table for it; no catalog photo yet |
| 45HSL14-4500 | Gingerbread Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 45 mm cells (no price table yet) | new cellular collection (45 mm cells): no price table for it; no catalog photo yet |
| 45HSL14-4202 | Coffee Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 45 mm cells (no price table yet) | new cellular collection (45 mm cells): no price table for it; no catalog photo yet |
| 45HSL16-3915 | Platinum Gray (from the portal name, no photo (provisional)) | Grey | NEW hidden group: Cellular 45 mm cells (no price table yet) | new cellular collection (45 mm cells): no price table for it; no catalog photo yet |
| 45HSL025 | Noir Black (from the portal name, no photo (provisional)) | Black | NEW hidden group: Cellular 45 mm cells (no price table yet) | new cellular collection (45 mm cells): no price table for it; no catalog photo yet |
| 45HSLB001 | Oyster Gray (from the portal name, no photo (provisional)) | Grey | NEW hidden group: Cellular 45 mm cells (no price table yet) | new cellular collection (45 mm cells): no price table for it; no catalog photo yet |
| 45HSLB12-0105 | Molasses Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 45 mm cells (no price table yet) | new cellular collection (45 mm cells): no price table for it; no catalog photo yet |
| 45HSLB14-4500 | Russet Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 45 mm cells (no price table yet) | new cellular collection (45 mm cells): no price table for it; no catalog photo yet |
| 45HSLB14-4202 | Cola Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 45 mm cells (no price table yet) | new cellular collection (45 mm cells): no price table for it; no catalog photo yet |
| 45HSLB16-3915 | Tin Gray (from the portal name, no photo (provisional)) | Grey | NEW hidden group: Cellular 45 mm cells (no price table yet) | new cellular collection (45 mm cells): no price table for it; no catalog photo yet |
| 45HSLB025 | Cognac Brown (from the portal name, no photo (provisional)) | Brown | NEW hidden group: Cellular 45 mm cells (no price table yet) | new cellular collection (45 mm cells): no price table for it; no catalog photo yet |
| YHC25LB019 | Ecru Beige (from the portal name, no photo (provisional)) | Light Khaki | NEW hidden group: Cellular 25 mm cells (no price table yet) | new cellular collection (25 mm cells): no price table for it; no catalog photo yet |
| YHC25LB022 | Olive Green (from the portal name, no photo (provisional)) | Avocado Green | NEW hidden group: Cellular 25 mm cells (no price table yet) | new cellular collection (25 mm cells): no price table for it; no catalog photo yet |
| YHC25LB028 | Cobalt Blue (from the portal name, no photo (provisional)) | Blue | NEW hidden group: Cellular 25 mm cells (no price table yet) | new cellular collection (25 mm cells): no price table for it; no catalog photo yet |

### d) Catalog photo differs clearly from the site photo

15: YHC38LB11 "Goose Yellow" (score 15.6, lightness -5.5); YHC38LB002 "Light Khaki" (score 15, lightness -25.7); YHC38SL630 "Silver Mist" (score 13, lightness -24.3); YHC38LB009 "Pink" (score 12.9, lightness -12.7); YHCKB003 "Latte Linen" (score 12, lightness -17.2); YHCKB002 "White Linen" (score 11.9, lightness -14.8); YHCKB001 "Beige Linen" (score 11.3, lightness -10.8); YHCK003 "Latte Linen" (score 11.2, lightness -12.8); YHCK002 "White Linen" (score 11.1, lightness -2.6); YHC38LB630 "Silver Mist" (score 10.9, lightness -20.6); YHC38SL01 "Snow White" (score 10.4, lightness -8.3); YHCKB004 "Coffee Linen" (score 9.9, lightness -10.7); YHC38LB007 "Light Grey" (score 9.7, lightness -13.6); YHC38LB005 "Blue" (score 9.6, lightness -17.4); YHCK001 "Beige Linen" (score 9.5, lightness -2.8). Images in `side-by-side.html`.

### e) Codes that look like supplier typos (listed, NOT added)

| Portal code | Portal name | Looks like | Why | Evidence |
|---|---|---|---|---|
| YHC38SL11 | Goose Yellow | YHC38L11 "Goose Yellow" (on the site) | one letter more or less, same portal name (same portal name: probably the same color) | catalog photo of YHC38SL11 vs the site photo of YHC38L11 "Goose Yellow": score 15.8 (clearly different: probably a different color) |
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
| SP2604801 | White | SP26048001 "Cloud White" (on the site) | a zero missing or extra (unknown) | catalog photo of SP2604801 vs the site photo of SP26048001 "Cloud White": score 4.9 (looks the same: probably the same color) |
| SP2603501 | White | (no match) | malformed: not the usual SP26 + 6 digits shape, and no code on the site is one digit away |  |
| SP2603901 | Grey | (no match) | malformed: not the usual SP26 + 6 digits shape, and no code on the site is one digit away |  |
| SP2605001 | Grey | SP26005001 "Aspen White" (on the site) | a zero missing or extra (unknown) | catalog photo of SP2605001 vs the site photo of SP26005001 "Aspen White": score 6.5 (looks the same: probably the same color) |
| SP2605001 | Grey | SP26050001 "Birch White" (on the site) | a zero missing or extra (unknown) | catalog photo of SP2605001 vs the site photo of SP26005001 "Aspen White": score 6.5 (looks the same: probably the same color) |
| SP2605001 | Grey | SP26050010 "Champagne Beige" (on the site) | a zero missing or extra (unknown) | catalog photo of SP2605001 vs the site photo of SP26005001 "Aspen White": score 6.5 (looks the same: probably the same color) |
| SP2605001 | Grey | SP26050011 "Powder White" (on the site) | a repeated digit missing or extra (unknown) | catalog photo of SP2605001 vs the site photo of SP26005001 "Aspen White": score 6.5 (looks the same: probably the same color) |
| SP2605401 | Off White | (no match) | malformed: not the usual SP26 + 6 digits shape, and no code on the site is one digit away |  |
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
| ZDS3006-1 (+ B ZDS3906-1) | Pearl White (portal name) | Pearl White | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet; no catalog photo yet |
| ZDS3006-2 | Cream Yellow (portal name) | Cream Yellow | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet; no catalog photo yet |
| ZDS3006-17 | Fog Gray (portal name) | Fog Gray | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet; no catalog photo yet |
| ZDS3006-27 | Snow White (portal name) | Snow White | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet; no catalog photo yet |
| ZDS3006-42 | Plum Purple (from the portal name, no photo (provisional)) | Nebula Purple | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet; no catalog photo yet |
| ZDS3008-8 | Dark Pink (portal name) | Dark Pink | Marigold | no catalog photo yet |
| ZDS3009-1 (+ B ZDS3909-1) | Cappuccino Beige (from the portal name, no photo (provisional)) | Beige | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet; no catalog photo yet |
| ZDS3009-2 | Flannel Gray (from the portal name, no photo (provisional)) | Light Gray | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet; no catalog photo yet |
| ZDS3009-3 | Dark Gray (portal name) | Dark Gray | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet; no catalog photo yet |
| ZDS3009-4 | Obsidian Blue (portal name) | Obsidian Blue | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet; no catalog photo yet |
| ZDS3009-5 | Licorice Black (from the portal name, no photo (provisional)) | Black | NEW hidden group: Dream Curtains (needs collection) | new Dream Curtains series: no collection yet; no catalog photo yet |

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Roman (plain), held

### a) Already on the site (0)

None.

### b) New colors with a catalog photo (0)

None.

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### Held for your decision (95)

XL241501 → "Buttercup Cream" (no photo), XL241601 → "Lemon Cream" (no photo), XL241101 → "Canary Cream" (no photo), XL241001 → "Linen" (no photo), XL240701 → "Cashmere White", XL240801 → "Champagne Cream" (no photo), XL240901 → "Daffodil Cream" (no photo), XLD28201 → "Cream White" (no photo), XLD28402 → "Whale Gray" (no photo), XLS20501 → "Light Green" (no photo), XLS20503 → "Sea Blue" (no photo), XLS20701 → "Platinum Gray" (no photo), XLS20801 → "Candle Cream" (no photo), XLK22801 → "Plain White" (no photo), XLK22802 → "White Stripes" (no photo), XL27001 → "Cream With White Stripes" (no photo), XL27003 → "Cream With Linen Stripes" (no photo), XL27004 → "Cream With Gray Stripes" (no photo), XL27008 → "Cream With Black Stripes" (no photo), XLG52708 → "Frost Gray" (no photo), XLG52705 → "Cappuccino Beige" (no photo), XLG52706 → "Light Gray" (no photo), XLG52707 → "Moss Green" (no photo), XLG52909 → "Flannel Gray" (no photo), XLG52906 → "Bridal White" (no photo), XLG52907 → "Nougat Beige" (no photo), XLG52908 → "Bamboo Beige" (no photo), XLR235205 → "Dark Khaki" (no photo), XLR235201 → "Snow White" (no photo), XLR235002 → "Parchment Beige" (no photo), XLR235203 → "Honey Cream" (no photo), XLR235204 → "Raffia Beige" (no photo), XLM235205 → "Burlap Beige" (no photo), XLM235201 → "Silk White" (no photo), XLM235202 → "Cashew Beige" (no photo), XLM235203 → "Chiffon Cream" (no photo), XLM235204 → "Cream Beige" (no photo), XLM230101 → "Bone White" (no photo), XLM230103 → "Latte Beige" (no photo), XLR230101 → "Moonstone White" (no photo), XLR230103 → "Driftwood Beige" (no photo), XLM236009 → "Cream With Khaki Stripes" (no photo), XLM236001 → "Tin Gray" (no photo), XLM236005 → "Pearl Beige" (no photo), XL236701 → "Camel Beige" (no photo), XL236201 → "Barley Beige" (no photo), XL236301 → "Goose Cream" (no photo), XL236401 → "Butter Cream" (no photo), XL236601 → "Banana Cream" (no photo), XLH33315 → "Glacier Gray" (no photo), XLH33302 → "Off White" (no photo), XLH33307 → "Sisal Beige" (no photo), XLH33310 → "Mouse Gray" (no photo), XLH33313 → "Hemp Beige" (no photo), XLF240901 → "Custard Cream" (no photo), XLF241801 → "Rice White", YLH0066 → "Eggshell White", YLH0062 → "Sunbeam Cream", YLH0065 → "Silver Gray", YLHB0066 → "Coconut White", YLHB0062 → "Beige Brown", YLHB0065 → "Light Coffee", YLH0121 → "Ivory White", YLH0122 → "Fawn Beige", YLH0125 → "Medium Brown", YLH0123 → "Gray Black", YLH0301 → "Jasmine White", YLH0302 → "Fog Gray", YLH0303 → "Buff Beige", SLH170560001 → "Meringue White", SLH170560003 → "Dandelion White", SLH170560004 → "Light Beige Gray", SLHB23021-1 → "Mix Beige", SLHB23021-2 → "Whitewash White", SLHB12016-1 → "Marshmallow White", SLHB12016-2 → "Java Brown", SLHB12016-4 → "Straw Beige", SLH18050-1 → "Ecru Beige", SLH18050-2 → "Satin White", SLH18050-3 → "Calico White", SLHB13009-1 → "Seashell White", SLHB13009-2 → "Organza White", SLHB13009-3 → "Silvery Gray", BLHM1201 → "Linen White", BLH1235 → "Dove Gray", BLH1271 → "Chantilly White", BLH1201 → "Pure White", SLH23021-1 → "Vapor White", SLH23021-2 → "Gauze White", SLHB17070-1 → "Shell White", SLHB17070-2 → "Ecru Khaki", SLHB17070-12 → "Cloud Gray", SLHB17070-13 → "Light Silver Gray", YLH3608 → "Primrose Cream", YLH3602 → "Linen Beige"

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
| F1639 | Grain Rain (portal name) | Grain Rain | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| F1640 | Vernal Equinox (portal name) | Vernal Equinox | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| F1612 | Linen Whisper (portal name) | Linen Whisper | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| F1609 | Harvest Light (portal name) | Harvest Light | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| F1608 | Summer Start (portal name) | Summer Start | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| F1605 | Hemp Breeze (portal name) | Hemp Breeze | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| G1605 | Parchment Light (portal name) | Parchment Light | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| E1603-4 | Moss Grain (portal name) | Moss Grain | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| E1610-1 | Clay Canvas (portal name) | Clay Canvas | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| E1617 | Dune Weave (portal name) | Dune Weave | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| Z2504 | Minor Cold (portal name) | Minor Cold | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| Z2503 | Mangrove Shade (portal name) | Mangrove Shade | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| Z2501 | Reed Fold (portal name) | Reed Fold | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| Z2001 | Pure Clarity (portal name) | Pure Clarity | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| C1610 | End Heat (portal name) | End Heat | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| C1801 | Autumn Whisper (portal name) | Autumn Whisper | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| C1605 | Equinox Light (portal name) | Equinox Light | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| C1604 | Major Snow (portal name) | Major Snow | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| B1616-1 | Winter Veil (portal name) | Winter Veil | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| B1601 | Cold Dew (portal name) | Cold Dew | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| B1609 | White Dew (portal name) | White Dew | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| A1606 | Solar Heat (portal name) | Solar Heat | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| A1607 | Lush Grain (portal name) | Lush Grain | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| A1605 | Great Fire (portal name) | Great Fire | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| CY-D-139 | Java Brown (from the portal name, no photo (provisional)) | Spring Wind | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| CY-D-140 | Rain Water (portal name) | Rain Water | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| CY-D-146 | Awakening (portal name) | Awakening | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| B1604 | Minor Snow (portal name) | Minor Snow | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| B1616 | Frost Lace (portal name) | Frost Lace | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |
| CY-D-141 | Major Cold (portal name) | Major Cold | NEW hidden group: Woven Wood (no price group yet) | Woven Wood (inactive line): the line is not active; no catalog photo yet |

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
| J01 | White (portal name) | White | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J02 | Cream (portal name) | Cream | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J06 | Natural (portal name) | Natural | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J07 | Teak (portal name) | Teak | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J08 | Golden Oak (portal name) | Golden Oak | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J09 | Medium Green (portal name) | Medium Green | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J11 | Cherry (portal name) | Cherry | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J12 | Medium Brown (portal name) | Medium Brown | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J18 | Light Gray (portal name) | Light Grey | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J-019 | Maple (portal name) | Maple | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J-020 | Pecan (portal name) | Pecan | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J-021 | Oak (portal name) | Oak | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J-022 | Rosewood (portal name) | Rosewood | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J030 | Gray (portal name) | Grey | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J035 | Charcoal Gray (portal name) | Charcoal Grey | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J-036 | Marble (portal name) | Marble | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J-041 | Walnut (portal name) | Walnut | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J-043 | Black (portal name) | Black | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J045 | Silk White (portal name) | Silk White | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| J046 | Zebrano (portal name) | Zebrano | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| 012 | Classic Black (portal name + descriptor (provisional)) | Black | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| B-1004 | Classic Natural (portal name + descriptor (provisional)) | Natural | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| B-1007 | Classic Cherry (portal name + descriptor (provisional)) | Cherry | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| B-1012 | Nut Brown (portal name) | Nut Brown | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| B-1017 | Heritage Black (portal name + descriptor (provisional)) | Black | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| P-1015 | Classic Teak (portal name + descriptor (provisional)) | Teak | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| P-1016 | Heritage Cherry (portal name + descriptor (provisional)) | Cherry | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| P-1017 | Mahogany (portal name) | Mahogany | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| P-1019 | Classic Walnut (portal name + descriptor (provisional)) | Walnut | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| FX001 | Classic White (portal name + descriptor (provisional)) | White | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N001 | Pure White (portal name) | Pure White | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N002 | Light Oak (portal name) | Light Oak | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N003 | Yellow Oak (portal name) | Yellow Oak | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N005 | Classic Light Gray (portal name + descriptor (provisional)) | Light Gray | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N006 | White Oak (portal name) | White Oak | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N007 | Light Walnut (portal name) | Light Walnut | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N009 | Jet Black (portal name) | Jet Black | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N010 | Off White (portal name) | Off White | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N011 | Light Brown (portal name) | Light Brown | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N013 | Dark Green (portal name) | Dark Green | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N016 | Dark Brown (portal name) | Dark Brown | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N021 | Coffee Brown (portal name) | Coffee Brown | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N025 | Cream White (portal name) | Cream White | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N026 | Grayish White (portal name) | Grayish White | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N027 | Light Gray Wood (portal name) | Light Gray Wood | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N033 | Dark Walnut (portal name) | Dark Walnut | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N034 | Light Ash Wood (portal name) | Light Ash Wood | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N036 | Orange Brown (portal name) | Orange Brown | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N041 | Dark Coffee (portal name) | Dark Coffee | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N043 | Medium Gray Wood (portal name) | Medium Gray Wood | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N045 | Deep Gray Wood (portal name) | Deep Gray Wood | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N046 | Black Walnut (portal name) | Black Walnut | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N051 | Ivory White (portal name) | Ivory White | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N052 | Beige (portal name) | Beige | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N053 | Silver Gray (portal name) | Silver Gray | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N055 | Medium Gray (portal name) | Medium Gray | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N056 | Light Coffee (portal name) | Light Coffee | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N057 | Light Blue (portal name) | Light Blue | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N058 | Dark Blue (portal name) | Dark Blue | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |
| N059 | Charcoal Black (portal name) | Charcoal Black | NEW hidden group: Venetian wood (no price group yet) | Venetian wood (inactive line): the line is not active; no catalog photo yet |

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Butterfly (inactive line)

### a) Already on the site (0)

None.

### b) New colors with a catalog photo (8)

| Code | Proposed name | Portal name | Color family | Texture | Price group | Status |
|---|---|---|---|---|---|---|
| BF25051 | **Milk** (portal name) | Milk | White | slub | NEW hidden group: Butterfly (no price group yet) | hidden: Butterfly (inactive line): the line is not active |
| BF25052 | **Ghost Gray** (from the photo) | Silver | Gray | slub | NEW hidden group: Butterfly (no price group yet) | hidden: Butterfly (inactive line): the line is not active |
| BF25053 | **Crisp White** (from the photo) | Beige | White | slub | NEW hidden group: Butterfly (no price group yet) | hidden: Butterfly (inactive line): the line is not active |
| BF25054 | **Savanna Beige** (from the photo) | Kaki | Beige/Tan | slub | NEW hidden group: Butterfly (no price group yet) | hidden: Butterfly (inactive line): the line is not active |
| BF25031 | **Dove White** (from the photo) | White | White | smooth | NEW hidden group: Butterfly (no price group yet) | hidden: Butterfly (inactive line): the line is not active |
| BF25032 | **Light Latte** (portal name) | Light Latte | White | smooth | NEW hidden group: Butterfly (no price group yet) | hidden: Butterfly (inactive line): the line is not active · note: the preview color the site will derive (#f1ebea) is 14 away from the photo average (#ccc5c2): check it on the preview |
| BF25033 | **Light Gray** (portal name) | Light Grey | Gray | linen | NEW hidden group: Butterfly (no price group yet) | hidden: Butterfly (inactive line): the line is not active |
| BF25035 | **Dark Gray** (portal name) | Dark Grey | Gray | linen | NEW hidden group: Butterfly (no price group yet) | hidden: Butterfly (inactive line): the line is not active · note: the preview color the site will derive (#8b8994) is 18 away from the photo average (#5e5c67): check it on the preview |

### c) New colors WITHOUT a photo (0), added hidden until a photo exists

None.

### d) Catalog photo differs clearly from the site photo

None.

### e) Codes that look like supplier typos (listed, NOT added)

None.

## Other findings

- Catalog photos not used (6): drapery/SP26030004 (site photo not in the local cache (hidden color)); cellular/YHC25LB01 (the catalog shows it, the portal list does not have it and the site does not have it: not added); cellular/ZH38HT8700 (the catalog shows it, the portal list does not have it and the site does not have it: not added); cellular/ZH25HTS8700 (the catalog shows it, the portal list does not have it and the site does not have it: not added); cellular/YRC38L002 (the catalog shows it, the portal list does not have it and the site does not have it: not added); cellular/YRC38L003 (the catalog shows it, the portal list does not have it and the site does not have it: not added)

## Roman (plain): what I found

Our Roman line today sells the Drapery-line fabrics (SP codes) in five styles (flat, relax, hobble, ribble, plain fold) with a light-filtering or blackout lining. It prices from 6 grids, all `scope = line` (one grid per system x lining, no price group involved): cord / blackout; cord / light-filtering; cordless / blackout; cordless / light-filtering; motor / blackout; motor / light-filtering, from `roman.xlsx / Roman shades-cord, roman.xlsx / Roman shades-cordless, roman.xlsx / Roman shades-motor`.
Plain Roman (portal product 29, 95 fabrics) is a separate portal product from Tailored Roman (34/41/42, our SP fabrics). The workbook has no sheet or label that says which of the two it prices, and no per-fabric prices, so **I cannot confirm plain Roman fabrics cost the same**. If they do, they could simply be added to the Roman line; if not, they need their own sheet. Nothing was added for them.

## Cellular price tables

The cellular price tables are day-night/blackout, day-night/light-filtering, standard/blackout, standard/light-filtering, top-down-bottom-up/blackout, top-down-bottom-up/light-filtering (from `cellular.xlsx`), all `scope = line`, with no cell-size label. They price our 38 mm line. Nothing in the workbook says they cover 25 mm, 45 mm, 38HS, ZH38 FS/HK, ZH45 HKD or YWC38 ZX, so I treat all of those as **not covered** and add them hidden: 38HS, 45 mm cells, 25 mm cells, ZH38 FS, ZH38 HK, ZH45 HKD, YWC38 ZX.
