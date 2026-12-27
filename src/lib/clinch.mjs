// The race at which each drivers' title was settled: from then on nobody could catch the champion, even by winning everything left.
// The rules of each year are needed for that: points for a win and how many results counted.
import { byYear, standings, champion, seasonList, driver } from './data.mjs';
const WIN = (y) => (y < 1960 ? 9 : y === 1960 ? 8 : y < 1991 ? 9 : y < 2010 ? 10 : 25 + (y >= 2019 && y <= 2024 ? 1 : 0)); const SPR = (y) => (y === 2021 ? 3 : 8);
// How many results counted: a number for the whole year, or [races in the first part, results of it, results of the rest].
const COUNT = { 1950: 4, 1951: 4, 1952: 4, 1953: 4, 1954: 5, 1955: 5, 1956: 5, 1957: 5, 1958: 6, 1959: 5, 1960: 6, 1961: 5, 1962: 5, 1963: 6, 1964: 6, 1965: 6, 1966: 5, 1967: [6, 5, 4], 1968: [6, 5, 5], 1969: [6, 5, 4], 1970: [7, 6, 5], 1971: [6, 5, 4], 1972: [6, 5, 5], 1973: [8, 7, 6], 1974: [8, 7, 6], 1975: [7, 6, 6], 1976: [8, 7, 7], 1977: [9, 8, 7], 1978: [8, 7, 7], 1979: [7, 4, 4], 1980: [7, 5, 5] }; for (let y = 1981; y <= 1990; y++) COUNT[y] = 11;
export const best = (l, n) => [...l].sort((a, b) => b - a).slice(0, n).reduce((s, x) => s + x, 0); export const total = (y, l) => { const c = COUNT[y]; return +(c == null ? best(l, 99) : Array.isArray(c) ? best(l.slice(0, c[0]), c[1]) + best(l.slice(c[0]), c[2]) : best(l, c)).toFixed(2); };
const cache = {};
export function clinch(y) {
  if (y in cache) return cache[y]; if (y === 1953) return (cache[y] = byYear[y].find((r) => r.c === 'bremgarten')); // Accepted record: Ascari was champion with the win in Switzerland.
  const all = byYear[y]; const id = champion(y)?.[1]; if (!id || all.some((r) => !r.res)) return (cache[y] = null);
  const pts = {}, wins = {}; all.forEach((r, i) => { for (const l of [r.res.r, r.res.s ?? []]) for (const x of l) { (pts[x[1]] ??= all.map(() => 0))[i] += +x[6] || 0; if (l === r.res.r && x[0] === '1') (wins[x[1]] ??= all.map(() => 0))[i] = 1; } });
  const max = all.map((r) => WIN(y) * (y === 2014 && r === all.at(-1) ? 2 : 1) + (r.res.s?.length ? SPR(y) : 0)); const n = (l, k) => (l ?? []).slice(0, k + 1).reduce((s, v) => s + v, 0);
  for (let k = 0; k < all.length; k++) { const mine = total(y, pts[id].map((v, i) => (i <= k ? v : 0))); const safe = Object.keys(pts).every((o) => { if (o === id || (all[k + 1] && driver[o].died && driver[o].died < all[k + 1].d)) return true; const top = total(y, pts[o].map((v, i) => (i <= k ? v : max[i]))); return top < mine || (top === mine && n(wins[o], k) + all.length - 1 - k < n(wins[id], k)); }); if (safe) return (cache[y] = all[k]); }
  return (cache[y] = all.at(-1));
}
// For the checks: the seasons in which the rules above do not give the official points.
export const wrong = () => seasonList.flatMap((y) => { const p = {}; const all = byYear[y]; if (all.some((r) => !r.res)) return []; all.forEach((r, i) => { for (const l of [r.res.r, r.res.s ?? []]) for (const x of l) (p[x[1]] ??= all.map(() => 0))[i] += +x[6] || 0; }); return standings.drivers[y].slice(0, 6).filter((s) => Math.abs(total(y, p[s[1]] ?? []) - s[2]) > 0.02).map((s) => `${y} ${s[1]} ${total(y, p[s[1]] ?? [])} official ${s[2]}`); });

// The same for the constructors' title. Until 1978 only the best car of each team scored, and the counted results were limited as for the drivers.
// The answer is given only when these rules lead to the official points of the first two teams; otherwise null, and the page shows the year alone.
const PTS = (y) => (y < 1960 ? [8, 6, 4, 3, 2] : y < 1962 ? [8, 6, 4, 3, 2, 1] : [9, 6, 4, 3, 2, 1]); const PAIR = (y) => (y < 1991 ? 15 : y < 2003 ? 16 : y < 2010 ? 18 : 43 + (y >= 2019 && y <= 2024 ? 1 : 0));
// Constructors' points taken away for one race while the drivers kept theirs: fuel in Brazil 1995, a missing seal in Austria 2000.
const CUT = { 1995: [['benetton', 'interlagos', 10], ['williams', 'interlagos', 6]], 2000: [['mclaren', 'spielberg', 10]] };
const tcache = {}; const ttotal = (y, l) => (y >= 1979 ? best(l, 99) : total(y, l));
function table(y) { const all = byYear[y].filter((r) => y > 1960 || r.c !== 'indianapolis'); const p = {}, w = {}; const add = (t, i, v) => ((p[t] ??= all.map(() => 0))[i] += v);
  all.forEach((r, i) => { if (y >= 1979) for (const l of [r.res.r, r.res.s ?? []]) for (const x of l) add(x[2], i, +x[6] || 0); else { const seen = {}; const half = Math.max(...r.res.r.map((x) => +x[6] || 0)) < 6 ? 0.5 : 1; for (const x of r.res.r) { const n = /^\d+$/.test(x[0]) ? +x[0] : 0; if (n && !(x[2] in seen)) { seen[x[2]] = 1; add(x[2], i, (PTS(y)[n - 1] ?? 0) * half); } } } for (const x of r.res.r) if (x[0] === '1') (w[x[2]] ??= all.map(() => 0))[i] = 1; });
  for (const [t, c, v] of CUT[y] ?? []) add(t, all.findIndex((r) => r.c === c), -v);
  return { all, p, w }; }
export const teamGap = (y) => { const { p } = table(y); return standings.teams[y].slice(0, 2).map((s) => [s[1], ttotal(y, p[s[1]] ?? []), s[2]]); };
export function clinchTeam(y) {
  if (y in tcache) return tcache[y]; const tab = standings.teams[y]; const id = tab?.find((q) => q[3])?.[1]; if (!id || byYear[y].some((r) => !r.res) || teamGap(y).some(([, m, o]) => Math.abs(m - o) > 0.02)) return (tcache[y] = null);
  const { all, p, w } = table(y); const n = (l, k) => (l ?? []).slice(0, k + 1).reduce((s, v) => s + v, 0); const max = all.map((r) => (y < 1979 ? PTS(y)[0] : PAIR(y) * (y === 2014 && r === all.at(-1) ? 2 : 1) + (r.res.s?.length ? (y === 2021 ? 5 : 15) : 0)));
  for (let k = 0; k < all.length; k++) { const mine = ttotal(y, p[id].map((v, i) => (i <= k ? v : 0))); const safe = Object.keys(p).every((o) => { if (o === id) return true; const t = ttotal(y, p[o].map((v, i) => (i <= k ? v : max[i]))); return t < mine || (t === mine && n(w[o], k) + all.length - 1 - k < n(w[id], k)); }); if (safe) return (tcache[y] = all[k]); }
  return (tcache[y] = all.at(-1));
}
