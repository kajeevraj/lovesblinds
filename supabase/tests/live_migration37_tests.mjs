// Tests of migration 37 (promo codes) on the STAGING project: who can see and change codes, and every rule of promo_evaluate().
// A temporary admin and customer are made and removed; test codes (names starting ZZM37) are removed at the end, except the one that was used (it is switched off). Exits 2 when migration 37 is not applied.
import { guard, own } from './lib/liveGuard.mjs';
void guard;
const URL_ = process.env.SUPABASE_URL, ANON = process.env.VITE_SUPABASE_ANON_KEY, SVC = process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = (k, b = k) => ({ apikey: k, Authorization: `Bearer ${b}`, 'Content-Type': 'application/json', Prefer: 'return=representation' });
const api = async (m, p, h, b) => { const r = await fetch(URL_ + p, { method: m, headers: h, body: b === undefined ? undefined : JSON.stringify(b) }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { status: r.status, body: j }; };
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `\n      ${detail}` : ''}`); };
const tag = `ZZM37${Date.now().toString(36).toUpperCase()}`; own(tag); const users = [], adminRows = []; let admin = null;
const mk = async (label) => {
  const email = `${tag.toLowerCase()}-${label}@example.com`, password = `Tmp-${crypto.randomUUID()}`;
  const cu = await api('POST', '/auth/v1/admin/users', H(SVC), { email, password, email_confirm: true }); users.push(cu.body.id); own(cu.body.id);
  const tok = await api('POST', '/auth/v1/token?grant_type=password', H(ANON), { email, password });
  return { id: cu.body.id, email, hdr: H(ANON, tok.body.access_token) };
};
const ev = async (code, email, amounts) => (await api('POST', '/rest/v1/rpc/promo_evaluate', H(SVC), { p_code: code, p_email_hash: email, p_amounts: amounts })).body;
const codes = [];
try {
  const probe = await api('GET', '/rest/v1/promo_codes?select=id&limit=1', H(SVC));
  if (probe.status >= 400) { console.log('Migration 37 is not applied yet. Paste supabase/migrations/20261208000037_promo_codes.sql into the Supabase SQL Editor, then run this again.'); process.exit(2); }
  admin = await mk('admin'); const plain = await mk('plain');
  adminRows.push((await api('POST', '/rest/v1/admins', H(SVC), { email: admin.email, user_id: admin.id })).body[0].id);
  const mkCode = async (suffix, o) => { const r = await api('POST', '/rest/v1/promo_codes', admin.hdr, { code: `${tag}${suffix}`, kind: 'percent', value: 10, ...o }); if (r.status === 201) { codes.push(r.body[0].id); own(r.body[0].id); } return r; };

  check('a customer who is not an admin cannot make a code', (await api('POST', '/rest/v1/promo_codes', plain.hdr, { code: `${tag}X`, kind: 'percent', value: 10 })).status >= 400);
  check('signed-out visitors cannot read codes', (await api('GET', '/rest/v1/promo_codes?select=code', H(ANON))).status >= 400);
  const a = await mkCode('A', { value: 10 });
  check('an admin makes a code (stored upper case)', a.status === 201 && a.body[0].code === `${tag}A`);
  check('a code with a bad shape or 150% is refused', (await mkCode('B', { code: 'a b', value: 10 })).status >= 400 && (await mkCode('C', { value: 150 })).status >= 400);
  check('the same code twice is refused', (await mkCode('A', {})).status >= 400);
  check('customers cannot call promo_evaluate directly', (await api('POST', '/rest/v1/rpc/promo_evaluate', H(ANON), { p_code: `${tag}A`, p_email_hash: null, p_amounts: { roller: 100 } })).status >= 400);

  let r = await ev(`${tag}a`, null, { roller: 340, zebra: 85 });
  check('10% of 425 = 43 (rounded), code matching is not case sensitive', r.ok && r.discount === 43, JSON.stringify(r));
  await mkCode('D', { kind: 'amount', value: 50 }); r = await ev(`${tag}D`, null, { roller: 30 });
  check('$50 off a $30 order only takes $30', r.ok && r.discount === 30, JSON.stringify(r));
  await mkCode('E', { lines: ['zebra'] });
  r = await ev(`${tag}E`, null, { roller: 340, zebra: 85 }); check('a code for Zebra only counts the Zebra part: 10% of 85 = 9 (rounded)', r.ok && r.discount === 9, JSON.stringify(r));
  r = await ev(`${tag}E`, null, { roller: 340 }); check('...and is refused for a roller-only order (no_lines)', !r.ok && r.reason === 'no_lines');
  await mkCode('F', { min_order: 500 }); r = await ev(`${tag}F`, null, { roller: 400 });
  check('a minimum order is checked on the whole order', !r.ok && r.reason === 'min_order' && r.min_order === 500);
  await mkCode('G', { active: false }); check('a code that is turned off is refused', (await ev(`${tag}G`, null, { roller: 100 })).reason === 'off');
  await mkCode('H', { ends_at: new Date(Date.now() - 86400000).toISOString() }); check('an ended code is refused', (await ev(`${tag}H`, null, { roller: 100 })).reason === 'ended');
  await mkCode('I', { starts_at: new Date(Date.now() + 86400000).toISOString() }); check('a code that has not started is refused', (await ev(`${tag}I`, null, { roller: 100 })).reason === 'not_started');
  check('an unknown code is refused', (await ev(`${tag}NOPE`, null, { roller: 100 })).reason === 'unknown');
  check('the hub and by-email lines (amount null) never count', (await ev(`${tag}A`, null, { roller: null, zebra: 0 })).reason === 'no_lines');

  const j = await mkCode('J', { max_uses: 2, max_uses_per_customer: 1 }); const jid = j.body[0].id;
  const red = (hash) => api('POST', '/rest/v1/promo_redemptions', H(SVC), { code_id: jid, email_hash: hash, discount: 10 });
  check('a redemption can be recorded by the server', (await red('aaaa')).status === 201);
  check('the same customer cannot use a once-per-customer code again', (await ev(`${tag}J`, 'aaaa', { roller: 100 })).reason === 'already_used');
  check('another customer still can', (await ev(`${tag}J`, 'bbbb', { roller: 100 })).ok === true);
  await red('bbbb'); check('after max_uses the code is used up for everyone', (await ev(`${tag}J`, 'cccc', { roller: 100 })).reason === 'used_up');
  const adminReads = await api('GET', `/rest/v1/promo_redemptions?select=id&code_id=eq.${jid}`, admin.hdr);
  check('an admin can read redemptions; a customer cannot', adminReads.body.length === 2 && (await api('GET', '/rest/v1/promo_redemptions?select=id', plain.hdr)).status >= 400);
  const del = await api('DELETE', `/rest/v1/promo_codes?id=eq.${jid}`, admin.hdr);
  check('a code that was used cannot be deleted (turn it off instead)', del.status >= 400, `${del.status}`);

  await api('PATCH', `/rest/v1/promo_codes?id=eq.${jid}`, admin.hdr, { active: false });       // it cannot be deleted (the server may not delete redemptions), so it is switched off and left
  const col = await api('GET', '/rest/v1/sent_orders?select=promo_code,discount&limit=1', H(SVC));
  check('sent_orders has promo_code and discount', col.status === 200);
} catch (e) { console.log('TEST ERROR:', e.message.split('\n')[0]); results.push({ name: 'script ran to completion', ok: false }); }
finally {
  for (const id of codes) { await api('DELETE', `/rest/v1/promo_redemptions?code_id=eq.${id}`, H(SVC)).catch(() => {}); await api('DELETE', `/rest/v1/promo_codes?id=eq.${id}`, admin?.hdr || H(SVC)).catch(() => {}); }
  for (const id of adminRows) await api('DELETE', `/rest/v1/admins?id=eq.${id}`, H(SVC)).catch(() => {});
  for (const id of users) await api('DELETE', `/auth/v1/admin/users/${id}`, H(SVC)).catch(() => {});
}
const bad = results.filter((x) => !x.ok);
console.log(`\n${results.length - bad.length}/${results.length} passed${bad.length ? ` | FAILED: ${bad.map((b) => b.name).join('; ')}` : ''}`);
process.exit(bad.length ? 1 : 0);
