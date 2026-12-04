// Step 3 + screenshots of the Dec 2026 supplier update, against the STAGING preview (node scripts/supplier-update/preview-check.mjs; preview on BASE_URL, default :4175, built for staging).
//  - one product page per line with a new color showing in the picker, desktop 1440 and phone 390, normal size
//  - one new color per line (and the three renamed ones) added to the cart, the order sent with /api/quote intercepted (no email goes out), the captured order then run through the
//    server's own catalog lookup (api/quote.js withCatalog, pointed at STAGING) to check that the order email lists the right supplier code for each color.
// Nothing is written: the browser only reads; the order is never really sent.
import { mkdirSync } from 'node:fs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs');
const { withCatalog } = await import('../../api/quote.js');
const BASE = process.env.BASE_URL || 'http://localhost:4175', OUT = process.argv[2] || 'docs/supplier-update-2026-12/screens'; mkdirSync(OUT, { recursive: true });
const env = { SUPABASE_URL: process.env.STAGING_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY: process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY };
// [path, supplier code in the picker, what the email must list, family card to click first (roller / cellular)]
const TARGETS = [
  ['roller', 'YS180001', 'YS180001', 'Solar'], ['roller', 'YB050002', 'YB050002', 'Blackout'], ['roller', 'WSS010101', 'WSS010101', 'Screen view'], ['zebra', 'TZB211', 'TZB211'], ['shangri-la', 'BF25051', 'BF25051'], ['cellular', 'YHC38L008', 'YHC38L008'],
  ['roller', 'YS19005', 'YS19005', 'Solar'], ['roller', 'YSSL1-507', 'YSSL1-507', 'Screen view'], ['cellular', 'YHC38SL11', 'YHC38SL11'],
];
const results = []; const check = (n, ok, d = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? `\n      ${d}` : ''}`); };
const browser = await chromium.launch();
let sent = null;
for (const [tag, vp] of [['desktop', { width: 1440, height: 1000 }], ['phone', { width: 390, height: 844 }]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, ...(tag === 'phone' ? { isMobile: true, hasTouch: true } : {}) });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.route('**/api/quote', async (route) => { sent = JSON.parse(route.request().postData()); await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) }); });
  const shotLines = new Set();
  for (const [line, code, , fam] of TARGETS) {
    await page.goto(`${BASE}/products/${line}`); await page.locator('.s2-sw').first().waitFor();
    if (fam) { await page.locator('.s2-card').filter({ has: page.locator('.s2-card-name', { hasText: new RegExp(`^${fam}$`) }) }).first().click(); await page.waitForTimeout(500); }
    const search = page.locator('.s2-search'); await search.fill(code);
    let n = await page.locator('.s2-sw').count();
    if (n === 0) { check(`${tag} ${line}: ${code} shows in the picker`, false, 'no swatch matches the code'); continue; }
    await page.locator('.s2-sw').first().click(); await page.waitForTimeout(400);
    if (!shotLines.has(line)) { shotLines.add(line); await page.locator('.s2-swgrid').scrollIntoViewIfNeeded(); await page.waitForTimeout(600); await page.screenshot({ path: `${OUT}/${tag}-${line}-${code}.png` }); }
    await page.locator('#s2-w').fill('40'); await page.locator('#s2-h').fill('60');
    await page.waitForFunction(() => !document.querySelector('.s2-add-btn').disabled).catch(() => {});
    const price = await page.locator('.s2-estimate-price').first().innerText().catch(() => '');
    if (await page.locator('.s2-add-btn').isDisabled()) { check(`${tag} ${line} ${code}: can be added to the cart`, false, `Add is disabled (${price})`); continue; }
    await page.locator('.s2-add-btn').click(); await page.locator('.s2-added-card').waitFor();
    check(`${tag} ${line} ${code}: found in the picker and added to the cart`, true, `estimate ${price.replace(/\s+/g, ' ')}`);
  }
  if (tag === 'phone') {
    await page.goto(`${BASE}/order?checkout=1`); await page.locator('#o-name').waitFor();
    await page.locator('#o-name').fill('Test Customer'); await page.locator('#o-email').fill('test@example.com'); await page.locator('#o-phone').fill('555 010 2030');
    await page.locator('#o-street').fill('1 Test Street'); await page.locator('#o-city').fill('Testville'); await page.locator('#o-state').fill('WI'); await page.locator('#o-zip').fill('53000');
    await page.getByRole('button', { name: 'Send my order' }).click(); await page.waitForTimeout(2500);
  }
  await ctx.close();
}
await browser.close();
if (!sent) { check('the order was captured', false); process.exit(1); }
const out = await withCatalog(sent.lines, env);
check('the server-side catalog lookup (STAGING) answered for every pick', out.source === 'catalog', out.source);
for (const [i, l] of out.lines.entries()) {
  const want = TARGETS.filter(([, , w]) => l.codes?.includes(w) || true)[i];
  const code = (l.codes || []).join(',');
  check(`order email, window ${i + 1}: lists supplier code ${want?.[2]}`, !!want && l.codes?.includes(want[2]) && new RegExp(want[2].replace(/[-.]/g, '\\$&')).test(l.internalDescription || ''), `codes: ${code} | ${String(l.internalDescription || '').replace(/\s+/g, ' ').slice(0, 160)}`);
}
console.log(`${results.filter(Boolean).length}/${results.length} passed`); process.exit(results.every(Boolean) ? 0 : 1);
