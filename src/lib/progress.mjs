// Points of each driver and team after every race of a season with the current points system (2025 on).
import { byYear, standings, teamsIn, team } from './data.mjs'; import { RACE, SPRINT, decided } from './title.mjs';
export function progress(y) {
  const rs = byYear[y].filter((r) => r.res); const num = (l) => (l ?? []).filter((x) => /^\d+$/.test(x[0]));
  const run = (i, ids) => Object.fromEntries(ids.map((id) => { let n = 0; return [id, rs.map((r) => { for (const [l, P] of [[r.res.r, RACE], [r.res.s, SPRINT]]) for (const x of num(l)) if (x[i] === id) n += P[x[0] - 1] ?? 0; return n; })]; }));
  const D = standings.drivers[y].map((x) => x[1]), T = standings.teams[y].map((x) => x[1]); const drivers = run(1, D), teams = run(2, T);
  // The race from which the present leader has been alone in front.
  const since = (o, ids) => { const [a, ...b] = ids; let k = rs.length; while (k > 0 && b.every((id) => o[a][k - 1] > o[id][k - 1])) k--; return k < rs.length ? k : null; };
  const ix = (l) => num(l).map((x) => D.indexOf(x[1])); const season = { drivers: D.map((id) => ({ team: teamsIn(y, id)[0] })), races: byYear[y].map((r) => ({ sprint: !!r.s?.some((s) => s[0] === 'Sprint') })) };
  return { rs, D, T, drivers, teams, since: since(drivers, D), decided: rs.length ? decided(season, byYear[y].map((r) => ({ r: ix(r.res?.r), s: ix(r.res?.s) }))) : null };
}
