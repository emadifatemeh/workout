/* Everything is saved on the phone first, then sent to the server. The server (D1) keeps the real copy;
   the phone copy lets the app open and record sets without a connection. */
const rows = new Map(), key = (k, i) => k + '|' + i;
let db, since = 0, signed = false, busy = null, timer = 0;
export const state = { sync: 'idle', signed: false };
let onChange = () => {}, onStatus = () => {};

const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const finish = tx => new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); });

export async function open(change, status) {
  onChange = change; onStatus = status;
  const r = indexedDB.open('workout', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('rec', { keyPath: ['kind', 'id'] }); r.result.createObjectStore('meta'); };
  db = await req(r);
  const tx = db.transaction(['rec', 'meta']);
  const [all, s, g] = await Promise.all([req(tx.objectStore('rec').getAll()), req(tx.objectStore('meta').get('since')), req(tx.objectStore('meta').get('signed'))]);
  for (const x of all) rows.set(key(x.kind, x.id), x);
  since = s || 0; state.signed = signed = !!g;
  addEventListener('online', () => sync()); addEventListener('offline', () => status_('offline'));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
}
const status_ = s => { state.sync = s; onStatus(); };
export const waiting = () => { let n = 0; for (const r of rows.values()) if (r.dirty) n++; return n; };

export const get = (kind, id) => { const r = rows.get(key(kind, id)); return r && !r.deleted ? r.data : null; };
export const all = kind => { const out = []; for (const r of rows.values()) if (r.kind === kind && !r.deleted) out.push({ id: r.id, ...r.data }); return out; };

async function write(kind, id, data, deleted) {
  const old = rows.get(key(kind, id));
  const row = { kind, id, data, deleted: deleted ? 1 : 0, updated: Math.max(Date.now(), (old?.updated || 0) + 1), dirty: 1 };
  rows.set(key(kind, id), row); onChange();
  const tx = db.transaction('rec', 'readwrite'); tx.objectStore('rec').put(row); await finish(tx);
  clearTimeout(timer); timer = setTimeout(sync, 600);
}
export const put = (kind, id, data) => { const { id: _, ...d } = data; return write(kind, id, d, false); };
export const del = (kind, id) => write(kind, id, rows.get(key(kind, id))?.data || {}, true);
export const newId = () => Date.now().toString(36) + '-' + crypto.getRandomValues(new Uint32Array(1))[0].toString(36);

const post = (path, body) => fetch('/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });

export async function login(password) {
  let r; try { r = await post('login', { password }); } catch { return 'offline'; }
  if (!r.ok) return (await r.json().catch(() => ({}))).error || 'server';
  signed = state.signed = true; await meta('signed', true); await sync(); return '';
}
const meta = async (k, v) => { const tx = db.transaction('meta', 'readwrite'); tx.objectStore('meta').put(v, k); await finish(tx); };

export async function logout() {
  await post('logout', {});
  const tx = db.transaction(['rec', 'meta'], 'readwrite'); tx.objectStore('rec').clear(); tx.objectStore('meta').clear(); await finish(tx);
}

export function sync() { return busy ||= run().finally(() => { busy = null; }); }
async function run() {
  if (!signed) return;
  if (!navigator.onLine) return status_('offline');
  status_('busy');
  try {
    for (let more = true; more;) {
      const sent = []; for (const r of rows.values()) if (r.dirty && sent.push(r) === 200) break;
      const res = await post('sync', { since, changes: sent.map(({ kind, id, data, updated, deleted }) => ({ kind, id, data, updated, deleted })) });
      if (res.status === 401) { signed = state.signed = false; await meta('signed', false); status_('login'); return; }
      if (!res.ok) throw new Error('sync ' + res.status);
      const out = await res.json(), tx = db.transaction(['rec', 'meta'], 'readwrite'), rec = tx.objectStore('rec'); let changed = false;
      for (const r of sent) if (rows.get(key(r.kind, r.id)) === r) { r.dirty = 0; rec.put(r); }       // not edited again meanwhile
      for (const { rev, ...r } of out.rows) {
        const mine = rows.get(key(r.kind, r.id)); if (mine?.dirty) continue;
        if (!mine || mine.updated !== r.updated || mine.deleted !== r.deleted) changed = true;
        r.dirty = 0; rows.set(key(r.kind, r.id), r); rec.put(r);
      }
      since = out.rev; tx.objectStore('meta').put(since, 'since'); await finish(tx);
      if (changed) onChange();
      more = out.more || waiting() > 0;
    }
    status_('ok');
  } catch (e) { console.warn(e); status_(navigator.onLine ? 'error' : 'offline'); }
}
export const dump = () => [...rows.values()].filter(r => !r.deleted).map(({ kind, id, data }) => ({ kind, id, data }));
