// What every race meant at the moment it was held: careers so far, the championship before and after it, and the history of the track.
import { done, byYear, driver, winners, standings, circuit } from './data.mjs'; import { rows } from './career.mjs'; import { teamRows } from './team-story.mjs'; import { total } from './clinch.mjs';
export const num = (v) => (/^\d+$/.test(v ?? '') ? +v : null); export const OUT = ['DNS', 'DNQ', 'DNPQ', 'DNP', 'EX'];
export const age = (born, d) => { const b = new Date(born), t = new Date(d); return t.getUTCFullYear() - b.getUTCFullYear() - (t.getUTCMonth() * 100 + t.getUTCDate() < b.getUTCMonth() * 100 + b.getUTCDate() ? 1 : 0); };
// Entries of each race, one per driver, with the number of starts, wins, podiums and poles up to and including that day.
const cars = {}; for (const id in driver) { let n = 0, W = 0, P = 0, Q = 0, S = 0; const l = rows(id); for (const x of l) { n++; if (x.pos === 1) W++; if (x.pos && x.pos <= 3) P++; if (x.pole) Q++; if (x.pts > 0) S++; (cars[x.r.id] ??= []).push({ ...x, id, n, W, P, Q, S, last: n === l.length, total: l.length, laps: x.x[4], st: x.x[0], time: x.x[5] }); } }
for (const k in cars) { const o = Object.fromEntries(done.find((r) => r.id === +k).res.r.map((x, i) => [x[1], i])); cars[k].sort((a, b) => o[a.id] - o[b.id]); }
export const field = (r) => cars[r.id] ?? [];
const tw = {}; for (const id of new Set(done.flatMap((r) => r.res.r.map((x) => x[2])))) { let n = 0; teamRows(id).forEach((e, i) => { if (e.win) n++; tw[`${id}/${e.r.id}`] = [n, i + 1]; }); }
export const teamAt = (t, r) => tw[`${t}/${r.id}`] ?? [0, 0];
// The championship after the first k races of a season, counted with the rules of that year.
const memo = {}; const table = (y) => (memo[y] ??= (() => { const all = byYear[y].filter((r) => r.res), p = {}, w = {}; all.forEach((r, i) => { for (const l of [r.res.r, r.res.s ?? []]) for (const x of l) (p[x[1]] ??= all.map(() => 0))[i] += +x[6] || 0; for (const x of winners(r)) (w[x[1]] ??= all.map(() => 0))[i] = 1; }); const out = []; for (let k = 0; k < all.length; k++) out.push(Object.keys(p).map((id) => ({ id, p: total(y, p[id].map((v, i) => (i <= k ? v : 0))), w: (w[id] ?? []).slice(0, k + 1).reduce((a, b) => a + b, 0) })).filter((x) => x.p > 0).sort((a, b) => b.p - a.p || b.w - a.w)); return { all, out }; })());
export const seasonTable = (y) => table(y); export const after = (r) => { const t = table(r.y); return t.out[t.all.indexOf(r)] ?? []; }; export const before = (r) => { const t = table(r.y); return t.out[t.all.indexOf(r) - 1] ?? []; };
export const secs = (g) => { const m = /^\+(?:(\d+):)?(\d+(?:\.\d+)?)$/.exec(g ?? ''); return m ? (+m[1] || 0) * 60 + +m[2] : null; }; export const lapsDown = (g) => +(/^\+(\d+) laps?$/.exec(g ?? '')?.[1] ?? 0);
export const clock = (t) => { const p = (t ?? '').split(':').map(Number); return p.some(Number.isNaN) || !t ? null : p.reduce((a, v) => a * 60 + v, 0); };
export const standing = (y, id) => { const s = standings.drivers[y]?.find((x) => x[1] === id); return s ? { pos: num(s[0]), pts: s[2], champ: !!s[3] } : null; };
export const trackRaces = (r) => circuit[r.c].races;
