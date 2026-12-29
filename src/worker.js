/* API for the workout app. Everything else is a static file from /public. */
const KINDS = new Set(['ex', 'day', 'set', 'food', 'daily', 'pref']);
const YEAR = 365 * 864e5, WINDOW = 15 * 6e4, MAX_TRIES = 10, PAGE = 1000, MAX_CHANGES = 200;
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const json = (o, status = 200, headers = {}) => Response.json(o, { status, headers: { 'cache-control': 'no-store', ...headers } });

async function sign(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}
/* Both sides are signed first, so the comparison takes the same time whatever was typed. */
async function same(a, b, secret) {
  const [x, y] = await Promise.all([sign(secret, 'cmp' + a), sign(secret, 'cmp' + b)]);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}
async function signedIn(req, secret) {
  const [exp, mac] = (/(?:^|;\s*)workout=([^;]+)/.exec(req.headers.get('cookie') || '')?.[1] || '').split('.');
  return !!mac && +exp > Date.now() && same(mac, await sign(secret, 'session' + exp), secret);
}

async function login(req, env, url) {
  const ip = req.headers.get('cf-connecting-ip') || 'local', now = Date.now();
  const row = await env.DB.prepare('SELECT n, since FROM tries WHERE ip = ?').bind(ip).first();
  if (row && row.n >= MAX_TRIES && now - row.since < WINDOW) return json({ error: 'wait' }, 429);
  const { password } = await req.json();
  if (typeof password !== 'string' || !await same(password, env.APP_PASSWORD, env.APP_PASSWORD)) {
    await env.DB.prepare(`INSERT INTO tries (ip, n, since) VALUES (?1, 1, ?2) ON CONFLICT (ip) DO UPDATE SET
      n = CASE WHEN ?2 - since >= ${WINDOW} THEN 1 ELSE n + 1 END, since = CASE WHEN ?2 - since >= ${WINDOW} THEN ?2 ELSE since END`).bind(ip, now).run();
    return json({ error: 'password' }, 401);
  }
  if (row) await env.DB.prepare('DELETE FROM tries WHERE ip = ?').bind(ip).run();
  const exp = now + YEAR, value = `${exp}.${await sign(env.APP_PASSWORD, 'session' + exp)}`;
  return json({ ok: true }, 200, { 'set-cookie': cookie(value, YEAR / 1000, url) });
}
const cookie = (v, age, url) => `workout=${v}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Strict${url.protocol === 'https:' ? '; Secure' : ''}`;

const okDate = u => Number.isSafeInteger(u) && u > 0;
function clean(changes) {
  if (!Array.isArray(changes) || changes.length > MAX_CHANGES) return null;
  const late = Date.now() + 3e5, seen = new Map();
  for (const c of changes) {
    if (!c || !KINDS.has(c.kind) || typeof c.id !== 'string' || !/^[\w:.-]{1,64}$/.test(c.id) || !okDate(c.updated) || !c.data || typeof c.data !== 'object' || Array.isArray(c.data)) return null;
    const data = JSON.stringify(c.data); if (data.length > 8000) return null;
    seen.set(c.kind + '|' + c.id, { kind: c.kind, id: c.id, data, updated: Math.min(c.updated, late), deleted: c.deleted ? 1 : 0 });
  }
  return [...seen.values()];
}
async function sync(req, env) {
  const body = await req.json(), list = clean(body.changes ?? []), since = body.since ?? 0;
  if (!list || !Number.isSafeInteger(since) || since < 0) return json({ error: 'bad request' }, 400);
  const todo = [];
  /* The newest change of a row wins, whichever phone it came from. */
  if (list.length) todo.push(env.DB.prepare(`INSERT INTO records (kind, id, data, updated, deleted, rev)
    SELECT json_extract(value, '$.kind'), json_extract(value, '$.id'), json_extract(value, '$.data'), json_extract(value, '$.updated'), json_extract(value, '$.deleted'),
           (SELECT COALESCE(MAX(rev), 0) FROM records) + key + 1 FROM json_each(?1) WHERE true
    ON CONFLICT (kind, id) DO UPDATE SET data = excluded.data, updated = excluded.updated, deleted = excluded.deleted, rev = excluded.rev
    WHERE excluded.updated >= records.updated`).bind(JSON.stringify(list)));
  todo.push(env.DB.prepare(`SELECT kind, id, data, updated, deleted, rev FROM records WHERE rev > ? ORDER BY rev LIMIT ${PAGE}`).bind(since));
  const rows = (await env.DB.batch(todo)).at(-1).results;
  return json({ rows: rows.map(r => ({ ...r, data: JSON.parse(r.data) })), rev: rows.at(-1)?.rev ?? since, more: rows.length === PAGE });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), route = `${req.method} ${url.pathname}`;
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (!env.APP_PASSWORD || env.APP_PASSWORD.length < 8) return json({ error: 'setup' }, 503);
    if (req.method === 'POST' && !(req.headers.get('content-type') || '').startsWith('application/json')) return json({ error: 'bad request' }, 415);
    try {
      if (route === 'POST /api/login') return await login(req, env, url);
      if (route === 'POST /api/logout') return json({ ok: true }, 200, { 'set-cookie': cookie('', 0, url) });
      if (!await signedIn(req, env.APP_PASSWORD)) return json({ error: 'login' }, 401);
      if (route === 'POST /api/sync') return await sync(req, env);
      return json({ error: 'not found' }, 404);
    } catch (e) {
      if (e instanceof SyntaxError) return json({ error: 'bad request' }, 400);
      console.error(e); return json({ error: 'server' }, 500);
    }
  }
};
