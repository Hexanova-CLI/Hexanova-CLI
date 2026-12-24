// Admin panel for the official links on the website: contract address, X account, launch status.
// It writes one public file, DATA/public/site.json, which the web server hands out by itself,
// so visitors still see the right address when this process is down.
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const HOUR = 3600_000, SESSION = 8 * HOUR, LOCK = HOUR / 4, MAX_FAILS = 5, MIN_PASSWORD = 12;
const here = import.meta.dirname;
const FILES = {
  '/admin': ['public/index.html', 'text/html; charset=utf-8'],
  '/admin/app.js': ['public/app.js', 'text/javascript; charset=utf-8'],
  '/admin/style.css': ['public/style.css', 'text/css; charset=utf-8'],
  '/admin/icon.svg': ['../web/app/icon.svg', 'image/svg+xml'],
  '/admin/display.woff2': ['../web/app/fonts/dela-gothic-one.woff2', 'font/woff2'],
  '/admin/text-500.woff2': ['../web/app/fonts/m-plus-rounded-500.woff2', 'font/woff2'],
  '/admin/text-800.woff2': ['../web/app/fonts/m-plus-rounded-800.woff2', 'font/woff2'],
};
const HEADERS = {
  'cache-control': 'no-store',
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'x-robots-tag': 'noindex, nofollow',
  'referrer-policy': 'same-origin',
};

export class Invalid extends Error {
  constructor(field, message) { super(message); this.field = field; }
}

/** Turns what a person typed into the exact values the website shows, or says what is wrong. */
export function clean({ contractAddress, x, launched } = {}) {
  const ca = String(contractAddress ?? '').trim(), handle = String(x ?? '').trim();
  if (ca && !/^0x[0-9a-fA-F]{40}$/.test(ca)) throw new Invalid('contractAddress', 'A contract address is 0x followed by 40 characters, using only 0-9 and a-f.');
  if (/^0x0{40}$/.test(ca)) throw new Invalid('contractAddress', 'This is the empty zero address, not a contract.');
  const m = handle && /^(?:(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/|@)?([A-Za-z0-9_]{1,15})\/?(?:\?.*)?$/.exec(handle);
  if (handle && !m) throw new Invalid('x', 'Enter an X username such as @name, or a link such as https://x.com/name.');
  if (launched === true && !ca) throw new Invalid('launched', 'Add the contract address before marking the token as launched.');
  return { contractAddress: ca || null, xUrl: m ? `https://x.com/${m[1]}` : null, launched: launched === true };
}

const scrypt = (password, salt) => new Promise((ok, no) =>
  crypto.scrypt(password, salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 2 ** 26 }, (e, k) => (e ? no(e) : ok(k))));

function write(file, data, mode) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data) + '\n', { mode });
  fs.chmodSync(tmp, mode);
  fs.renameSync(tmp, file);
}
const read = (file, fallback) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return fallback; throw e; }
};
const authFile = (data) => path.join(data, 'auth.json');

export async function setPassword(data, password, temporary = false) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD || password.length > 200) throw new Invalid('next', `Use at least ${MIN_PASSWORD} characters.`);
  const salt = crypto.randomBytes(16);
  write(authFile(data), { salt: salt.toString('hex'), hash: (await scrypt(password, salt)).toString('hex'), temporary }, 0o600);
}
async function matches(data, password) {
  const a = read(authFile(data));
  if (!a) return false;
  return crypto.timingSafeEqual(await scrypt(String(password ?? '').slice(0, 200), Buffer.from(a.salt, 'hex')), Buffer.from(a.hash, 'hex'));
}

/** One lock per household: an IPv6 visitor can change the last half of the address freely. */
export const visitor = (ip) => (ip.includes(':') && !ip.includes('.') ? ip.split('::')[0].split(':').slice(0, 4).join(':') : ip);

export function createServer({ data, origin, now = Date.now }) {
  const site = path.join(data, 'public', 'site.json');
  if (!fs.existsSync(site)) write(site, { ...clean(), updatedAt: null }, 0o644);
  const sessions = new Map(), fails = new Map();
  let busy = 0, line = Promise.resolve();
  const id = (token) => crypto.createHash('sha256').update(token).digest('hex');
  const session = (req) => {
    const token = /(?:^|;\s*)hx_admin=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1];
    if (!token) return null;
    const key = id(token), end = sessions.get(key);
    if (end > now()) return key;
    sessions.delete(key);
    return null;
  };
  // Checks run one at a time: each takes memory and CPU, and guesses should stay slow.
  const check = async (req, password) => {
    const who = visitor(String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress).split(',').pop().trim());
    for (const [k, f] of fails) if (f.until <= now()) fails.delete(k);
    if (busy >= 8) return [503, 'Too many sign-ins at once. Try again in a moment.'];
    busy++;
    const turn = line.then(async () => {
      const f = fails.get(who) ?? { n: 0 };
      if (f.n >= MAX_FAILS) return [429, `Too many wrong passwords. Try again in ${Math.ceil((f.until - now()) / 60_000)} minutes.`];
      if (await matches(data, password)) { fails.delete(who); return null; }
      fails.set(who, { n: f.n + 1, until: now() + LOCK });
      return [401, 'Wrong password.'];
    }).finally(() => { busy--; });
    line = turn.catch(() => {});
    return turn;
  };
  const start = () => {
    for (const [k, end] of sessions) if (end <= now()) sessions.delete(k);
    const token = crypto.randomBytes(32).toString('base64url');
    sessions.set(id(token), now() + SESSION);
    return { 'set-cookie': `hx_admin=${token}; Path=/admin; Max-Age=${SESSION / 1000}; HttpOnly; Secure; SameSite=Strict` };
  };
  const state = () => ({ site: read(site), temporaryPassword: read(authFile(data))?.temporary === true });

  return http.createServer(async (req, res) => {
    const send = (code, body, extra = {}) => res.writeHead(code, { ...HEADERS, 'content-type': 'application/json', ...extra }).end(JSON.stringify(body));
    try {
      const { pathname } = new URL(req.url, 'http://x');
      if (req.method === 'GET' || req.method === 'HEAD') {
        const f = FILES[pathname.replace(/(.)\/$/, '$1')];
        if (f) {
          const page = fs.readFileSync(path.join(here, f[0]));
          return res.writeHead(200, { ...HEADERS, 'content-type': f[1] }).end(page);
        }
        if (pathname === '/admin/api/state') return session(req) ? send(200, state()) : send(401, { error: 'Sign in first.' });
        return send(404, { error: 'Not found.' });
      }
      if (req.method !== 'POST') return send(405, { error: 'Not allowed.' });
      if (req.headers.origin !== origin || !/^application\/json\b/.test(req.headers['content-type'] ?? '')) return send(403, { error: 'This request did not come from the admin page.' });
      let raw = '';
      for await (const part of req) if ((raw += part).length > 4096) return send(413, { error: 'Too much text.' }, { connection: 'close' });
      let body;
      try { body = JSON.parse(raw); } catch { body = null; }
      if (!body || typeof body !== 'object') return send(400, { error: 'The request could not be read.' });

      if (pathname === '/admin/api/login') {
        const bad = await check(req, body.password);
        return bad ? send(bad[0], { error: bad[1] }) : send(200, state(), start());
      }
      const me = session(req);
      if (!me) return send(401, { error: 'Your session ended. Sign in again.' });
      if (pathname === '/admin/api/logout') {
        sessions.delete(me);
        return send(200, {}, { 'set-cookie': 'hx_admin=; Path=/admin; Max-Age=0; HttpOnly; Secure; SameSite=Strict' });
      }
      if (pathname === '/admin/api/check') return send(200, clean(body));
      if (pathname === '/admin/api/site') {
        write(site, { ...clean(body), updatedAt: new Date(now()).toISOString() }, 0o644);
        return send(200, state());
      }
      if (pathname === '/admin/api/password') {
        const bad = await check(req, body.current);
        if (bad) return send(bad[0] === 401 ? 400 : bad[0], { error: bad[0] === 401 ? 'The current password is wrong.' : bad[1], field: 'current' });
        if (body.next === body.current) throw new Invalid('next', 'Choose a password that is different from the current one.');
        await setPassword(data, body.next);
        sessions.clear();
        return send(200, state(), start());
      }
      return send(404, { error: 'Not found.' });
    } catch (e) {
      if (e instanceof Invalid) return send(400, { error: e.message, field: e.field });
      console.error(e);
      if (res.headersSent) res.destroy();
      else send(500, { error: 'Something went wrong on the server. Nothing was changed.' });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const data = process.env.HEXANOVA_DATA ?? path.join(here, 'data');
  if (process.argv[2] === 'set-password') {
    // The password comes in on stdin, so it never shows up in the process list or shell history.
    await setPassword(data, fs.readFileSync(0, 'utf8').replace(/\r?\n$/, ''), process.argv.includes('--temporary'));
    console.log('Password saved.');
  } else {
    const port = Number(process.env.PORT ?? 8795);
    const origin = process.env.HEXANOVA_ORIGIN ?? `http://localhost:${port}`;
    createServer({ data, origin }).listen(port, '127.0.0.1', () => console.log(`Admin panel on ${origin}/admin`));
  }
}
