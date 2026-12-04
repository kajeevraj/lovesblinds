// Browser test of the color-name switch (migration 30: swatches.book_name + site_settings 'color_names' = 'book' | 'ours').
// For one product page per line, with the switch at BOTH positions: the picker (name, code beside it, search by either name), the selected color's name,
// the cart, a cart that was filled before the switch moved (it follows the switch), and the order email (the server's own catalog lookup, STAGING): the name the
// switch picks, always with the supplier code. Also: public_catalog() carries both names and display_name never changes; the switch changes the name only,
// never the color family or the order of the colors.
// Staging only (it edits the one site setting, inside guard.sharedRows, and puts it back). Needs a preview on BASE_URL (default http://localhost:4173) built for staging.
import { guard } from './lib/liveGuard.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs');
const { withCatalog } = await import('../../api/quote.js');
const BASE = process.env.BASE_URL || 'http://localhost:4173';
const URL_ = process.env.SUPABASE_URL, ANON = process.env.VITE_SUPABASE_ANON_KEY, SVC = process.env.SUPABASE_SERVICE_ROLE_KEY;
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `\n      ${detail}` : ''}`); };
const svc = { apikey: SVC, Authorization: `Bearer ${SVC}`, 'Content-Type': 'application/json' };
const SCOPE = { roller: ['roller'], zebra: ['zebra'], 'shangri-la': ['shangri-la'], cellular: ['cellular'], roman: ['roman'], drapery: ['drapery', 'dream-curtains'] };
const CART_LINES = ['roller', 'zebra', 'shangri-la', 'cellular'];                  // lines whose page adds to the cart in one go
const FAMILY_CARD = { solar: 'Solar', 'screen-view': 'Screen view', blackout: 'Blackout' };

const catalog = async (scope) => (await (await fetch(`${URL_}/rest/v1/rpc/public_catalog`, { method: 'POST', headers: { apikey: ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_scope: scope }) })).json());
const setMode = async (mode) => {
  await guard.sharedRows('the color-name switch: set it, check the site, put it back', async () => {
    const r = await fetch(`${URL_}/rest/v1/site_settings?id=eq.color_names`, { method: 'PATCH', headers: { ...svc, Prefer: 'return=representation' }, body: JSON.stringify({ value: mode }) });
    if (!r.ok || !(await r.json()).length) throw new Error(`could not set the switch to ${mode}: ${r.status}`);
  });
};
const readMode = async () => (await (await fetch(`${URL_}/rest/v1/site_settings?select=value&id=eq.color_names`, { headers: svc })).json())[0]?.value;

const original = await readMode();
if (!original) { console.log('FAIL  site_settings has no color_names row: is migration 30 on this project?'); process.exit(1); }
const browser = await chromium.launch(); guard.wrapBrowser(browser);
try {
  // ---- the data: both names in public_catalog, one color per line whose two names differ
  await setMode('book');
  const picks = {};
  for (const [line, scope] of Object.entries(SCOPE)) {
    const groups = await catalog(scope);
    const sw = groups.flatMap((g) => g.swatches.map((s) => ({ ...s, famOfGroup: g.family })));
    const both = sw.filter((s) => s.book_name && s.book_name !== s.display_name && !/\d/.test(s.book_name) && (line !== 'cellular' || s.family === 'light-filtering'));
    picks[line] = both.find((s) => !(sw.some((o) => o.id !== s.id && (o.display_name === s.book_name || o.book_name === s.book_name)))) || both[0] || null;   // prefer a name nothing else uses: the search then finds one color
    if (line === 'roller') check('public_catalog carries both names and the chosen name on every color', sw.length > 0 && sw.every((s) => 'book_name' in s && 'shown_name' in s && s.display_name), `${sw.length} roller colors`);
  }
  const rollerBook = await catalog(['roller']);
  await setMode('ours');
  const rollerOurs = await catalog(['roller']);
  const flat = (g) => g.flatMap((x) => x.swatches.map((s) => [x.id, s.id, s.color_family, s.display_name, s.shown_name]));
  const fb = flat(rollerBook), fo = flat(rollerOurs);
  check('switch = book: shown_name is the book name where there is one, else our name', fb.every(([, , , ours, shown], i) => rollerBook.flatMap((x) => x.swatches)[i].shown_name === (rollerBook.flatMap((x) => x.swatches)[i].book_name || ours)));
  check('switch = ours: shown_name is our name on every color', fo.every(([, , , ours, shown]) => shown === ours));
  check('the switch changes the name only: same colors, same order, same color families, same display names', JSON.stringify(fb.map((r) => r.slice(0, 4))) === JSON.stringify(fo.map((r) => r.slice(0, 4))));

  // ---- the pages
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    const T = (s) => `[${w}px] ${s}`;
    let sent = null;
    await page.route('**/api/quote', async (route) => { sent = JSON.parse(route.request().postData()); await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) }); });
    const openLine = async (line, s) => {
      await page.goto(`${BASE}/products/${line}`); await page.locator('.s2-sw').first().waitFor();
      const card = FAMILY_CARD[s.family];
      if (card && (line === 'roller')) { await page.locator('.s2-card').filter({ has: page.locator('.s2-card-name', { hasText: new RegExp(`^${card}$`, 'i') }) }).first().click(); await page.waitForTimeout(400); }
    };
    const pickByCode = async (s) => {
      const code = s.styles?.length ? s.styles[0].code : s.supplier_code;
      if (await page.locator('.s2-search').count()) { await page.locator('.s2-search').fill(code); await page.waitForTimeout(250); }
      const tile = page.locator(`.s2-sw[aria-label*="${code}"]`).first();
      await tile.waitFor({ timeout: 8000 }).catch(() => {});
      return (await tile.count()) ? tile : null;
    };
    for (const mode of ['book', 'ours']) {
      await setMode(mode);
      for (const [line, s] of Object.entries(picks)) {
        if (!s) { if (mode === 'book' && w === 1280) console.log(`SKIP  ${line}: no color with two different names on this project`); continue; }
        const want = mode === 'book' ? s.book_name : s.display_name, other = mode === 'book' ? s.display_name : s.book_name;
        await openLine(line, s);
        const tile = await pickByCode(s);
        if (!tile) { check(T(`${line}, switch=${mode}: the color ${s.supplier_code} is in the picker`), false, `no tile with that code on /products/${line}`); continue; }
        const label = (await tile.getAttribute('aria-label')) || '';
        check(T(`${line}, switch=${mode}: the picker names the color "${want}" with its code beside it`), label.startsWith(want) && label.includes(s.supplier_code.split('/')[0]) && !label.startsWith(other), label);
        await tile.click(); await page.waitForTimeout(300);
        check(T(`${line}, switch=${mode}: the selected color shows "${want}"`), (await page.locator('.s2-swprev-name').first().innerText()).trim() === want, (await page.locator('.s2-swprev-name').first().innerText()).trim());
        // search finds the color by either name
        await page.locator('.s2-search').fill(other.slice(0, Math.max(4, other.length - 1))); await page.waitForTimeout(250);
        check(T(`${line}, switch=${mode}: searching the other name finds the color too`), (await page.locator(`.s2-sw[aria-label*="${s.supplier_code.split('/')[0]}"]`).count()) >= 1);
      }
    }

    // ---- cart and order email: fill the cart under 'book', then move the switch
    await setMode('book');
    await page.goto(`${BASE}/`); await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch { /* ignore */ } });
    for (const line of CART_LINES) {
      const s = picks[line]; if (!s) continue;
      await openLine(line, s); const tile = await pickByCode(s);
      if (!tile) { check(T(`${line}: the color is in the picker (cart step)`), false); continue; }
      await tile.click(); await page.waitForTimeout(300);
      await page.locator('#s2-w').fill('40'); await page.locator('#s2-h').fill('60');
      await page.waitForFunction(() => !document.querySelector('.s2-add-btn').disabled).catch(() => {});
      if (await page.locator('.s2-add-btn').isDisabled()) { check(T(`${line}: can be added to the cart`), false); continue; }
      await page.locator('.s2-add-btn').click(); await page.locator('.s2-added-card').waitFor();
    }
    const cartOf = async () => { await page.goto(`${BASE}/order`); await page.waitForTimeout(1200); return (await page.locator('main').innerText()).replace(/\s+/g, ' '); };
    let text = await cartOf();
    for (const line of CART_LINES) { const s = picks[line]; if (!s) continue; check(T(`cart, switch=book: ${line} shows "${s.book_name}" with its code`), text.includes(s.book_name) && text.includes(s.supplier_code.split('/')[0]), ''); }
    await setMode('ours'); await page.reload(); await page.waitForTimeout(1500);
    text = await cartOf();
    for (const line of CART_LINES) { const s = picks[line]; if (!s) continue; check(T(`cart filled under "book", switch moved to ours: ${line} now shows "${s.display_name}"`), text.includes(s.display_name) && text.includes(s.supplier_code.split('/')[0])); }
    // the order email, under each position
    // the order is sent once (sending empties the cart); the server then looks the same order up under each switch position
    await setMode('ours'); sent = null;
    await page.goto(`${BASE}/order?checkout=1`); await page.locator('#o-name').waitFor();
      await page.locator('#o-name').fill('Test Customer'); await page.locator('#o-email').fill('test@example.com'); await page.locator('#o-phone').fill('555 010 2030');
      await page.locator('#o-street').fill('1 Test Street'); await page.locator('#o-city').fill('Testville'); await page.locator('#o-state').fill('WI'); await page.locator('#o-zip').fill('53000');
    await page.getByRole('button', { name: 'Send my order' }).click(); await page.waitForTimeout(2500);
    check(T('the order was captured'), !!sent);
    for (const mode of ['ours', 'book']) {
      await setMode(mode);
      if (!sent) continue;
      const out = await withCatalog(sent.lines, { SUPABASE_URL: URL_, SUPABASE_SERVICE_ROLE_KEY: SVC });
      check(T(`order email, switch=${mode}: the server's catalog lookup answered`), out.source === 'catalog', out.source);
      const body = out.lines.map((l) => `${l.description || ''} ${l.internalDescription || ''}`).join(' | ');
      for (const line of CART_LINES) {
        const s = picks[line]; if (!s) continue;
        const want = mode === 'book' ? s.book_name : s.display_name, other = mode === 'book' ? s.display_name : s.book_name;
        const code = s.supplier_code.split('/')[0];
        const desc = out.lines.find((l) => (l.codes || []).includes(code));
        check(T(`order email, switch=${mode}: ${line} lists "${want}" and the supplier code ${code}`), !!desc && desc.description.includes(want) && (desc.codes || []).includes(code) && (!other || other === want || !desc.description.includes(`${other} (`)), desc ? desc.description : body.slice(0, 200));
      }
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  try { await setMode(original); console.log(`(the switch is back at "${await readMode()}")`); } catch (e) { console.log(`COULD NOT put the switch back to "${original}": ${e.message}`); process.exitCode = 1; }
}
console.log(`${results.filter((r) => r.ok).length}/${results.length} passed${results.some((r) => !r.ok) ? ` | FAILED: ${results.filter((r) => !r.ok).map((r) => r.name).join('; ')}` : ''}`);
process.exit(results.every((r) => r.ok) ? 0 : 1);
