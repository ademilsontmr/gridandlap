// The automatic updates: what the robot decides, what the build accepts and what the panel shows.
import test from 'node:test'; import assert from 'node:assert/strict'; import { run, slotOf, nextRun, ended, probe, CATS, RELEASE, calendar, MONTH_CAP } from '../monitor/src/core.js'; import { panel } from '../monitor/src/panel.js'; import monitor, { allowed } from '../monitor/src/index.js'; import { guard } from '../scripts/guard.mjs'; import { settle, chronicle } from '../scripts/finish.mjs';
const T = (s) => Date.parse(s); const RACE = T('2027-03-14T15:00:00Z'); const CAL = calendar(2027); const SHA = 'a'.repeat(40);
function world({ tag = 'v2', sha = SHA, next = [['Bahrain 2027', RACE]], built = '2027-03-10T00:00:00Z', hook = 200, down = false } = {}) {
  const store = {}, calls = []; const w = { calls, tag, built, hook, store, writes: 0, kv: { get: async (k) => (store[k] ? JSON.parse(store[k]) : null), put: async (k, v) => { w.writes++; store[k] = v; } } };
  w.fetcher = async (u, o = {}) => { calls.push(`${o.method ?? 'GET'} ${u.split('?')[0]}`); if (u.includes('status.json')) return down ? new Response('', { status: 500 }) : Response.json({ built: w.built, sources: { [RELEASE]: 'v2', [CAL]: SHA.slice(0, 12) }, next, review: [], cats: {}, pages: { changed: 3 } });
    if (u === RELEASE) return new Response(null, { status: 302, headers: { location: `https://github.com/x/releases/tag/${w.tag}` } }); if (u === CAL) return new Response(`<id>tag:Grit::Commit/${sha}</id>`); if (u === 'https://hook') return new Response('', { status: w.hook }); return new Response('', { status: 404 }); };
  w.go = (t, x = {}) => run({ kv: w.kv, site: 'https://s', data: 'https://d', hook: 'https://hook', t: T(t), fetcher: w.fetcher, ...x }); w.hooks = () => calls.filter((c) => c === 'POST https://hook').length; return w;
}
test('two cycles a day in Brasilia, and extra checks only after a race', () => {
  assert.deepEqual([9, 21, 12].map((h) => slotOf(Date.UTC(2027, 2, 1, h, 40))), [true, true, false]); assert.equal(slotOf(Date.UTC(2027, 2, 1, 9, 30)), false);
  assert.deepEqual(ended([['x', RACE]], RACE + 2 * 36e5), []); assert.deepEqual(ended([['x', RACE]], RACE + 4 * 36e5), ['x']); assert.deepEqual(ended([['x', RACE]], RACE + 40 * 36e5), []);
  assert.equal(new Date(nextRun(T('2027-03-14T15:05:00Z'), [['x', RACE]])).toISOString(), '2027-03-14T18:10:00.000Z');
});
test('an update is asked for once, only when a source changed', async () => {
  const quiet = world(); assert.equal((await quiet.go('2027-03-01T09:40:00Z')).log.action, 'Nada novo'); assert.equal(quiet.hooks(), 0); const n = quiet.calls.length; await quiet.go('2027-03-01T10:00:00Z'); assert.equal(quiet.calls.length, n + 1); assert.equal(quiet.writes, 1);
  const w = world({ tag: 'v3' }); await w.go('2027-03-14T17:00:00Z'); assert.equal(w.hooks(), 0); await w.go('2027-03-14T18:10:00Z'); assert.equal(w.hooks(), 1); await w.go('2027-03-14T18:20:00Z'); assert.equal(w.hooks(), 1);
  w.built = '2027-03-14T18:12:00Z'; await w.go('2027-03-14T18:30:00Z'); const S = JSON.parse(w.store.state); assert.equal(S.pending, null); assert.equal(S.runs[0].result, 'ok'); assert.equal(S.runs[0].pages, 3);
  const c = world({ sha: 'b'.repeat(40) }); await c.go('2027-02-01T21:40:00Z'); assert.equal(c.hooks(), 1); assert.match(JSON.parse(c.store.state).runs[0].changed[0], /calendário de 2027/);
});
test('failures are recorded, repeated ones pause the race checks, and the month has a limit', async () => {
  const w = world({ tag: 'v3' }); await w.go('2027-03-14T18:10:00Z'); await w.go('2027-03-14T18:40:00Z'); assert.equal(JSON.parse(w.store.state).fails, 1); assert.equal(w.hooks(), 2); await w.go('2027-03-14T19:10:00Z'); assert.equal(w.hooks(), 2); await w.go('2027-03-14T21:40:00Z'); assert.equal(w.hooks(), 3);
  const full = world({ tag: 'v3' }); full.store.state = JSON.stringify({ runs: [], pending: null, month: '2027-03', builds: MONTH_CAP }); assert.match((await full.go('2027-03-01T09:40:00Z')).log.action, /Limite/); assert.equal(full.hooks(), 0);
  assert.match((await world({ down: true }).go('2027-03-01T09:40:00Z')).log.action, /não respondeu/); assert.match((await world({ tag: 'v3' }).go('2027-03-01T09:40:00Z', { hook: undefined })).log.errors[0], /DEPLOY_HOOK_URL/);
  await assert.rejects(probe(RELEASE, async () => new Response('', { status: 429 })), /429/); assert.equal(await probe(CAL, async () => new Response('', { status: 404 })), null);
});
test('search engines are told only when the domain itself serves the key', async () => {
  const w = world(); const sent = []; let ready = false; const base = w.fetcher; const fetcher = async (u, o) => (u === 'https://s/k.txt' ? new Response(ready ? 'k' : '', { status: ready ? 200 : 404 }) : u.includes('pages.json') ? Response.json({ '/': ['h', w.built], '/a/': ['h', '2020-01-01T00:00:00Z'], '/404.html': ['h', w.built] }) : /indexnow/.test(u) ? (sent.push(JSON.parse(o.body)), new Response('', { status: 200 })) : base(u, o));
  await w.go('2027-03-10T10:00:00Z', { key: 'k', fetcher }); assert.equal(sent.length, 0); ready = true; await w.go('2027-03-10T10:10:00Z', { key: 'k', fetcher }); assert.deepEqual(sent[0].urlList, ['https://s/', 'https://s/a/']); await w.go('2027-03-10T10:20:00Z', { key: 'k', fetcher }); assert.equal(sent.length, 1);
});
test('the build lists what changed and stops when the data cannot be right', () => {
  const old = { release: 'v2026.9.0', season: 2026, names: { a: 'Ana', b: 'Bo' }, races: { 1: ['X 2026', 'Ana', 'h1', '2026-03-08'] }, calendar: { 2: ['Y 2026', '2026-03-15 07:00', 'c'], 3: ['Z 2026', '2026-04-01', 'c'] }, points: { drivers: { a: 25 }, teams: {} }, drivers: { a: '1' }, teams: {}, circuits: {} };
  const now = structuredClone(old); now.release = 'v2026.10.0'; now.races[2] = ['Y 2026', 'Bo', 'h2', '2026-03-15']; delete now.calendar[2]; now.calendar[3][1] = '2026-04-02'; now.points.drivers = { a: 25, b: 25 }; now.drivers.b = '2';
  const g = guard(now, old); assert.deepEqual(g.changes.map((c) => c[1]), ['Y 2026: vitória de Bo', 'Z 2026: de 01/04/2026 para 02/04/2026', 'Bo: de 0 para 25 pontos', 'Bo: novo no site']); assert.deepEqual(g.cats.results, [2, 1]); assert.equal(g.review.length, 0); assert.equal(guard(old, null).changes.length, 0);
  assert.throws(() => guard(old, now), /older/); const gone = structuredClone(now); delete gone.races[1]; assert.throws(() => guard(gone, old), /disappeared/); const swap = structuredClone(old); swap.races[1] = ['X 2026', 'Bo', 'h9', '2026-03-08']; assert.equal(guard(swap, old, [], '2026-12-01T00:00:00Z').review.length, 1);
});
test('only pages whose content changed get a new date', () => {
  const page = (x, foot = '') => `<title>T</title><style>${foot}</style><script type="application/ld+json">{"dateModified":"2026-12-06"}</script><main><a href="/x/">${x}</a></main><footer>${foot}</footer>`; const a = '2026-12-07T00:00:00Z', b = '2026-12-09T00:00:00Z'; const one = settle(page('1'), a, null, '2026-12-06'); assert.equal(one.html, page('1'));
  const same = settle(page('1', 'new footer'), b, one.entry, '2026-12-06'); assert.equal(same.changed, false); assert.match(same.html, /"2026-12-07"/); const other = settle(page('2'), b, one.entry, '2026-12-06'); assert.equal(other.changed, true); assert.match(other.html, /"2026-12-09"/); assert.equal(settle(page('2'), b, one.entry, '2026-12-08').html, page('2'));
  const h = chronicle({ prev: { sha: 'x', events: [] }, old: { '/': 1 }, changed: ['/', '/news/a/b/', '/404.html'], titles: { '/': 'H' }, now: b, cats: { results: [2, 1] }, sha: 'x' }); assert.deepEqual(h.events.map((x) => [x.why, x.n, x.by]), [['Artigo novo', 1, 'robot'], ['Dados novos: resultados (1)', 1, 'robot']]);
});
test('the panel needs the password, shows alerts and escapes what it prints', async () => {
  const env = { ADMIN_PASSWORD: 'x'.repeat(12), SITE: 'https://s', DATA: 'https://d', KV: { get: async () => null } }; const ask = (h, e = env, p = '/', o = {}) => monitor.fetch(new Request(`https://m${p}`, { ...o, headers: { ...h, ...o.headers } }), e); const good = { authorization: `Basic ${btoa(`u:${env.ADMIN_PASSWORD}`)}` };
  assert.equal((await ask({})).status, 401); assert.equal((await ask(good, { ...env, ADMIN_PASSWORD: '' })).status, 503); assert.equal(await allowed(new Request('https://m', { headers: { authorization: `Basic ${btoa('u:wrong')}` } }), env.ADMIN_PASSWORD), false); assert.equal((await ask(good, env, '/run', { method: 'POST', headers: { origin: 'https://evil' } })).status, 403);
  const t = T('2026-12-24T18:00:00Z'); const status = { built: '2026-12-24T17:00:00Z', next: [], review: [], changes: [['results', '<b>x']], cats: {}, sources: { [RELEASE]: 'v2' } }; const S = { runs: [{ t: t - 6e5, kind: 'ciclo', sources: 2, changed: [], errors: [], action: 'Nada novo' }], builds: 3, month: '2026-12', pending: null }; const ok = panel({ S, status, history: { events: [{ t: status.built, new: false, why: '<i>w', n: 50, pages: [['/a/', 'A']] }] }, t, ready: true });
  assert.match(ok, /Tudo em dia/); assert.match(ok, /e mais 49/); assert.ok(!ok.includes('<i>w') && !ok.includes('<b>x') && !/undefined|NaN|nfl/i.test(ok)); assert.equal(ok.match(/action="\/run"/g).length, Object.values(CATS).filter((c) => c.src).length + 1);
  const bad = panel({ S: { ...S, runs: [{ ...S.runs[0], t: t - 15 * 36e5, result: 'falhou' }] }, status: { ...status, review: [{ t: status.built, text: 'zz' }] }, history: null, t, ready: false }); for (const r of [/Precisa de atenção/, /atrasado/, /não chegou ao site/, /id="revisar"/, /zz/, /DEPLOY_HOOK_URL/]) assert.match(bad, r);
});
