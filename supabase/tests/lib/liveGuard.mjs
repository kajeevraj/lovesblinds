// The write guard every test that talks to Supabase imports first:   import { guard } from './lib/liveGuard.mjs';
//
// The rule: a test may only change rows (and files, and users) that IT created in this run, and must delete them again.
// It must never edit, toggle or delete an existing row. The guard enforces that for every request a test makes, from Node (it wraps fetch)
// and from a browser page (guard.browser(context) puts a check in front of every write the page sends).
//
//  * Reads (GET / HEAD, and the read-only RPCs) are always fine.
//  * An insert (POST to a table, a user, a file) is fine; the id / key / path it returns is remembered as "owned".
//  * PATCH / DELETE of a row, user or file is only fine when the request names something owned (id=eq.<owned id>, a tag the test registered
//    with guard.own(tag), ...). Anything else stops the test with "LIVE GUARD: ..." (the request is not sent) and the run exits with an error.
//  * An unknown RPC is refused (it could write); a known write RPC needs an owned argument.
//  * Upserts (Prefer: resolution=merge-duplicates) are refused.
//  * A test that has to edit a SHARED row (a price, an option, a markup, a real color) wraps that part in guard.sharedRows('why', async () => {...}):
//    against the live project the part is skipped (with a SKIP line); against the staging project it runs.
//
// The LIVE project's storage egress is limited, so the guard also keeps tests away from its pictures (the swatch photos):
//  * a test must read pictures from the local copy (imageCache.mjs: .image-cache, filled by scripts/image-cache.mjs) or from staging, never from the live project;
//  * any request for a live storage URL (GET / HEAD of /storage/v1/object/public/..., from Node or from a browser page) fails the test with "LIVE GUARD: ...";
//  * the one exception: a read-only check of the LIVE project may fetch ONE image (LB_MAX_LIVE_IMAGES, default 1) to prove the pictures are publicly readable;
//  * the page requests are answered from the local copy, so a stale site build costs the test a failure, never the live project any egress;
//  * LB_IMAGE_MODE=measure only COUNTS such requests (and answers them locally): used to measure what a suite would have asked of the live project.
//
// Which project a test talks to: LB_TARGET=live (the default; the SUPABASE_* variables) or LB_TARGET=staging (see scripts/run-tests.mjs, which maps
// STAGING_SUPABASE_* onto SUPABASE_* for the child process and sets LB_TARGET). Against the live project the rules above are never relaxed.

import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { routeLiveImages, parseStorageUrl, liveHost, readCached, stagingFile, mimeOf } from './imageCache.mjs';

const TEST = basename(process.argv[1] || '', '.mjs');
let targets = { writes: [] };
try { targets = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'targets.json'), 'utf8')); } catch { /* no list: nothing is treated as a writer */ }
const IS_WRITER = targets.writes.includes(TEST);

// Which project this run talks to. Writing tests default to the STAGING project (STAGING_SUPABASE_* variables) and refuse to run on live unless
// LB_ALLOW_LIVE_OWN_ROWS=1 (the own-rows-only mode, still guarded). scripts/run-tests.mjs sets all of this; running a test file directly works the same way.
let TARGET = (process.env.LB_TARGET || '').toLowerCase();
const stagingReady = process.env.STAGING_SUPABASE_URL && process.env.STAGING_SUPABASE_ANON_KEY && process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY;
if (!TARGET) {
  if (IS_WRITER && stagingReady) {
    process.env.LB_LIVE_URL = process.env.LB_LIVE_URL || process.env.SUPABASE_URL || '';
    process.env.SUPABASE_URL = process.env.VITE_SUPABASE_URL = process.env.STAGING_SUPABASE_URL;
    process.env.VITE_SUPABASE_ANON_KEY = process.env.STAGING_SUPABASE_ANON_KEY;
    process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY;
    TARGET = 'staging'; process.env.LB_TARGET = 'staging';
    console.log(`[guard] ${TEST} writes: running it on the STAGING project`);
  } else TARGET = 'live';
}
if (IS_WRITER && TARGET === 'live' && process.env.LB_ALLOW_LIVE_OWN_ROWS !== '1') {
  console.error(`\nSTOP: ${TEST} writes to the database, so it runs on the staging project, not on live.\nSet up staging (docs/staging-setup.md), or, for an own-rows-only run on live under the write guard, set LB_ALLOW_LIVE_OWN_ROWS=1.\n`);
  process.exit(3);
}
const URL_ = process.env.SUPABASE_URL || '';
let HOST = ''; try { HOST = new URL(URL_).host; } catch { /* no Supabase configured: nothing to guard */ }
if (TARGET === 'staging') {
  let liveHost = ''; try { liveHost = new URL(process.env.LB_LIVE_URL || '').host; } catch { /* unknown */ }
  if (!HOST || (liveHost && HOST === liveHost)) { console.error('\nSTOP: this run is meant for the staging project but SUPABASE_URL is the live project.\n'); process.exit(3); }
}

// ---- the live project's pictures ------------------------------------------------------------------------------------------------------------------
const LIVE_HOST = liveHost();
const IMAGE_MODE = (process.env.LB_IMAGE_MODE || 'strict').toLowerCase();                       // strict | measure
const MAX_LIVE_IMAGES = IS_WRITER || TARGET === 'staging' ? 0 : Number(process.env.LB_MAX_LIVE_IMAGES ?? 1);
// Every request that is SENT to the live project (database, auth, storage, functions), counted by kind: Supabase's log ingestion has a free-plan limit too.
const liveStats = { requests: 0, byKind: {}, byPath: {} };
const kindOf = (pathname) => (pathname.startsWith('/rest/v1/rpc/') ? 'rpc' : pathname.startsWith('/rest/v1/') ? 'database' : pathname.startsWith('/auth/v1/') ? 'auth' : pathname.startsWith('/storage/v1/') ? 'storage' : pathname.startsWith('/functions/') ? 'functions' : 'other');
const countLive = (urlStr) => {
  try {
    const u = new URL(urlStr); if (!LIVE_HOST || u.host !== LIVE_HOST) return;
    liveStats.requests++; const k = kindOf(u.pathname); liveStats.byKind[k] = (liveStats.byKind[k] || 0) + 1;
    const key = u.pathname.replace(/\/[0-9a-f]{8}-[0-9a-f-]{27}/g, '/<id>').slice(0, 60); liveStats.byPath[key] = (liveStats.byPath[key] || 0) + 1;
  } catch { /* not a URL */ }
};
// Read-only answers of the live project (the catalog, options, prices: the RPCs on the read list below) are kept for the length of one run of scripts/run-tests.mjs
// (LB_LIVE_CACHE_DIR, which the runner creates fresh and empties every run), so 50 suites that ask for the same catalog send ONE request to live, not 50. Only successful
// answers of read-only RPCs are kept; a refusal, a write or anything else always goes to live. A CORS preflight for such a call is answered locally.
const LIVE_CACHE = process.env.LB_LIVE_CACHE_DIR || '';
liveStats.cachedAnswers = 0;
const liveCacheable = (method, urlStr) => {
  if (!LIVE_CACHE || !LIVE_HOST) return null;
  try { const u = new URL(urlStr); if (u.host !== LIVE_HOST || !u.pathname.startsWith('/rest/v1/rpc/')) return null; const fn = u.pathname.slice('/rest/v1/rpc/'.length); return READ_RPCS.has(fn) && /^(POST|GET|OPTIONS)$/i.test(String(method)) ? fn : null; } catch { return null; }
};
const liveCacheFile = (method, urlStr, body, headers) => {
  const h = (n) => String(headers[n] ?? headers[n.toLowerCase()] ?? '');
  return join(LIVE_CACHE, `${createHash('sha1').update([String(method).toUpperCase(), urlStr, body || '', h('apikey'), h('Authorization')].join('\n')).digest('hex')}.json`);
};
const readLiveCache = (file) => { try { return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null; } catch { return null; } };
const writeLiveCache = (file, status, headers, body) => { try { mkdirSync(LIVE_CACHE, { recursive: true }); writeFileSync(file, JSON.stringify({ status, headers, body: Buffer.from(body).toString('base64') })); } catch { /* the cache is best effort */ } };
const KEEP_HEADERS = ['content-type', 'content-range', 'access-control-allow-origin', 'access-control-expose-headers'];

const imageStats = { requests: 0, passedToLive: 0, answeredLocally: 0, mode: IMAGE_MODE, urls: [] };
const liveImageOf = (method, urlStr) => { if (!LIVE_HOST || !/^(GET|HEAD)$/i.test(String(method || 'GET'))) return null; const p = parseStorageUrl(urlStr); return p && p.host === LIVE_HOST ? p : null; };
async function localImage(p, method) {
  const buf = readCached(p.bucket, p.path) || await stagingFile(p.bucket, p.path);
  imageStats.answeredLocally++;
  return buf ? new Response(String(method).toUpperCase() === 'HEAD' ? null : buf, { status: 200, headers: { 'content-type': mimeOf(p.path) } }) : new Response('not in the local image copy', { status: 404 });
}

// RPCs that only read (prices, catalog, checks)
const READ_RPCS = new Set([
  'public_catalog', 'public_options', 'estimate_price', 'estimate_price_for_swatch', 'estimate_price_debug', 'estimate_price_debug_for_swatch',
  'hardware_estimate', 'hardware_parts', 'hardware_breakdown', 'drapery_estimate', 'drapery_parts', 'drapery_breakdown', 'zigbee_hub_price',
  'is_admin', 'color_name_mode', 'swatch_display_names', 'swatch_order_count', 'size_limits',
]);
// Internal price functions that tests call as an anonymous or non-admin user to check they are REFUSED. They only read, and price_import_apply is
// allowed only with a payload that changes nothing (empty grids, nothing to remove, no adders, no meta), so a hole in the database's permissions
// could not make the probe change a price.
const PROBE_RPCS = new Set(['price_for_swatch', 'swatch_placement', 'price_breakdown', 'price_single', 'roll_numbers']);
const emptyImport = (body) => { try { const j = JSON.parse(body || '{}'); const e = (v) => v == null || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length); return e(j.p_grids) && e(j.p_remove_keys) && e(j.p_adders) && e(j.p_meta); } catch { return false; } };
// RPCs that write: allowed only when the body names something this run owns
const WRITE_RPCS = new Set(['set_swatch_lines', 'rate_limit_hit']);

let relaxed = 0;                  // > 0 inside guard.sharedRows
const writes = [];                // every write that was allowed (so a run can say whether the test writes at all)
const owned = new Set();          // ids, keys, tags, user ids, file paths this run created (or registered)
const violations = [];

const isHex = (s) => typeof s === 'string' && s.length >= 4;
export const own = (...tokens) => { for (const t of tokens.flat()) if (isHex(t)) { owned.add(String(t)); if (process.env.LB_GUARD_DEBUG) console.log(`[guard] owns ${t}`); } };

const dec = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const mentionsOwned = (text) => { const d = dec(text); for (const t of owned) if (d.includes(t)) return true; return false; };

// what a created row tells us about itself
function learn(json) {
  const rows = Array.isArray(json) ? json : json && typeof json === 'object' ? [json] : [];
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue;
    for (const f of ['id', 'key']) if (isHex(r[f])) owned.add(String(r[f]));
    if (isHex(r.email) && /^zz|example\.com$/i.test(r.email)) owned.add(r.email);       // a test user or admin it just made
  }
}

const report = (msg) => {
  const m = `LIVE GUARD: ${msg}`;
  violations.push(m);
  process.exitCode = 1;
  console.error(`\n${m}\n`);
  return new Error(m);
};

// ---- the policy: returns null when allowed, or the reason it is refused ----------------------------------------------------------------------------
function judge(method, urlStr, bodyText, headers = {}) {
  if (relaxed) return null;                                          // inside guard.sharedRows (staging only)
  let u; try { u = new URL(urlStr); } catch { return null; }
  method = String(method || 'GET').toUpperCase();
  if (u.host !== HOST) {
    // another Supabase project (a site built for live while the test targets staging, or the other way round): reading is fine, writing never
    if (u.host.endsWith('.supabase.co') && !/^(GET|HEAD|OPTIONS)$/.test(method) && !/^\/auth\/v1\/(token|logout|user)/.test(u.pathname) && !/\/rpc\/(public_|estimate_|hardware_|drapery_|zigbee_|is_admin|color_name_mode|swatch_display_names|size_limits)/.test(u.pathname)) return `${method} ${u.pathname} goes to a different Supabase project (${u.host}) than the one this test targets (${HOST})`;
    return null;                                                    // not Supabase (the site's own /api, Google, ...)
  }
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return null;
  const path = u.pathname, q = `${u.pathname}${u.search}`;
  const prefer = String(headers.Prefer || headers.prefer || '');
  const body = bodyText || '';

  if (path.startsWith('/rest/v1/rpc/')) {
    const fn = path.slice('/rest/v1/rpc/'.length);
    if (READ_RPCS.has(fn) || PROBE_RPCS.has(fn)) return null;
    if (fn === 'price_import_apply') return emptyImport(body) ? null : 'price_import_apply with a payload that would change prices';
    if (WRITE_RPCS.has(fn)) return mentionsOwned(body) ? null : `the RPC ${fn} is called with something this test did not create (${body.slice(0, 80)})`;
    return `the RPC ${fn} is not on the read-only list and could write`;
  }
  if (path.startsWith('/rest/v1/')) {
    const table = path.slice('/rest/v1/'.length);
    if (method === 'POST') return /resolution=(merge|ignore)-duplicates/.test(prefer) ? `an upsert into ${table} could change an existing row` : null;
    if (method === 'PATCH' || method === 'DELETE' || method === 'PUT') {
      return mentionsOwned(u.search) ? null : `${method} ${table}${dec(u.search).slice(0, 120)} changes rows this test did not create`;
    }
    return null;
  }
  if (path.startsWith('/auth/v1/admin/users')) {
    if (method === 'POST' && path === '/auth/v1/admin/users') return null;       // a new test user
    return mentionsOwned(path) ? null : `${method} ${path} changes a user this test did not create`;
  }
  if (path.startsWith('/auth/v1/')) return null;                                  // sign-in, sign-out, token refresh: no data changes
  if (path.startsWith('/storage/v1/object/list/') || path.startsWith('/storage/v1/object/sign/') || path.startsWith('/storage/v1/object/info/')) return null;
  if (path.startsWith('/storage/v1/object/')) {
    if (method === 'POST' || method === 'PUT') {
      const p = dec(path.replace('/storage/v1/object/', ''));
      return mentionsOwned(p) ? null : (headers['x-upsert'] === 'true' ? `an upsert of the file ${p} could replace an existing file` : null);
    }
    if (method === 'DELETE') {
      let targets = [dec(path.replace('/storage/v1/object/', ''))];         // the path form: bucket/file
      try { const j = JSON.parse(body); if (Array.isArray(j.prefixes)) targets = j.prefixes.map((p) => `${targets[0]}/${p}`); } catch { /* the path form */ }
      const bad = targets.filter((t) => !t.slice(t.indexOf('/') + 1) || !t.includes('/') || !mentionsOwned(t));          // a whole bucket, or a file this test did not upload
      return bad.length ? `deleting files this test did not upload (${bad.slice(0, 2).join(', ')})` : null;
    }
  }
  return `${method} ${q.slice(0, 120)} is a write the guard does not know`;
}

const note = (method, urlStr) => { try { const u = new URL(urlStr); const m = String(method).toUpperCase(); if (u.host === HOST && !/^(GET|HEAD|OPTIONS)$/.test(m) && !/^\/auth\/v1\/(token|logout|user|verify|recover|otp)/.test(u.pathname) && !u.pathname.startsWith('/storage/v1/object/list/') && !/\/rpc\/(public_|estimate_|hardware_|drapery_|zigbee_|is_admin|swatch_display_names|size_limits)/.test(u.pathname)) writes.push(`${m} ${u.pathname}`); } catch { /* ignore */ } };

// ---- Node: wrap fetch -----------------------------------------------------------------------------------------------------------------------------
let installed = false;
function installFetch() {
  if (installed || !HOST) return; installed = true;
  const real = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url || String(input);
    const method = init.method || (typeof input === 'object' && input.method) || 'GET';
    const headers = Object.fromEntries(Object.entries(init.headers || {}).map(([k, v]) => [k, String(v)]));
    const body = typeof init.body === 'string' ? init.body : '';
    const pic = liveImageOf(method, url);
    if (pic) {
      imageStats.requests++; if (imageStats.urls.length < 5) imageStats.urls.push(`${pic.bucket}/${pic.path}`);
      if (IMAGE_MODE === 'measure') return localImage(pic, method);
      if (imageStats.passedToLive < MAX_LIVE_IMAGES) { imageStats.passedToLive++; countLive(url); return real(input, init); }          // the one picture a live read-only check may fetch
      const e = report(`${method} ${pic.bucket}/${pic.path} stopped: a test must not load pictures from the LIVE project (use the local copy: supabase/tests/lib/imageCache.mjs, node scripts/image-cache.mjs fill)`);
      throw e;
    }
    const why = judge(method, url, body, headers);
    if (why) throw report(`${method} ${new URL(url).pathname} stopped: ${why}`);
    note(method, url);
    const cacheFn = liveCacheable(method, url), cfile = cacheFn && String(method).toUpperCase() !== 'OPTIONS' ? liveCacheFile(method, url, body, headers) : null;
    if (cfile) { const hit = readLiveCache(cfile); if (hit) { liveStats.cachedAnswers++; return new Response(Buffer.from(hit.body, 'base64'), { status: hit.status, headers: hit.headers }); } }
    countLive(url);
    const res = await real(input, init);
    if (cfile && res.ok) { const buf = Buffer.from(await res.clone().arrayBuffer()); writeLiveCache(cfile, res.status, Object.fromEntries(KEEP_HEADERS.map((k) => [k, res.headers.get(k)]).filter(([, v]) => v)), buf); }
    try {
      const u = new URL(url);
      if (res.ok && u.host === HOST && String(method).toUpperCase() === 'POST' && (u.pathname.startsWith('/rest/v1/') && !u.pathname.startsWith('/rest/v1/rpc/') || u.pathname === '/auth/v1/admin/users')) {
        learn(await res.clone().json().catch(() => null));
      }
      if (res.ok && u.host === HOST && /^(POST|PUT)$/i.test(String(method)) && u.pathname.startsWith('/storage/v1/object/') && !/\/list\//.test(u.pathname)) own(dec(u.pathname.replace('/storage/v1/object/', '')));
    } catch { /* learning is best effort */ }
    return res;
  };
}

// ---- Browser: a check in front of every write the page sends -------------------------------------------------------------------------------------------
async function browser(target) {
  if (!HOST) return;
  await target.route((u) => u.host === HOST || u.host.endsWith('.supabase.co'), async (route) => {
    const r = route.request();
    const why = judge(r.method(), r.url(), r.postData() || '', r.headers());
    if (why) { report(`the page's ${r.method()} ${new URL(r.url()).pathname} was blocked: ${why}`); await route.abort('failed'); return; }
    note(r.method(), r.url());
    if (liveCacheable(r.method(), r.url())) {
      if (r.method() === 'OPTIONS') { liveStats.cachedAnswers++; await route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': r.headers()['access-control-request-headers'] || '*', 'access-control-max-age': '86400' } }); return; }
      const cfile = liveCacheFile(r.method(), r.url(), r.postData() || '', r.headers()), hit = readLiveCache(cfile);
      if (hit) { liveStats.cachedAnswers++; await route.fulfill({ status: hit.status, headers: hit.headers, body: Buffer.from(hit.body, 'base64') }); return; }
      countLive(r.url());
      const resp = await route.fetch(), buf = await resp.body();
      if (resp.ok()) writeLiveCache(cfile, resp.status(), Object.fromEntries(KEEP_HEADERS.map((k) => [k, resp.headers()[k]]).filter(([, v]) => v)), buf);
      await route.fulfill({ response: resp, body: buf }); return;
    }
    countLive(r.url());
    await route.fallback();
  });
  // pictures from the live project are answered from the local copy; a page that asks for one fails the test (a site built without VITE_IMAGE_BASE_URL)
  await routeLiveImages(target, async (info) => {
    imageStats.requests++; if (imageStats.urls.length < 5) imageStats.urls.push(`${info.bucket}/${info.path}`);
    imageStats.answeredLocally++;
    if (IMAGE_MODE !== 'measure') report(`the page requested ${info.bucket}/${info.path} from the LIVE project (the test site must read pictures from the local image server: build it with VITE_IMAGE_BASE_URL, scripts/run-tests.mjs does)`);
    return 'serve';
  });
  const ctx = typeof target.context === 'function' ? target.context() : target;
  ctx.on('response', async (res) => {
    try {
      const rq = res.request(), u = new URL(res.url());
      if (u.host !== HOST || rq.method() !== 'POST' || !res.ok()) return;
      if (u.pathname.startsWith('/rest/v1/') && !u.pathname.startsWith('/rest/v1/rpc/')) learn(await res.json().catch(() => null));
      if (/^\/storage\/v1\/object\//.test(u.pathname) && !/\/list\//.test(u.pathname)) own(dec(u.pathname.replace('/storage/v1/object/', '')));
    } catch { /* ignore */ }
  });
}

// Puts the check on every context / page a Playwright browser opens afterwards:   guard.wrapBrowser(browser)
function wrapBrowser(b) {
  const nc = b.newContext.bind(b), np = b.newPage.bind(b);
  b.__lbGuarded = true;
  b.newContext = async (...a) => { const c = await nc(...a); await browser(c); return c; };
  b.newPage = async (...a) => { const p = await np(...a); await browser(p.context()); return p; };
  return b;
}

// ---- shared rows ----------------------------------------------------------------------------------------------------------------------------------
// Runs fn only where editing a shared row cannot hurt (the staging project); against live it is skipped. Inside fn the ownership check is relaxed.
async function sharedRows(why, fn) {
  if (TARGET === 'live') { console.log(`SKIP  ${why} (edits rows that already exist; runs on the staging project only)`); return false; }
  relaxed++; try { await fn(); } finally { relaxed--; }
  return true;
}
export const guard = {
  target: TARGET, isLive: TARGET === 'live', host: HOST, test: TEST, isWriter: IS_WRITER,
  own, sharedRows, browser, wrapBrowser, violations, owned: () => [...owned], imageStats, liveStats,
  install: installFetch,
  judge,                                                       // for the guard's own tests
};

installFetch();
// a violation fails the run even if a test swallowed the error
process.on('exit', () => {
  if (violations.length && !process.exitCode) process.exitCode = 1;
  if (process.env.LB_GUARD_OUT) { try { writeFileSync(process.env.LB_GUARD_OUT, JSON.stringify({ writes: writes.length, sample: [...new Set(writes)].slice(0, 6), violations: violations.length, images: imageStats, live: liveStats })); } catch { /* ignore */ } }
});
