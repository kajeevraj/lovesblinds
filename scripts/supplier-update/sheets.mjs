// The contact sheets of the dry run: contact-sheet.html (every new color: photo, code, proposed name, line, visible/hidden, grouped by line), side-by-side.html
// (catalog photo vs the site's photo where they differ clearly) and typos.html; each also as PNG screenshots next to it.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LINE_ORDER } from './plan.mjs';

const CSS = `body{font:13px/1.35 system-ui,Segoe UI,sans-serif;margin:16px;color:#1e1a16;background:#fff}h1{font-size:20px}h2{margin:26px 0 6px;font-size:17px;border-bottom:2px solid #7a5c2e;padding-bottom:3px}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #e4dacb;padding:4px 6px;vertical-align:middle;text-align:left}th{background:#f7f2ea;font-size:12px}
img{display:block;width:84px;height:84px;object-fit:cover;border-radius:3px}.nophoto{width:84px;height:84px;background:#eee;color:#888;font-size:11px;display:flex;align-items:center;justify-content:center;text-align:center;border-radius:3px}
.hid{background:#fff4e0}.held{background:#eef}.vis{background:#f0f8ee}.pill{display:inline-block;padding:1px 7px;border-radius:9px;font-size:11px;font-weight:600}.pv{background:#cfe9c9}.ph{background:#ffd9a0}.pk{background:#cdd6ff}
small{color:#6b6055}.pair{display:flex;gap:6px}.pair div{text-align:center;font-size:11px;color:#6b6055}.pair img{width:150px;height:150px}`;

export async function writeSheets({ OUT, TARGET, plan, target, thumbB64, esc, lineName, groupText, siteBytes, photoBytes, DATA, sharp }) {
  const { buckets, differs } = plan;
  const rows = [...buckets.adds, ...buckets.held];
  // ---- contact sheet
  let html = `<!doctype html><meta charset=utf-8><title>New colors, ${TARGET}</title><style>${CSS}</style><h1>New colors from the Dec 2026 supplier update (${TARGET}): ${rows.length}</h1><p><small>Photo = the supplier's catalog photo (a color with none is added hidden). Status: <span class="pill pv">shown</span> goes live on the site; <span class="pill ph">hidden</span> is added but customers do not see it, with the reason; <span class="pill pk">held</span> is not added until you decide. Names are what customers would see.</small></p>`;
  for (const l of LINE_ORDER) {
    const list = rows.filter((r) => r.line === l); if (!list.length) continue;
    const dreamB = buckets.attachB.filter((b) => b.aNew && b.aNew.line === l);
    html += `<section id="sec-${l}"><h2>${esc(lineName(l))} (${list.length})</h2><table><tr><th>Photo</th><th>Code</th><th>Proposed name</th><th>Portal name</th><th>Line / family</th><th>Color family</th><th>Price group</th><th>Status</th></tr>`;
    for (const r of list) {
      const img = r.photoBuf ? `<img src="${await thumbB64(r.photoBuf, 168)}" width=84 height=84>` : `<div class=nophoto>no photo</div>`;
      const cls = r.held ? 'held' : r.hidden ? 'hid' : 'vis', pill = r.held ? '<span class="pill pk">held</span>' : r.hidden ? '<span class="pill ph">hidden</span>' : '<span class="pill pv">shown</span>';
      html += `<tr class=${cls}><td>${img}</td><td><b>${esc(r.code)}</b>${r.styleB ? `<br><small>+ B style ${esc(r.styleB.join(', '))}</small>` : ''}</td><td><b>${esc(r.name)}</b><br><small>${esc(r.nameBasis)}</small></td><td>${esc(r.portalName)}</td><td>${esc(lineName(r.line))}${r.family ? ` · ${esc(r.family)}` : ''}${r.collection ? `<br><small>${esc(r.collection.label)}</small>` : ''}</td><td>${esc(r.colorFamily)}${r.textureType ? `<br><small>${esc(r.textureType)}</small>` : ''}</td><td>${esc(groupText(r))}</td><td>${pill}<br><small>${esc(r.reasons.join('; '))}${r.notes.length ? `<br>${esc(r.notes.join('; '))}` : ''}</small></td></tr>`;
    }
    html += '</table></section>';
    void dreamB;
  }
  writeFileSync(join(OUT, 'contact-sheet.html'), html);

  // ---- side by side (d)
  let sb = `<!doctype html><meta charset=utf-8><title>Catalog photo vs site photo, ${TARGET}</title><style>${CSS}</style><h1>Catalog photo differs clearly from the site photo (${differs.length})</h1><p><small>Left = what the site shows now, right = the new catalog photo. Score = color shift (lightness counts half; catalogs print brighter or darker than a studio photo). Nothing was replaced; tell me which to replace.</small></p><table><tr><th>Code</th><th>Site photo | Catalog photo</th><th>Color</th><th>Score</th></tr>`;
  for (const d of differs) {
    const s = target.swatches.find((x) => x.id === d.swatchId);
    sb += `<tr><td><b>${esc(d.code)}</b><br><small>${esc(lineName(d.line === 'drapery' ? 'drapery' : d.line))}${d.hidden ? ' · HIDDEN' : ''}</small></td><td><div class=pair><div><img src="${await thumbB64(await siteBytes(s), 300)}" style="width:150px;height:150px">site</div><div><img src="${await thumbB64(await photoBytes(d.photo), 300)}" style="width:150px;height:150px">catalog</div></div></td><td>${esc(d.name)}</td><td>${d.score}<br><small>lightness ${d.dL > 0 ? '+' : ''}${d.dL}, hue/chroma ${d.dChroma}</small></td></tr>`;
  }
  writeFileSync(join(OUT, 'side-by-side.html'), sb + '</table>');

  // ---- typos (with the photos, so a wrong guess is easy to see)
  let ty = `<!doctype html><meta charset=utf-8><title>Typo candidates, ${TARGET}</title><style>${CSS}</style><h1>Codes that look like supplier typos (${buckets.typos.length}): not added</h1><table><tr><th>Portal code</th><th>Catalog photo of it</th><th>Portal name</th><th>Looks like</th><th>Why</th></tr>`;
  for (const t of buckets.typos) {
    const p = t.photoBuf ? `<img src="${await thumbB64(t.photoBuf, 168)}">` : '<div class=nophoto>no photo</div>';
    ty += `<tr><td><b>${esc(t.e.code)}</b><br><small>${esc(t.e.alsoOffered.join(', '))}</small></td><td>${p}</td><td>${esc(t.e.portalName)}</td><td>${t.cands.map((c) => `${c.code ? `<b>${esc(c.code)}</b> ${esc(c.name || '')} <small>(${esc(c.where)})</small>` : '(no match)'}`).join('<br>')}</td><td>${t.cands.map((c) => esc(c.kind + (c.verdict ? ' — ' + c.verdict : ''))).join('<br>')}<br><small>${esc(t.e.photoNote || '')}</small></td></tr>`;
  }
  writeFileSync(join(OUT, 'typos.html'), ty + '</table>');

  // ---- screenshots (normal size) of each sheet, if a browser is available
  try {
    const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').catch(() => import('playwright'));
    const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
    for (const l of LINE_ORDER) { await pg.goto(`file://${join(OUT, 'contact-sheet.html')}`); const el = pg.locator(`#sec-${l}`); if (await el.count()) { await pg.waitForTimeout(200); await el.screenshot({ path: join(OUT, `contact-sheet-${l}.jpg`), type: 'jpeg', quality: 72 }); } }
    for (const f of ['side-by-side', 'typos']) { await pg.goto(`file://${join(OUT, f + '.html')}`); await pg.waitForTimeout(300); await pg.screenshot({ path: join(OUT, `${f}.jpg`), type: 'jpeg', quality: 72, fullPage: true }); }
    await b.close();
  } catch (e) { console.warn(`(no screenshots of the sheets: ${e.message})`); }
}
