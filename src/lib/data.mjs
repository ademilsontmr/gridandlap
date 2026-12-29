import logos_ from '../data/logos.json' with { type: 'json' };
import photos_ from '../data/photos.json' with { type: 'json' };
import races_ from '../data/generated/races.json'; import results from '../data/generated/results.json'; import standings from '../data/generated/standings.json';
import D from '../data/generated/drivers.json'; import T from '../data/generated/teams.json'; import years from '../data/generated/years.json'; import lineup from '../data/generated/lineup.json';
import C from '../data/generated/circuits.json'; import countries from '../data/generated/countries.json'; import gps from '../data/generated/gps.json'; import meta from '../data/generated/meta.json'; import { NOTES, FAMOUS } from '../data/circuit-notes.mjs';
export { results, standings, years, lineup, meta, gps };
export const country = (id) => countries[id]?.[0] ?? id; export const demonym = (id) => countries[id]?.[1] ?? ''; export const code = (id) => countries[id]?.[2];
export const fmt = (n, d) => Number(n).toLocaleString('en-US', d == null ? {} : { minimumFractionDigits: d, maximumFractionDigits: d });
export const ord = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
export const plural = (n, w, p = `${w}s`) => `${fmt(n)} ${n === 1 ? w : p}`;
export const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const date = (d, o = { month: 'long', day: 'numeric', year: 'numeric' }) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
export const short = (d) => date(d, { month: 'short', day: 'numeric' });
export const iso = (d, t) => (t ? `${d}T${t}:00Z` : d);
export const metres = (km) => `${fmt(Math.round(km * 1000))} m`; export const miles = (km) => fmt(km * 0.621371, 3);

// Current teams: colors only, no logos.
const COLOR = { mercedes: '#00a19b', ferrari: '#c8102e', 'red-bull': '#1e3a8a', mclaren: '#e87200', 'racing-bulls': '#4c6fff', alpine: '#0078c1', haas: '#6b7280', audi: '#8a1c1c', williams: '#1463d8', 'aston-martin': '#00665e', cadillac: '#1f2937' };
export const color = (id) => COLOR[id] ?? '#8a9a92';
const now = new Set(Object.values(lineup).flat().map((x) => x[0]));
export const photos = photos_; export const logos = logos_;
// A page that has been online stays: whoever raced since 2026 keeps it after leaving the grid, because articles and search engines link to it.
const kept = (l) => l?.some((y) => y[0] >= 2026 && y[2] > 0);
export const drivers = Object.entries(D).map(([id, d]) => { const page = now.has(id) || d.podiums > 0 || d.starts >= 30 || kept(years.drivers[id]); return { id, ...d, photo: !!photos_[id], current: now.has(id), url: page ? `/drivers/${id}/` : null }; });
export const driver = Object.fromEntries(drivers.map((d) => [d.id, d]));
export const teams = Object.entries(T).map(([id, t]) => { const page = !!lineup[id] || t.podiums > 0 || t.starts >= 50 || kept(years.teams[id]); return { id, ...t, logo: logos_[id] ? [logos_[id].w, logos_[id].h] : null, name: id === 'lotus-f1' ? 'Lotus F1 Team' : t.name, current: !!lineup[id], url: page ? `/teams/${id}/` : null }; });
export const team = Object.fromEntries(teams.map((t) => [t.id, t]));

// The source dates every race in UTC. Las Vegas starts on Saturday night, which is already Sunday in UTC, so `d` is the day at the track and `u` the day in UTC, the one that goes with the time `t`.
const NIGHT = new Set(['las-vegas']); const back = (d) => new Date(Date.parse(`${d}T12:00:00Z`) - 864e5).toISOString().slice(0, 10); const atTrack = (r, d, t) => (NIGHT.has(r.c) && (!t || t < '08:00') ? back(d) : d);
// 2027 sporting rules of the FIA, article B2.5.2: the fewest laps that pass 290 km (Monaco 260 km), back to 305 km in 2028. The source still lists the laps of 305 km, so the ones of a race to come are counted here until it is corrected.
export const RULE = { 2027: 290 };
export function planned(r) { const max = RULE[r.y]; if (!max || r.gp === 'monaco' || !(r.dist > 300)) return {}; const off = r.laps * r.km - r.dist; let n = 1; while (n * r.km - off <= max) n++; return n < r.laps ? { laps: n, dist: +(n * r.km - off).toFixed(3), was: r.laps } : {}; }
export const races = races_.map((r) => ({ ...r, ...(results[r.id] ? {} : planned(r)), u: r.d, d: atTrack(r, r.d, r.t), from: r.s?.length ? atTrack(r, r.s[0][1], r.s[0][2]) : null, url: `/races/${r.y}/${r.gp}/`, title: gps[r.gp][1], res: results[r.id] ?? null }));
export const raceOf = Object.fromEntries(races.map((r) => [r.id, r])); export const byYear = {}; for (const r of races) (byYear[r.y] ??= []).push(r);
export const done = races.filter((r) => r.res); export const upcoming = races.filter((r) => !r.res);
export const winners = (r) => r.res.r.filter((x) => x[0] === '1'); export const names = (r) => list(winners(r).map((x) => driver[x[1]].name));
// Teams of a driver in a season, the latest first, and the color of the team a current driver races for.
const seats = {}; for (const r of done) for (const x of r.res.r) { const l = ((seats[r.y] ??= {})[x[1]] ??= []); const i = l.indexOf(x[2]); if (i >= 0) l.splice(i, 1); l.unshift(x[2]); }
export const teamsIn = (y, id) => seats[y]?.[id] ?? []; export const colorOf = (id) => color(teamsIn(meta.season, id)[0]);
export const place = (r, n) => r.res.r.find((x) => x[0] === String(n));

const NAME = { austin: 'Circuit of the Americas', interlagos: 'Interlagos', imola: 'Imola', monza: 'Monza', monaco: 'Circuit de Monaco', istanbul: 'Istanbul Park', madring: 'Madring', jarama: 'Jarama', mugello: 'Mugello', 'mexico-city': 'Autódromo Hermanos Rodríguez', 'buenos-aires': 'Autódromo Oscar y Juan Gálvez', jacarepagua: 'Jacarepaguá', sirius: 'Sochi Autodrom', mosport: 'Mosport Park', 'caesars-palace': 'Caesars Palace', dallas: 'Fair Park, Dallas', 'long-beach': 'Long Beach Street Circuit', 'las-vegas': 'Las Vegas Strip Circuit', montjuic: 'Montjuïc Circuit', kyalami: 'Kyalami', estoril: 'Estoril', 'magny-cours': 'Magny-Cours', zeltweg: 'Zeltweg Airfield', jerez: 'Jerez', porto: 'Boavista Circuit', monsanto: 'Monsanto Park Circuit', riverside: 'Riverside International Raceway' };
const count = (l) => Object.entries(l.reduce((m, k) => ((m[k] = (m[k] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]);
export { count };
export const circuits = C.map((c) => {
  const all = done.filter((r) => r.c === c.id); const next = upcoming.find((r) => r.c === c.id); const now = c.layouts.find((l) => l.now) ?? c.layouts.at(-1);
  const layouts = c.layouts.map((l) => { const ys = all.filter((r) => r.l === l.id).map((r) => r.y); return { ...l, from: Math.min(...ys), to: Math.max(...ys), n: ys.length }; }).filter((l) => l.n || l.id === now.id);
  const laps = all.filter((r) => r.l === now.id && r.res.f?.[3]).sort((a, b) => a.res.f[3] - b.res.f[3]);
  const name = NAME[c.id] ?? c.full;
  return { ...c, name, url: `/circuits/${c.id}/`, races: all, next, now, layouts, record: laps[0], first: all[0]?.y, last: all.at(-1)?.y, active: !!next || all.at(-1)?.y === meta.season, note: NOTES[c.id], wins: count(all.flatMap((r) => winners(r).map((x) => x[1]))), tw: count(all.flatMap((r) => [...new Set(winners(r).map((x) => x[2]))])), where: `${c.place}, ${country(c.country)}` };
});
export const circuit = Object.fromEntries(circuits.map((c) => [c.id, c]));
export const famous = FAMOUS.map((id) => circuit[id]);
export const ranked = [...famous, ...circuits.filter((c) => !FAMOUS.includes(c.id)).sort((a, b) => b.active - a.active || b.held - a.held)];
export const TYPE = { RACE: 'Permanent circuit', STREET: 'Street circuit', ROAD: 'Public roads' }; export const DIR = { CLOCKWISE: 'Clockwise', ANTI_CLOCKWISE: 'Counterclockwise' };

export const seasonList = Object.keys(standings.drivers).map(Number).sort((a, b) => b - a);
// A season is going while it still has races to run: its table is not final and nothing about it may be told as finished.
export const going = (y) => !!byYear[y]?.some((r) => !r.res); export const lastFull = seasonList.find((y) => !going(y));
export const champion = (y) => standings.drivers[y]?.find((x) => x[3]); export const teamChampion = (y) => standings.teams[y]?.find((x) => x[3]);
export const next = upcoming[0] ?? null; export const last = done.at(-1);
