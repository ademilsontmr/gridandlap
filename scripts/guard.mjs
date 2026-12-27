// Compares new data with what the site already shows. No database: the "memory" is /data/ledger.json, published with the site itself.
import { createHash } from 'node:crypto';
export const DATA = process.env.LIVE_BASE ?? 'https://gridandlap.pages.dev'; const DAY = 864e5; const KEEP_REVIEW = 7 * DAY, SETTLED = 30 * DAY;
/** Reads a file of the version online. Null when it does not exist yet, as before the first publication. */
export async function live(name, fetcher = fetch) {
  if (process.env.OFFLINE) return null; const r = await fetcher(`${DATA}/data/${name}?t=${Date.now()}`, { signal: AbortSignal.timeout(20000) }).catch((e) => { if (process.env.FIRST || e?.cause?.code === 'ENOTFOUND') return { status: 404 }; throw e; });
  if (r.status === 404 || r.status === 522) return null; if (!r.ok) throw new Error(`Live ${name}: HTTP ${r.status}`); return r.json();
}
const hash = (x) => createHash('sha256').update(JSON.stringify(x)).digest('base64url').slice(0, 8); const map = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v, k)]));
/** Compact picture of the data: one short code for each result, driver, team and circuit, plus the calendar and the current points. */
export function ledger({ races, results, standings, drivers, teams, circuits, gps, meta }, now = Date.now()) {
  const title = (r) => `${gps[r.gp][0]} ${r.y}`; const S = standings; const pts = (l) => Object.fromEntries((l ?? []).map((x) => [x[1], x[2]]));
  return {
    release: meta.release, season: meta.season, names: Object.fromEntries([...(S.drivers[meta.season] ?? []).map((x) => [x[1], drivers[x[1]].name]), ...(S.teams[meta.season] ?? []).map((x) => [x[1], teams[x[1]].name])]),
    races: Object.fromEntries(races.filter((r) => results[r.id]).map((r) => { const l = results[r.id].r.filter((x) => x[0] === '1'); return [r.id, [title(r), l.map((x) => drivers[x[1]].name).join(' e '), hash(results[r.id]), r.d]]; })),
    calendar: Object.fromEntries(races.filter((r) => !results[r.id]).map((r) => [r.id, [title(r), `${r.d} ${r.t ?? ''}`.trim(), hash(r)]])),
    points: { drivers: pts(S.drivers[meta.season]), teams: pts(S.teams[meta.season]) }, drivers: map(drivers, hash), teams: map(teams, hash), circuits: map(circuits, (c) => hash(c)),
    next: races.filter((r) => !results[r.id]).map((r) => [title(r), Date.parse(`${r.d}T${r.t ?? '12:00'}:00Z`)]).filter(([, t]) => t > now - 3 * DAY).sort((a, b) => a[1] - b[1]).slice(0, 4),
  };
}
const part = (tag) => tag.replace(/^v/, '').split(/[.-]/).map((x) => +x || 0); const older = (a, b) => { const [x, y] = [part(a), part(b)]; for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false; };
const day = (s) => { const [d, t] = s.split(' '); return `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}${t ? ` ${t} UTC` : ''}`; };
/** Returns the changes, the counts of each category and what a person should look at. Throws when the new data cannot be right. */
export function guard(now, prev, open = [], built = new Date().toISOString()) {
  const size = (o) => Object.keys(o).length; const changes = [], fresh = []; const add = (k, x) => changes.push([k, x]);
  if (prev) {
    if (older(now.release, prev.release)) throw new Error(`Release ${now.release} is older than ${prev.release}, which is online`);
    for (const k of ['drivers', 'teams', 'circuits']) if (size(now[k]) < size(prev[k]) - 2) throw new Error(`${k} fell from ${size(prev[k])} to ${size(now[k])}`);
    for (const id in prev.races) if (!now.races[id]) throw new Error(`The result of ${prev.races[id][0]} disappeared`);
    for (const id in now.races) { const [t, w, h, d] = now.races[id], p = prev.races[id]; if (!p) add('results', `${t}: vitória de ${w}`); else if (p[2] !== h) { add('results', p[1] === w ? `${t}: resultado corrigido` : `${t}: vitória passou de ${p[1]} para ${w}`); if (p[1] !== w) fresh.push(`${t}: a fonte mudou o vencedor, de ${p[1]} para ${w}.${Date.parse(built) - Date.parse(d) > SETTLED ? ' A corrida é antiga; confira.' : ''}`); } }
    for (const id in now.calendar) { const [t, w, h] = now.calendar[id], p = prev.calendar[id]; if (!p) add('schedule', `${t} entrou no calendário: ${day(w)}`); else if (p[1] !== w) add('schedule', `${t}: de ${day(p[1])} para ${day(w)}`); else if (p[2] !== h) add('schedule', `${t}: horários ou dados atualizados`); }
    for (const id in prev.calendar) if (!now.calendar[id] && !now.races[id]) { add('schedule', `${prev.calendar[id][0]} saiu do calendário`); fresh.push(`${prev.calendar[id][0]} saiu do calendário. Confira se foi cancelada.`); }
    const same = now.season === prev.season; for (const k of ['drivers', 'teams']) for (const id in now.points[k]) { const a = same ? prev.points[k][id] ?? 0 : 0, b = now.points[k][id]; if (a !== b) add('standings', `${now.names[id] ?? id}: de ${a} para ${b} pontos`); }
    for (const k of ['drivers', 'teams', 'circuits']) { const l = Object.keys(now[k]).filter((id) => now[k][id] !== prev[k][id]); for (const id of l) add(k, `${now.names[id] ?? id}: ${prev[k][id] ? 'dados atualizados' : 'novo no site'}`); }
  }
  const count = (k) => changes.filter((c) => c[0] === k).length; const total = { results: size(now.races), standings: size(now.points.drivers) + size(now.points.teams), drivers: size(now.drivers), teams: size(now.teams), circuits: size(now.circuits), schedule: size(now.calendar) };
  return { changes, cats: Object.fromEntries(Object.entries(total).map(([k, n]) => [k, [n, count(k)]])), review: [...fresh.map((text) => ({ t: built, text })), ...(open ?? []).filter((x) => Date.parse(built) - Date.parse(x.t) < KEEP_REVIEW)] };
}
