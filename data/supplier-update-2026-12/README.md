# Supplier color update, Dec 2026 (data only, nothing imported yet)

Gathered on 2026-12-03 from the supplier's order portal and their new catalogs.

- `portal-missing-colors-2026-12-03.json` / `.csv`: 476 rows, 453 unique codes that the supplier's order portal offers and the live site does not show (compared against the public catalog on 2026-12-03; colors hidden in admin were not visible, so some may already exist as hidden). `portal_product` is the portal's product id: 19 Solar, 20 Blackout, 21 Screen View, 22 Zebra, 26 Cellular (codes also offered on 27 TDBU and 28 Day&Night with small differences), 29 Roman (plain), 30 Shangri-La, 32 Woven Wood, 33 Dream Curtain, 34/41/42 Tailored Roman, 39 Venetian (wood), 40 Butterfly, drapery = Drapery tab (with fabric width in cm and supplier unit price).
- `catalog-photos.json` + `photos/<line>/<code>.jpg`: full-size swatch photos cut from the new catalogs (Zebra 102, Cellular 93, Shangri-La 23 codes), each matched to the code label printed next to it. Includes codes the site already has, so existing photos can be compared and refreshed.

Not covered yet: Solar/Screen View/Blackout (now one combined catalog, not received), Roman, Woven Wood, Drapery catalogs; Dream Curtain and Wood Venetian catalogs did not match photos to codes reliably (several colors per photo / ladder tapes labeled instead of slats), so those need a manual pass.
