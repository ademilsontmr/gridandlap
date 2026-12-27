// Championship arithmetic. Pure code: used by the calculator in the browser and by the tests.
export const RACE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]; export const SPRINT = [8, 7, 6, 5, 4, 3, 2, 1];
// season: { drivers: [{ team }], races: [{ sprint, teams?: { driver: team } }] }; results: [{ r: [driver...], s: [driver...] }], drivers as indexes.
const sorter = (p, q) => { if (q.pts !== p.pts) return q.pts - p.pts; for (let i = 0; i < 24; i++) if ((q.pos[i] ?? 0) !== (p.pos[i] ?? 0)) return (q.pos[i] ?? 0) - (p.pos[i] ?? 0); return 0; };
export function table(season, results) {
  const drivers = season.drivers.map((d, id) => ({ id, pts: 0, pos: [] })); const teams = {}; let left = 0;
  const T = (t) => (teams[t] ??= { id: t, pts: 0, pos: [] }); for (const d of season.drivers) T(d.team);
  season.races.forEach((race, i) => { const res = results[i] ?? { r: [], s: [] }; const teamOf = (d) => race.teams?.[d] ?? season.drivers[d].team;
    res.r.forEach((d, p) => { for (const x of [drivers[d], T(teamOf(d))]) { x.pts += RACE[p] ?? 0; x.pos[p] = (x.pos[p] ?? 0) + 1; } });
    if (race.sprint) res.s.forEach((d, p) => { drivers[d].pts += SPRINT[p] ?? 0; T(teamOf(d)).pts += SPRINT[p] ?? 0; });
    left += (RACE[res.r.length] ?? 0) + (race.sprint ? SPRINT[res.s.length] ?? 0 : 0); });
  const D = drivers.sort(sorter); const lead = D[0];
  // A driver already placed in a race cannot score there again.
  const room = (d) => season.races.reduce((n, race, i) => { const res = results[i] ?? { r: [], s: [] }; return n + (res.r.includes(d) ? 0 : RACE[res.r.length] ?? 0) + (!race.sprint || res.s.includes(d) ? 0 : SPRINT[res.s.length] ?? 0); }, 0);
  const rivals = D.slice(1).filter((d) => d.pts + room(d.id) >= lead.pts);
  return { drivers: D, teams: Object.values(teams).sort(sorter), left, alive: rivals.length + 1, champion: lead.pts > 0 && (left === 0 || !rivals.length) ? lead.id : null };
}
// The race that settled the title: the first one after which nobody could catch the champion, counting later races as not yet run. Null while a race before it is unfinished.
export const complete = (race, res) => res.r.length >= RACE.length && (!race.sprint || res.s.length >= SPRINT.length);
export function decided(season, results) {
  const id = table(season, results).champion; if (id == null) return null;
  for (let k = 0; k < season.races.length; k++) { if (!complete(season.races[k], results[k])) return null; if (table(season, results.map((x, i) => (i <= k ? x : { r: [], s: [] }))).champion === id) return k; } return null;
}
// A random finishing order in which stronger drivers tend to finish higher. weight: driver -> number above 0.
export const draw = (ids, weight, rnd = Math.random) => ids.map((d) => [-Math.log(1 - rnd()) / weight(d), d]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
