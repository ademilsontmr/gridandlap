// Decision logic of the monitor, free of Cloudflare specifics so it can be tested anywhere.
// Three sources: the latest F1DB release (results, standings, drivers, teams, circuits) and, before a season starts,
// the change list of its calendar folder in the F1DB repository, and the newest article in this repository.
export const RELEASE = 'https://github.com/f1db/f1db/releases/latest'; export const calendar = (y) => `https://github.com/f1db/f1db/commits/main/src/data/seasons/${y}.atom`;
export const NEWS = 'https://raw.githubusercontent.com/ademilsontmr/gridandlap/Principal/src/content/news/latest.json';
const release = /\/releases\/latest/, cal = /\/seasons\/\d+\.atom/, posts = /\/content\/news\//;
export const CATS = {
  results: { name: 'Resultados', src: [release] }, standings: { name: 'Classificação', src: [release] }, drivers: { name: 'Pilotos', src: [release] }, teams: { name: 'Equipes', src: [release] },
  circuits: { name: 'Circuitos', src: [release] }, schedule: { name: 'Calendário', src: [release, cal] }, news: { name: 'Notícias', src: [posts] },
};
export const covers = (c, u) => Boolean(CATS[c].src?.some((r) => r.test(u)));
export const label = (u) => (release.test(u) ? 'F1DB, versão mais recente' : posts.test(u) ? 'Artigos no GitHub' : `F1DB, calendário de ${u.match(/(\d+)\.atom/)?.[1] ?? '?'}`);
const MIN = 6e4, H = 60 * MIN; export const RACE_LENGTH = 3 * H, GIVE_UP = 36 * H, BUILD_TIMEOUT = 20 * MIN, RACE_GAP = 30 * MIN, MONTH_CAP = 120, KEEP = 60;
export const SLOTS = [6, 18]; // Brasilia hours of the full cycles, at minute 40
export const brt = (t) => new Date(t - 3 * H); // Brazil has had no daylight saving since 2019
export const slotOf = (t) => SLOTS.includes(brt(t).getUTCHours()) && Math.floor(brt(t).getUTCMinutes() / 10) === 4;
/** Races that should be over and still have no result on the site. */
export const ended = (next, t) => (next ?? []).filter(([, k]) => t - k > RACE_LENGTH && t - k < GIVE_UP).map(([id]) => id);
export function nextRun(t, next = []) { for (let x = Math.floor(t / (10 * MIN)) * 10 * MIN; ; x += 10 * MIN) if (x > t && (slotOf(x) || ended(next, x).length)) return x; }
const UA = { 'user-agent': 'site-build' };
/** The current version of a source: the release tag, the newest change of the calendar or the newest article. Null when the calendar does not exist. */
export async function probe(u, fetcher = fetch) {
  if (release.test(u)) { const r = await fetcher(u, { method: 'HEAD', redirect: 'manual', headers: UA }); const tag = r.headers.get('location')?.match(/\/tag\/([^/?#]+)$/)?.[1]; if (!tag) throw new Error(`HTTP ${r.status}, sem versão`); return tag; }
  const r = await fetcher(u, { headers: UA }); if (r.status === 404) return null; if (!r.ok) throw new Error(`HTTP ${r.status}`); if (posts.test(u)) return (await r.json()).slug ?? null; const id = (await r.text()).match(/Commit\/([0-9a-f]{40})/)?.[1]; if (!id) throw new Error('lista de mudanças vazia'); return id.slice(0, 12);
}
export async function check({ status, only, race, fetcher }) {
  const urls = Object.keys(status.sources).filter((u) => (race ? release.test(u) : only ? covers(only, u) : true)); const errors = [], changed = [];
  await Promise.all(urls.map(async (u) => { try { const v = await probe(u, fetcher); if (v && v !== status.sources[u]) changed.push(u); } catch (e) { errors.push(`${label(u)}: ${e.message}`); } }));
  return { urls, changed, errors };
}

// Engines share what they receive, so one acceptance is enough. Cloudflare's outgoing addresses are shared and are often refused with 429.
const ENGINES = ['https://api.indexnow.org/indexnow', 'https://www.bing.com/indexnow', 'https://yandex.com/indexnow'];
/** Tells the IndexNow engines which pages changed since the last accepted notice. Waits until the domain itself serves the key. True when there is something to save. */
export async function announce({ S, status, site, data, key, t, fetcher }) {
  const N = S.notice ?? {}; if (!key || !(Date.parse(status.built) > (N.built ?? 0)) || (N.error && t - N.t < 19 * MIN)) return false;
  try { const k = await fetcher(`${site}/${key}.txt`); if (!k.ok || (await k.text()).trim() !== key) return false; } catch { return false; }
  try {
    const r = await fetcher(`${data}/data/pages.json?t=${t}`, { cf: { cacheTtl: 0 } }); if (!r.ok) throw new Error(`lista de páginas: HTTP ${r.status}`);
    const urlList = Object.entries(await r.json()).filter(([p, v]) => p.endsWith('/') && Date.parse(v[1]) > (N.built ?? 0)).map(([p]) => site + p).slice(0, 10000);
    let via; const refused = []; if (urlList.length) for (const u of ENGINES) { try { const q = await fetcher(u, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList }) }); if (q.status === 200 || q.status === 202) { via = new URL(u).host; break; } refused.push(`${new URL(u).host} ${q.status}`); } catch (e) { refused.push(`${new URL(u).host} ${e.message}`); } }
    if (urlList.length && !via) throw new Error(refused.join(', '));
    S.notice = { built: Date.parse(status.built), t: urlList.length ? t : N.t, count: urlList.length || N.count, via: via ?? N.via };
  } catch (e) { S.notice = { ...N, t, error: e.message }; }
  return true;
}

/** One execution. Reads the state once and writes it at most once, only when there is something to record. */
export async function run({ kv, site, data = site, hook, t = Date.now(), fetcher = fetch, only = null, force = false, key = null }) {
  const S = (await kv.get('state', 'json')) ?? { runs: [], pending: null, month: '', builds: 0 }; const slot = !only && slotOf(t); const log = { t, kind: only ? 'manual' : slot ? 'ciclo' : 'corrida', sources: 0, changed: [], errors: [], action: '' };
  let status; try { const r = await fetcher(`${data}/data/status.json?t=${t}`, { cf: { cacheTtl: 0 } }); if (!r.ok) throw new Error(`HTTP ${r.status}`); status = await r.json(); } catch (e) { log.errors.push(`Site: ${e.message}`); log.action = 'O site não respondeu; nada foi feito'; return done(Boolean(slot || only)); }
  let note = false; // the previous update has an outcome worth recording
  if (S.pending) {
    const r = S.runs.find((x) => x.t === S.pending);
    if (Date.parse(status.built) > S.pending) { if (r) { r.result = 'ok'; r.pages = status.pages?.changed ?? null; } S.pending = null; S.fails = 0; note = true; }
    else if (t - S.pending > BUILD_TIMEOUT) { if (r) r.result = 'falhou'; S.pending = null; S.fails = (S.fails ?? 0) + 1; note = true; }
  }
  if (!only && await announce({ S, status, site, data, key, t, fetcher })) note = true; // never blocks an update
  if (!slot && !only && (!ended(status.next, t).length || t - (S.last ?? 0) < RACE_GAP)) return done(false);
  if (S.pending) { log.action = 'Uma atualização já está em andamento'; return done(Boolean(only)); }
  const c = await check({ status, only, race: !slot && !only, fetcher }); Object.assign(log, { sources: c.urls.length, changed: c.changed.map(label), errors: c.errors });
  const month = brt(t).toISOString().slice(0, 7); if (S.month !== month) { S.month = month; S.builds = 0; }
  if (!c.changed.length && !force) { log.action = 'Nada novo'; return done(Boolean(slot || only)); }
  if (!slot && !only && S.fails >= 2) { log.action = 'Pausado até o próximo ciclo: duas falhas seguidas'; return done(false); }
  if (S.builds >= MONTH_CAP) { log.action = `Limite de segurança de ${MONTH_CAP} atualizações no mês`; return done(Boolean(slot || only)); }
  if (!hook) { log.errors.push('Falta o segredo DEPLOY_HOOK_URL'); log.action = 'Há novidades, mas a publicação não está ligada'; return done(Boolean(slot || only)); }
  try { const r = await fetcher(hook, { method: 'POST' }); if (!r.ok) throw new Error(`HTTP ${r.status}`); S.pending = S.last = t; S.builds++; log.action = 'Atualização pedida'; log.result = 'publicando'; } catch (e) { log.errors.push(`Publicação: ${e.message}`); log.action = 'Não consegui pedir a atualização'; }
  return done(true);
  async function done(write) { if (write) S.runs = [log, ...S.runs].slice(0, KEEP); if (write || note) await kv.put('state', JSON.stringify(S)); return { state: S, log, status }; }
}
