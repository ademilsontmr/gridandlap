// Downloads the latest F1DB release and turns it into the small JSON files the site reads.
// Usage: npm run data            (latest release)
//        F1DB_DIR=/path npm run data   (use an extracted f1db-json-splitted folder)
// The GitHub API is not used: shared build machines often reach its hourly limit.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path'; import { tmpdir } from 'node:os'; import { RELEASE, NEWS, calendar, probe } from '../monitor/src/core.js'; import { live, ledger, guard } from './guard.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const CACHE = join(ROOT, '.cache'); const OUT = join(ROOT, 'src/data/generated');
const REPO = 'f1db/f1db'; const RAW = `https://raw.githubusercontent.com/${REPO}/main/src`;
const headers = { 'User-Agent': 'site-build' };
const get = async (u, optional = false) => {
  let r; for (let i = 1; ; i++) { try { r = await fetch(u, { headers, signal: AbortSignal.timeout(60000) }); if (r.status < 500 && r.status !== 429) break; } catch (e) { if (i === 3) throw e; } if (i === 3) break; await new Promise((k) => setTimeout(k, i * 3000)); }
  if (r.status === 404 && optional) return null;
  if (!r.ok) throw new Error(`${r.status} ${u}`);
  return r;
};
mkdirSync(CACHE, { recursive: true }); mkdirSync(OUT, { recursive: true });

const tag = await probe(RELEASE); const feed = await (await get(`https://github.com/${REPO}/releases.atom`)).text();
const rel = { tag_name: tag, published_at: feed.split('<entry>').find((x) => x.includes(`/${tag}</id>`))?.match(/<updated>(.*?)</)?.[1] }; if (!rel.published_at) throw new Error(`No date for release ${tag}`);
let dir = process.env.F1DB_DIR;
if (!dir) {
  const base = join(CACHE, rel.tag_name); dir = join(base, 'package/data');
  if (!existsSync(dir)) {
    const url = (n) => `https://github.com/${REPO}/releases/download/${tag}/${n}`;
    const FILE = 'f1db-json-splitted.tgz';
    const [bytes, sums] = await Promise.all([get(url(FILE)).then((r) => r.arrayBuffer()), get(url('checksums_sha256.txt')).then((r) => r.text())]);
    const buf = Buffer.from(bytes); const sha = createHash('sha256').update(buf).digest('hex');
    if (!sums.split('\n').some((l) => l.startsWith(sha) && l.includes(FILE))) throw new Error('The download does not match its published checksum');
    rmSync(base, { recursive: true, force: true }); mkdirSync(base, { recursive: true });
    const tgz = join(base, FILE); writeFileSync(tgz, buf); execFileSync('tar', ['xzf', tgz, '-C', base]);
  }
}
const read = (n) => JSON.parse(readFileSync(join(dir, `f1db-${n}.json`), 'utf8'));
const save = (n, d) => { const s = JSON.stringify(d); writeFileSync(join(OUT, `${n}.json`), `${s}\n`); console.log(`${n}.json ${(s.length / 1024).toFixed(0)} KB`); };
const group = (l, k) => { const m = {}; for (const x of l) (m[x[k]] ??= []).push(x); return m; };

const races = read('races'); const results = read('races-race-results'); const drivers = read('drivers'); const teams = read('constructors');
const season = Math.max(...results.map((r) => r.year));
if (races.length < 1172 || results.length < 27000 || drivers.length < 900) throw new Error('The dataset looks incomplete. Nothing was changed.');

// Next season: published in the F1DB repository before the first race, so before it reaches a release.
const yml = (t) => Object.fromEntries(t.split('\n').map((l) => l.match(/^(\w+): *(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^(['"])(.*)\1$/, '$2')]));
const next = []; let nextLineup = null;
if (!races.some((r) => r.year === season + 1)) {
  // Only that folder of the repository is downloaded.
  const at = join(tmpdir(), `f1db-${process.pid}`); const git = (...a) => execFileSync('git', a, { cwd: at, stdio: ['ignore', 'pipe', 'inherit'] }); const Y = join(at, `src/data/seasons/${season + 1}`);
  mkdirSync(at, { recursive: true }); git('clone', '-q', '--depth', '1', '--filter=blob:none', '--sparse', `https://github.com/${REPO}.git`, '.'); git('sparse-checkout', 'set', `src/data/seasons/${season + 1}`);
  if (existsSync(join(Y, 'races'))) for (const name of readdirSync(join(Y, 'races')).sort()) next.push(yml(readFileSync(join(Y, 'races', name, 'race.yml'), 'utf8')));
  const grid = next.length && existsSync(join(Y, 'entrants.yml')) && readFileSync(join(Y, 'entrants.yml'), 'utf8'); rmSync(at, { recursive: true, force: true });
  if (grid) for (const e of grid.split(/^- entrantId:/m).slice(1)) { const t = e.match(/constructorId: (\S+)/)?.[1]; const l = e.split('- driverId:').slice(1).filter((d) => !/testDriver: *true/.test(d)).map((d) => d.trim().split(/\s/)[0]); if (t && l.length) (nextLineup ??= {})[t] = l; }
}

const sessions = (r) => [['Practice 1', 'freePractice1'], ['Practice 2', 'freePractice2'], ['Practice 3', 'freePractice3'], ['Sprint qualifying', 'sprintQualifying'], ['Sprint', 'sprintRace'], ['Qualifying', 'qualifying']].filter(([, k]) => r[`${k}Date`]).map(([n, k]) => [n, r[`${k}Date`], r[`${k}Time`] || null]).sort((a, b) => `${a[1]}${a[2]}`.localeCompare(`${b[1]}${b[2]}`));
const race = (r) => ({ id: +r.id, y: r.year ?? season + 1, r: +r.round, d: r.date, t: r.time || null, gp: r.grandPrixId, name: r.officialName, c: r.circuitId, l: r.circuitLayoutId, km: +r.courseLength, turns: +r.turns, laps: +r.laps, dist: +r.distance, ...((r.year ?? season + 1) >= season ? { s: sessions(r) } : {}) });
save('races', [...races.map(race), ...next.map(race).sort((a, b) => a.r - b.r)]);

// One row per classified car: position, driver, team, number, laps, time or gap or reason, points, grid.
const byRace = group(results, 'raceId'); const quali = group(read('races-qualifying-results'), 'raceId'); const sprint = group(read('races-sprint-race-results'), 'raceId'); const fast = group(read('races-fastest-laps'), 'raceId');
const row = (x) => [x.positionText, x.driverId, x.constructorId, x.driverNumber, x.laps, x.positionNumber === 1 ? x.time : x.gap || x.time || x.reasonRetired || null, x.points ?? 0, x.gridPositionText, ...(x.sharedCar ? [1] : [])];
const order = (l) => [...l].sort((a, b) => a.positionDisplayOrder - b.positionDisplayOrder);
save('results', Object.fromEntries(Object.entries(byRace).map(([id, l]) => {
  const pole = l.find((x) => x.polePosition); const f = fast[id]?.find((x) => x.positionNumber === 1); const q = quali[id] && order(quali[id])[0];
  return [id, { r: order(l).map(row), ...(pole ? { p: [pole.driverId, q?.driverId === pole.driverId ? q.q3 || q.q2 || q.time || q.q1 : null] } : {}), ...(f ? { f: [f.driverId, f.time, f.lap, f.timeMillis, f.constructorId] } : {}), ...(sprint[id] ? { s: order(sprint[id]).filter((x) => x.points).map(row) } : {}) }];
})));

const st = (n, id) => { const m = {}; for (const x of read(n)) (m[x.year] ??= []).push([x.positionText, x[id], x.points, x.championshipWon ? 1 : 0, ...(id === 'constructorId' ? [x.engineManufacturerId] : [])]); return m; };
save('standings', { drivers: st('seasons-driver-standings', 'driverId'), teams: st('seasons-constructor-standings', 'constructorId') });

const run = (x) => ({ titles: x.totalChampionshipWins, entries: x.totalRaceEntries, starts: x.totalRaceStarts, wins: x.totalRaceWins, podiums: x.totalPodiums, points: x.totalPoints, poles: x.totalPolePositions, fl: x.totalFastestLaps, best: x.bestRaceResult, champ: x.bestChampionshipPosition });
save('drivers', Object.fromEntries(drivers.filter((d) => d.totalRaceEntries).map((d) => [d.id, { name: d.name, last: d.lastName, abbr: d.abbreviation, no: d.permanentNumber, born: d.dateOfBirth, died: d.dateOfDeath, place: d.placeOfBirth, birth: d.countryOfBirthCountryId, nat: d.nationalityCountryId, ...run(d), sprints: d.totalSprintRaceWins, dotd: d.totalDriverOfTheDay, slams: d.totalGrandSlams }])));
const chron = group(read('constructors-chronology'), 'parentConstructorId');
save('teams', Object.fromEntries(teams.filter((t) => t.totalRaceEntries).map((t) => [t.id, { name: t.name, full: t.fullName, country: t.countryId, ...run(t), one2: t.total1And2Finishes, line: (chron[t.id] ?? []).sort((a, b) => a.positionDisplayOrder - b.positionDisplayOrder).map((c) => [c.constructorId, c.yearFrom, c.yearTo]) }])));
const line = (n, id) => { const m = {}; for (const x of read(n)) if (x.totalRaceEntries) (m[x[id]] ??= []).push([x.year, x.positionText, x.totalRaceStarts, x.totalRaceWins, x.totalPodiums, x.totalPolePositions, x.totalPoints]); return m; };
save('years', { drivers: line('seasons-drivers', 'driverId'), teams: line('seasons-constructors', 'constructorId') });
// Who raced for whom this season, counted from the results: entry lists mark some stand-ins as test drivers.
const lineup = {}; for (const x of results) if (x.year === season && !['DNS', 'DNQ', 'DNPQ', 'DNP'].includes(x.positionText)) { const l = (lineup[x.constructorId] ??= []); const d = l.find((e) => e[0] === x.driverId); if (d) { d[1]++; d[2] = x.driverNumber; } else l.push([x.driverId, 1, x.driverNumber]); }
for (const l of Object.values(lineup)) l.sort((a, b) => b[1] - a[1]);
save('lineup', lineup); save('next-lineup', nextLineup ?? {});

const layouts = read('circuits-layouts'); const circuits = read('circuits');
save('circuits', circuits.map((c) => ({ id: c.id, full: c.fullName, old: c.previousNames ?? [], type: c.type, dir: c.direction, place: c.placeName, country: c.countryId, geo: [c.latitude, c.longitude], km: c.length, turns: c.turns, held: c.totalRacesHeld, layouts: layouts.filter((l) => l.circuitId === c.id).map((l) => ({ id: l.id, km: l.length, turns: l.turns, now: l.effective })) })));
// Circuit outlines rarely change, so only new ones are downloaded.
const file = join(OUT, 'outlines.json'); const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const svgDir = process.env.F1DB_SVG; const todo = layouts.filter((l) => !old[l.id]);
for (let i = 0; i < todo.length; i += 10) await Promise.all(todo.slice(i, i + 10).map(async ({ id }) => {
  const svg = svgDir ? readFileSync(join(svgDir, `${id}.svg`), 'utf8') : await (await get(`${RAW}/assets/circuits/black/${id}.svg`)).text();
  const d = svg.match(/ d="([^"]+)"/)?.[1]; if (!d || !/^[\d\s.,a-zA-Z-]+$/.test(d)) throw new Error(`No outline in ${id}.svg`);
  old[id] = d.trim();
}));
save('outlines', old);

const used = new Set([...drivers.map((d) => d.nationalityCountryId), ...teams.map((t) => t.countryId), ...circuits.map((c) => c.countryId)]);
save('countries', Object.fromEntries(read('countries').filter((c) => used.has(c.id) || drivers.some((d) => d.totalRaceEntries && d.countryOfBirthCountryId === c.id)).map((c) => [c.id, [c.name, c.demonym, c.alpha2Code]])));
save('gps', Object.fromEntries(read('grands-prix').map((g) => [g.id, [g.name, g.fullName, g.totalRacesHeld]])));
save('meta', { season, next: next.length ? season + 1 : null, release: rel.tag_name, updated: rel.published_at });

// What changed since the version that is online, for the Control Center. A suspicious drop stops the build and the site stays as it is.
const kept = (n) => JSON.parse(readFileSync(join(OUT, `${n}.json`), 'utf8')); const now = ledger(Object.fromEntries(['races', 'results', 'standings', 'drivers', 'teams', 'circuits', 'gps', 'meta'].map((n) => [n, kept(n)])));
const [before, was] = await Promise.all([live('ledger.json'), live('status.json')]); const built = new Date().toISOString(); const g = guard(now, before, was?.review, built);
// The newest article is a source too: the monitor sees latest.json change in the repository and the next cycle publishes it.
const latest = JSON.parse(readFileSync(join(ROOT, 'src/content/news/latest.json'), 'utf8')).slug; g.cats.news = [readdirSync(join(ROOT, 'src/content/news')).filter((f) => f.endsWith('.md')).length + Object.keys(JSON.parse(readFileSync(join(ROOT, 'src/data/news-frozen.json'), 'utf8'))).length, was?.sources && was.sources[NEWS] !== latest && latest ? 1 : 0];
const sources = { [RELEASE]: tag, [NEWS]: latest }; if (next.length) sources[calendar(season + 1)] = await probe(calendar(season + 1));
const data = join(ROOT, 'public/data'); mkdirSync(data, { recursive: true }); writeFileSync(join(data, 'ledger.json'), JSON.stringify(now)); writeFileSync(join(data, 'status.json'), JSON.stringify({ built, sources, next: now.next, cats: g.cats, changes: g.changes.slice(0, 200), review: g.review }));
console.log(`Status: ${g.changes.length} changes, ${g.review.length} to review`);
