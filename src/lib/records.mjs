// Records counted from the race results, so they update with the data.
import { done, byYear, winners, driver, circuit, place, count, seasonList, standings, champion, team } from './data.mjs';
const age = (id, d) => { const b = new Date(driver[id].born), t = new Date(d); let y = t.getUTCFullYear() - b.getUTCFullYear(); const last = new Date(b); last.setUTCFullYear(b.getUTCFullYear() + y); if (last > t) { y--; last.setUTCFullYear(b.getUTCFullYear() + y); } return [(t - b) / 864e5, `${y} years, ${Math.round((t - last) / 864e5)} days`]; };
const flat = done.flatMap((r) => winners(r).map((w) => ({ r, id: w[1], w, a: age(w[1], r.d) })));
// The first five, plus everyone level with the fifth.
const top = (l, v) => l.filter((x) => l.length < 5 || v(x) === v(l[4]) || l.indexOf(x) < 5);
const uniq = (l) => l.filter((x, i) => l.findIndex((y) => y.id === x.id) === i).slice(0, 5);
const young = uniq([...flat].sort((a, b) => a.a[0] - b.a[0])), old = uniq([...flat].sort((a, b) => b.a[0] - a.a[0]));
const perSeason = (pick) => top(seasonList.flatMap((y) => { const l = byYear[y].filter((r) => r.res); return count(l.flatMap(pick)).map(([id, n]) => ({ id, n, y, of: l.length })); }).sort((a, b) => b.n - a.n || b.y - a.y), (x) => x.n);
const season = perSeason((r) => winners(r).map((w) => w[1])), poles = perSeason((r) => (r.res.p ? [r.res.p[0]] : [])), podiums = perSeason((r) => [...new Set(r.res.r.filter((x) => ['1', '2', '3'].includes(x[0])).map((x) => x[1]))]);
// Races started before and including the first win.
const OUT = ['DNS', 'DNQ', 'DNPQ', 'DNP', 'EX']; const starts = {}, first = {}; for (const r of done) for (const id of new Set(r.res.r.filter((x) => !OUT.includes(x[0])).map((x) => x[1]))) { starts[id] = (starts[id] ?? 0) + 1; if (!first[id] && winners(r).some((w) => w[1] === id)) first[id] = { id, n: starts[id], r }; }
const wait = top(Object.values(first).sort((a, b) => b.n - a.n), (x) => x.n);
const streaks = []; const run = {}; for (const r of done) { const ws = new Set(winners(r).map((w) => w[1])); const here = new Set(r.res.r.map((x) => x[1])); for (const id of ws) { run[id] ??= { id, n: 0, a: r }; run[id].n++; run[id].b = r; } for (const id of Object.keys(run)) if (!ws.has(id)) { streaks.push(run[id]); delete run[id]; } } streaks.push(...Object.values(run));
const gaps = done.map((r) => ({ r, g: /^\+\d+\.\d+$/.test(place(r, 2)?.[5] ?? '') ? +place(r, 2)[5].slice(1) : null })).filter((x) => x.g != null).sort((a, b) => a.g - b.g).slice(0, 5);
const grid = top(flat.filter((x) => /^\d+$/.test(x.w[7] ?? '')).sort((a, b) => b.w[7] - a.w[7]), (x) => x.w[7]);
const at = top(count(flat.map((x) => `${x.id}|${x.r.c}`)), (x) => x[1]).map(([k, n]) => { const [id, c] = k.split('|'); return { id, c: circuit[c], n }; });
const champs = seasonList.filter(champion).map((y) => { const id = champion(y)[1]; const end = byYear[y].filter((r) => r.res).at(-1); return { id, y, a: age(id, end.d) }; });
export const records = { young, old, season, poles, podiums, wait, streaks: top(streaks.sort((a, b) => b.n - a.n), (x) => x.n), gaps, grid, at, champY: uniq([...champs].sort((a, b) => a.a[0] - b.a[0])), champO: uniq([...champs].sort((a, b) => b.a[0] - a.a[0])) };
