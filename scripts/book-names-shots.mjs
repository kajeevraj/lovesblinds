// Screenshots (normal size, desktop 1440 and phone 390) of the color-name switch on the STAGING project:
//   node scripts/book-names-shots.mjs [outDir]        (default docs/book-names-2026-12/screens)
// For one product page per line, with the switch on "Supplier book names" and on "Our names": the picker with a color picked, and the picker filtered to the whites (the lightest
// colors, where the swatch outline matters). Also the cart (order page) and the admin Settings switch. It builds the site for staging into dist-shots/, serves it on :4181,
// changes the one site setting on staging (and leaves it at "book"), and makes then removes one temporary admin user on staging. Live is never touched.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs');
const OUT = process.argv[2] || 'docs/book-names-2026-12/screens'; mkdirSync(OUT, { recursive: true });
const U = process.env.STAGING_SUPABASE_URL, ANON = process.env.STAGING_SUPABASE_ANON_KEY, SVC = process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY;
if (!U || !ANON || !SVC) { console.error('the STAGING_SUPABASE_* settings are needed'); process.exit(1); }
if (process.env.SUPABASE_URL && U === process.env.SUPABASE_URL) { console.error('STOP: the staging settings point at the live project.'); process.exit(1); }
const PORT = 4181, BASE = `http://localhost:${PORT}`, ref = new URL(U).host.split('.')[0];
const buildEnv = { ...process.env, VITE_SUPABASE_URL: U, VITE_SUPABASE_ANON_KEY: ANON, SUPABASE_URL: U, SUPABASE_SERVICE_ROLE_KEY: SVC };
delete buildEnv.VITE_IMAGE_BASE_URL;
console.log('building the site for staging ...');
const b = spawnSync('npx', ['vite', 'build', '--outDir', 'dist-shots'], { env: buildEnv, encoding: 'utf8' });
if (b.status !== 0) { console.error(b.stderr.slice(-600)); process.exit(1); }
const server = spawn('npx', ['vite', 'preview', '--outDir', 'dist-shots', '--port', String(PORT), '--strictPort'], { env: buildEnv, stdio: 'ignore' });
for (let i = 0; i < 40; i++) { try { await fetch(BASE); break; } catch { await new Promise((r) => setTimeout(r, 250)); } }

const svc = { apikey: SVC, Authorization: `Bearer ${SVC}`, 'Content-Type': 'application/json' };
const call = async (m, p, h, body) => { const r = await fetch(U + p, { method: m, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }); const t = await r.text(); try { return { status: r.status, body: JSON.parse(t) }; } catch { return { status: r.status, body: t }; } };
const setMode = (mode) => call('PATCH', '/rest/v1/site_settings?id=eq.color_names', { ...svc, Prefer: 'return=minimal' }, { value: mode });
const SCOPE = { roller: ['roller'], zebra: ['zebra'], 'shangri-la': ['shangri-la'], cellular: ['cellular'], roman: ['roman'], drapery: ['drapery', 'dream-curtains'] };
const FAMILY_CARD = { solar: 'Solar', 'screen-view': 'Screen view', blackout: 'Blackout' };
const catalog = async (scope) => (await call('POST', '/rest/v1/rpc/public_catalog', { apikey: ANON, 'Content-Type': 'application/json' }, { p_scope: scope })).body;

const picks = {}, whites = {};
for (const [line, scope] of Object.entries(SCOPE)) {
  const sw = (await catalog(scope)).flatMap((g) => g.swatches);
  const cand = sw.filter((s) => (line !== 'cellular' || s.family === 'light-filtering') && s.book_name && s.book_name !== s.display_name && !/\d/.test(s.book_name));
  picks[line] = cand.find((s) => !sw.some((o) => o.id !== s.id && (o.book_name === s.book_name || o.display_name === s.book_name))) || cand[0] || null;      // a name nothing else uses, else the first
  const w = sw.filter((s) => /white|ivory|cream|snow|pearl/i.test(`${s.display_name} ${s.book_name || ''}`));
  whites[line] = w.length ? w.map((s) => `${s.display_name}${s.book_name ? ` / ${s.book_name}` : ''}`).slice(0, 6) : [];
}
console.log('lightest colors found per line:', JSON.stringify(whites));

// a temporary admin on staging, for the Settings screenshot
const stamp = Date.now(), email = `zz-shots-${stamp}@example.com`, password = `Tmp-${crypto.randomUUID()}`;
const cu = await call('POST', '/auth/v1/admin/users', svc, { email, password, email_confirm: true });
const tok = await call('POST', '/auth/v1/token?grant_type=password', { apikey: ANON, 'Content-Type': 'application/json' }, { email, password });
const adminRow = await call('POST', '/rest/v1/admins', { ...svc, Prefer: 'return=representation' }, { email, user_id: cu.body.id });

const browser = await chromium.launch();
const shots = [];
try {
  for (const [tag, vp, mobile] of [['desktop', { width: 1440, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]]) {
    for (const mode of ['book', 'ours']) {
      await setMode(mode);
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
      const page = await ctx.newPage(); page.setDefaultTimeout(30000);
      const snap = async (name, locator) => { const f = `${OUT}/${tag}-${mode}-${name}.png`; await (locator || page).screenshot({ path: f }); shots.push(f); };
      for (const [line, s] of Object.entries(picks)) {
        if (!s) { console.log(`(${line}: no color with two different names, skipped)`); continue; }
        await page.goto(`${BASE}/products/${line}`); await page.locator('.s2-sw').first().waitFor();
        if (line === 'roller' && FAMILY_CARD[s.family]) { await page.locator('.s2-card').filter({ has: page.locator('.s2-card-name', { hasText: new RegExp(`^${FAMILY_CARD[s.family]}$`, 'i') }) }).first().click(); await page.waitForTimeout(500); }
        const code = s.styles?.length ? s.styles[0].code : s.supplier_code;
        if (await page.locator('.s2-search').count()) { await page.locator('.s2-search').fill(code); await page.waitForTimeout(300); }
        const tile = page.locator(`.s2-sw[aria-label*="${code}"]`).first();
        if (!(await tile.count())) { console.log(`(${line}: ${code} not found in the picker)`); continue; }
        await tile.click(); await page.waitForTimeout(500);
        await page.locator('.s2-color').first().scrollIntoViewIfNeeded(); await snap(line, page.locator('.s2-color').first());
        // the lightest colors: the picker filtered to the whites
        if (whites[line].length && await page.locator('.s2-search').count()) {
          await page.locator('.s2-search').fill('white'); await page.waitForTimeout(400);
          if (await page.locator('.s2-sw').count()) await snap(`${line}-whites`, page.locator('.s2-color').first());
        }
        if (['roller', 'zebra'].includes(line)) {                                         // put these two in the cart
          if (await page.locator('.s2-search').count()) { await page.locator('.s2-search').fill(code); await page.waitForTimeout(300); }
          await page.locator(`.s2-sw[aria-label*="${code}"]`).first().click();
          await page.locator('#s2-w').fill('40'); await page.locator('#s2-h').fill('60');
          await page.waitForFunction(() => !document.querySelector('.s2-add-btn').disabled).catch(() => {});
          if (!(await page.locator('.s2-add-btn').isDisabled())) { await page.locator('.s2-add-btn').click(); await page.locator('.s2-added-card').waitFor().catch(() => {}); }
        }
      }
      await page.goto(`${BASE}/order`); await page.waitForTimeout(1500); await snap('cart', page);
      await ctx.close();
      // admin Settings
      const actx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
      await actx.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } }, [`sb-${ref}-auth-token`, JSON.stringify(tok.body)]);
      const ap = await actx.newPage(); ap.setDefaultTimeout(30000);
      await ap.goto(`${BASE}/admin`); await ap.getByRole('heading', { name: 'Colors', exact: true }).waitFor();
      if (mobile) await ap.getByRole('button', { name: 'Menu' }).click();
      await ap.getByRole('button', { name: /^Settings/ }).click(); await ap.getByRole('heading', { name: 'Color names shown to customers' }).waitFor(); await ap.waitForTimeout(500);
      { const f = `${OUT}/${tag}-${mode}-admin-settings.png`; await ap.screenshot({ path: f }); shots.push(f); }
      if (mode === 'book') {                                                              // the Colors list with both names, and one white color's thumbnail row
        if (mobile) await ap.getByRole('button', { name: 'Menu' }).click();
        await ap.getByRole('button', { name: /^Colors/ }).click(); await ap.getByText(/of \d+ colors/).waitFor();
        await ap.getByLabel('Search name or code').fill('white'); await ap.waitForTimeout(500);
        { const f = `${OUT}/${tag}-admin-colors-list.png`; await ap.screenshot({ path: f }); shots.push(f); }
      }
      await actx.close();
    }
  }
} finally {
  await browser.close();
  await setMode('book');
  if (adminRow.body?.[0]?.id) await call('DELETE', `/rest/v1/admins?id=eq.${adminRow.body[0].id}`, svc);
  if (cu.body?.id) await call('DELETE', `/auth/v1/admin/users/${cu.body.id}`, svc);
  server.kill();
}
console.log(`${shots.length} screenshots in ${OUT}:\n${shots.map((s) => s.replace(`${OUT}/`, '')).join('\n')}`);
console.log('the switch on staging is back at "book"');
