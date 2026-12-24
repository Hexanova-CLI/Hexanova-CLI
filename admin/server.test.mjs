import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { clean, createServer, setPassword, visitor } from './server.mjs';

const PASS = 'correct horse battery', ORIGIN = 'https://site.test', CA = '0x' + 'aB12'.repeat(10);
let data, server, base, clock = Date.now();
before(async () => {
  data = fs.mkdtempSync(path.join(os.tmpdir(), 'hx-admin-'));
  await setPassword(data, PASS, true);
  server = createServer({ data, origin: ORIGIN, now: () => clock });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/admin`;
});
after(() => { server.close(); server.closeAllConnections(); fs.rmSync(data, { recursive: true }); });

const post = (url, body, { cookie = '', ip = '1.1.1.1', ...headers } = {}) =>
  fetch(`${base}/api/${url}`, { method: 'POST', body: JSON.stringify(body), headers: { origin: ORIGIN, 'content-type': 'application/json', 'x-forwarded-for': ip, cookie, ...headers } });
const login = async (password = PASS) => (await post('login', { password })).headers.get('set-cookie').split(';')[0];
const published = () => JSON.parse(fs.readFileSync(path.join(data, 'public/site.json'), 'utf8'));

test('X accounts are normalised, other sites are refused', () => {
  for (const x of ['@hexa_nova', 'hexa_nova', 'https://x.com/hexa_nova', 'twitter.com/hexa_nova/', 'https://x.com/hexa_nova?s=21']) assert.equal(clean({ x }).xUrl, 'https://x.com/hexa_nova');
  for (const x of ['https://evil.com/hexa', 'javascript:alert(1)', 'https://x.com.evil.com/a', 'a b', 'x'.repeat(16), 'https://x.com/a/status/1']) assert.throws(() => clean({ x }), { field: 'x' });
});
test('contract addresses must be complete', () => {
  assert.equal(clean({ contractAddress: ` ${CA} ` }).contractAddress, CA);
  for (const contractAddress of ['0x123', CA + '0', CA.slice(2), '0x' + 'g'.repeat(40), '0x' + '0'.repeat(40), '<b>']) assert.throws(() => clean({ contractAddress }), { field: 'contractAddress' });
  assert.throws(() => clean({ launched: true }), { field: 'launched' });
});
test('starts with nothing published', () => assert.deepEqual(published(), { contractAddress: null, xUrl: null, launched: false, updatedAt: null }));
test('nothing can be read or changed without signing in', async () => {
  assert.equal((await fetch(`${base}/api/state`)).status, 401);
  assert.equal((await post('site', { contractAddress: CA })).status, 401);
  assert.equal((await post('site', { contractAddress: CA }, { cookie: 'hx_admin=guess' })).status, 401);
  assert.equal((await post('password', { current: PASS, next: 'another long password' })).status, 401);
  assert.equal(published().contractAddress, null);
});
test('publishes and clears', async () => {
  const cookie = await login();
  const r = await post('site', { contractAddress: CA, x: '@hexanova', launched: true }, { cookie });
  assert.equal(r.status, 200);
  assert.deepEqual({ ...published(), updatedAt: 0 }, { contractAddress: CA, xUrl: 'https://x.com/hexanova', launched: true, updatedAt: 0 });
  assert.equal((await (await post('check', { x: '@other' }, { cookie })).json()).xUrl, 'https://x.com/other');
  assert.equal(published().xUrl, 'https://x.com/hexanova', 'checking does not publish');
  const bad = await post('site', { contractAddress: '0x1' }, { cookie });
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).field, 'contractAddress');
  assert.equal(published().contractAddress, CA);
  await post('site', {}, { cookie });
  assert.equal(published().contractAddress, null);
});
test('requests from other websites are refused', async () => {
  const cookie = await login();
  assert.equal((await post('site', { contractAddress: CA }, { cookie, origin: 'https://evil.test' })).status, 403);
  assert.equal((await post('site', { contractAddress: CA }, { cookie, 'content-type': 'text/plain' })).status, 403);
});
test('the cookie is locked down and sign out ends the session', async () => {
  const r = await post('login', { password: PASS });
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/admin']) assert.match(r.headers.get('set-cookie'), new RegExp(flag));
  const cookie = r.headers.get('set-cookie').split(';')[0];
  await post('logout', {}, { cookie });
  assert.equal((await post('site', {}, { cookie })).status, 401);
});
test('a session ends after eight hours', async () => {
  const cookie = await login();
  clock += 8 * 3600_000 + 1;
  assert.equal((await post('site', {}, { cookie })).status, 401);
});
test('five wrong passwords lock that visitor only, for 15 minutes', async () => {
  const ip = '9.9.9.9';
  const codes = (await Promise.all(Array.from({ length: 5 }, () => post('login', { password: 'nope' }, { ip })))).map((r) => r.status);
  assert.deepEqual(codes, [401, 401, 401, 401, 401]);
  assert.equal((await post('login', { password: PASS }, { ip })).status, 429);
  assert.equal((await post('login', { password: PASS }, { ip: `5.5.5.5, ${ip}` })).status, 429, 'a made-up forwarded address does not help');
  assert.equal((await post('login', { password: PASS })).status, 200);
  clock += 15 * 60_000 + 1;
  assert.equal((await post('login', { password: PASS }, { ip })).status, 200);
  assert.equal(visitor('2001:db8:1:2:3::4'), visitor('2001:db8:1:2:ffff:1:1:1'));
});
test('changing the password ends other sessions and the temporary warning', async () => {
  const other = await login(), cookie = await login(), next = 'a brand new password';
  assert.equal((await post('password', { current: 'wrong', next }, { cookie })).status, 400);
  assert.equal((await post('password', { current: PASS, next: 'short' }, { cookie })).status, 400);
  assert.equal((await post('password', { current: PASS, next: PASS }, { cookie })).status, 400);
  const r = await post('password', { current: PASS, next }, { cookie });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).temporaryPassword, false);
  assert.equal((await post('site', {}, { cookie: other })).status, 401);
  assert.equal((await post('login', { password: PASS })).status, 401);
  assert.equal((await post('login', { password: next })).status, 200);
  assert.ok(!fs.readFileSync(path.join(data, 'auth.json'), 'utf8').includes(next));
});
test('odd requests get an answer, not a crash', async () => {
  assert.equal((await post('login', { password: 'x'.repeat(5000) })).status, 413);
  assert.equal((await fetch(`${base}/../../etc/passwd`)).status, 404);
  assert.equal((await fetch(`${base}/api/site`, { method: 'DELETE' })).status, 405);
  const page = await fetch(`${base}/`);
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-security-policy'), /default-src 'none'/);
});
