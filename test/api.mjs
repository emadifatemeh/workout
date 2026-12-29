/* Runs against a local copy: npm run dev, then node test/api.mjs. It leaves its rows deleted. */
import assert from 'node:assert/strict';
const B = process.env.BASE || 'http://127.0.0.1:8788', PW = process.env.APP_PASSWORD || 'local-test-only';
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(B)) throw new Error('local only');
const post = (p, body, cookie = '', type = 'application/json') => fetch(B + '/api/' + p, { method: 'POST', headers: { 'content-type': type, cookie }, body: typeof body === 'string' ? body : JSON.stringify(body) });
let r = await fetch(B + '/'); assert.equal(r.status, 200); assert.match(r.headers.get('content-security-policy') || '', /default-src 'self'/);
assert.equal((await post('sync', { since: 0, changes: [] })).status, 401, 'no cookie');
assert.equal((await post('sync', { since: 0 }, 'workout=9999999999999.' + 'a'.repeat(64))).status, 401, 'made-up cookie');
assert.equal((await post('login', { password: 'wrong' })).status, 401);
r = await post('login', { password: PW }); assert.equal(r.status, 200); const set = r.headers.get('set-cookie'); assert.match(set, /HttpOnly; SameSite=Strict/); const c = set.split(';')[0];
const [e, m] = c.slice(8).split('.'); assert.equal((await post('sync', { since: 0 }, `workout=${+e + 1000}.${m}`)).status, 401, 'changed expiry');
const sync = async (since, changes) => { const x = await post('sync', { since, changes }, c); assert.equal(x.status, 200); return x.json(); };
const t = Date.now(), id = 'api-' + t, row = (updated, name, deleted = 0) => ({ kind: 'ex', id, data: { name }, updated, deleted });
let s = await sync(0, []); while (s.more) s = await sync(s.rev, []); const start = s.rev;
let a = await sync(start, [row(t, 'شنا'), { ...row(t, 'x'), id: id + 'b' }]); assert.equal(a.rows.length, 2); assert.equal(a.rows.find(x => x.id === id).data.name, 'شنا');
assert.ok(a.rows[1].rev > a.rows[0].rev); const seen = a.rev;
await sync(seen, [row(t - 5000, 'old phone')]); let b = await sync(start, []); assert.equal(b.rows.find(x => x.id === id).data.name, 'شنا', 'an older edit loses');
b = await sync(seen, [row(t + 5000, 'new')]); assert.equal(b.rows.length, 1); assert.equal(b.rows[0].data.name, 'new');
b = await sync(b.rev, []); assert.equal(b.rows.length, 0, 'nothing new');
await Promise.all([1, 2, 3, 4, 5, 6].map(k => sync(0, [{ ...row(t, 'p' + k), id: id + '-p' + k }]))); b = await sync(seen, []); assert.equal(new Set(b.rows.map(x => x.rev)).size, b.rows.length, 'every row has its own revision'); assert.equal(b.rows.filter(x => x.id.includes('-p')).length, 6);
const many = Array.from({ length: 200 }, (_, k) => ({ kind: 'set', id: `${id}-s${k}`, data: { d: '2026-01-01', ex: id, kg: 20, n: k, t: k }, updated: t, deleted: 0 })); const before = b.rev;
b = await sync(before, many); assert.equal(b.rows.length, 200); assert.deepEqual(b.rows.map(x => x.data.n), many.map(x => x.data.n), 'kept in order');
for (const bad of [{ since: -1 }, { since: 'x' }, { since: 0, changes: 'x' }, { since: 0, changes: [null] }, { since: 0, changes: [{ ...row(t, 'x'), kind: 'other' }] }, { since: 0, changes: [{ ...row(t, 'x'), id: '../x' }] }, { since: 0, changes: [{ ...row(t, 'y'.repeat(9000)) }] }, { since: 0, changes: Array(201).fill(row(t, 'x')) }, '{'])
  assert.equal((await post('sync', bad, c)).status, 400, JSON.stringify(bad).slice(0, 80));
assert.equal((await post('sync', { since: 0 }, c, 'text/plain')).status, 415); assert.equal((await fetch(B + '/api/sync', { headers: { cookie: c } })).status, 404);
const all = await sync(start, []); for (let k = 0; k < all.rows.length; k += 200) await sync(all.rev, all.rows.slice(k, k + 200).map(x => ({ kind: x.kind, id: x.id, data: {}, updated: x.updated + 1, deleted: 1 })));
b = await sync(start, []); assert.ok(b.rows.every(x => x.deleted === 1));
for (let k = 0; k < 10; k++) await post('login', { password: 'no' + k }); assert.equal((await post('login', { password: PW })).status, 429, 'locked after ten wrong tries');
console.log('api: all passed');
