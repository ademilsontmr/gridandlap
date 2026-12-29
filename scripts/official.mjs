// Compares the site that is online with the official pages of Formula 1: points, winners and dates. Fails when something differs or has stopped, and GitHub sends an email.
//   node scripts/official.mjs              compares the live site
//   node scripts/official.mjs <address>    compares another copy, such as http://localhost:4321
// The site reads F1DB, a volunteer database. This is the second opinion, from the source that decides.
import { pathToFileURL } from 'node:url';
const F1 = 'https://www.formula1.com/en'; const H = 36e5, DAY = 24 * H;
/** The source takes up to 13 hours after a race, so nothing is compared until this time has passed. */
export const GRACE = 36 * H; export const BUILD_MAX = 3 * DAY;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const text = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\u00a0/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;|&#39;|&rsquo;/g, "'").replace(/\s+/g, ' ').trim();
/** Rows of the first table, as lists of cells. */
export const rows = (h) => [...h.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => text(c[1]))).filter((r) => r.length);
/** A name without accents, the three-letter code or "Jr.", so both sites write it the same way. */
export const plain = (s) => s.replace(/ [A-Z]{3}$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\bjr\b\.?/g, '').replace(/[^a-z]/g, '');
const TEAM = { redbullracing: 'redbull', haasfteam: 'haas', haasf1team: 'haas' }; const crew = (s) => TEAM[plain(s)] ?? plain(s);
/** "Nov 21" of a season as 2026-11-21. */
export const day = (s, y) => { const m = s.match(/^([A-Z][a-z]{2})[a-z]? (\d{1,2})$/); const i = m ? MON.indexOf(m[1]) : -1; return i < 0 ? null : `${y}-${String(i + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`; };

export const officialPoints = (h, team = false) => Object.fromEntries(rows(h).map((r) => [(team ? crew : plain)(r[1]), +r.at(-1)]).filter(([k, v]) => k && Number.isFinite(v)));
export const officialRaces = (h, y) => rows(h).map((r) => ({ d: day(r[1], y), who: plain(r[2]) })).filter((r) => r.d && r.who);
/** The calendar: round and last day of the weekend, which is the day of the race. */
export const officialDates = (h, y) => { const o = {}; for (const m of text(h).matchAll(new RegExp(`Round (\\d{1,2}) (?:(?!Round \\d|Testing ).){3,200}? ${y} \\d{2}(?: [A-Z][a-z]{2,3})? - (\\d{2}) ([A-Z][a-z]{2,3})\\b`, 'g'))) { const d = day(`${m[3]} ${m[2]}`, y); if (d) o[+m[1]] ??= d; } return o; };

export const sitePoints = (ledger, kind) => Object.fromEntries(Object.entries(ledger.points[kind]).map(([id, n]) => [(kind === 'teams' ? crew : plain)(ledger.names[id] ?? id), n]));
/** Day of the race as a reader sees it, from the season or schedule table. */
export const siteDates = (h, y) => { const o = []; for (const r of h.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) { const u = r[1].match(new RegExp(`href="/races/${y}/([\\w-]+)/"`))?.[1]; if (!u || o.some((x) => x.u === u)) continue; const t = text(r[1]); const n = +(t.match(/^\d+/)?.[0] ?? 0); const s = t.match(/([A-Z][a-z]{2}) (\d{1,2})(?:–(?:([A-Z][a-z]{2}) )?(\d{1,2}))?/); if (n && s) o.push({ u, n, d: day(`${s[3] ?? s[1]} ${s[4] ?? s[2]}`, y) }); } return o; };

/** Everything that differs between two sets of points. */
export function diff(name, ours, theirs) {
  const P = []; if (!Object.keys(theirs).length) return [`${name}: não consegui ler a página oficial; ela pode ter mudado de formato`];
  for (const k of new Set([...Object.keys(ours), ...Object.keys(theirs)])) if ((ours[k] ?? 0) !== (theirs[k] ?? 0)) P.push(`${name}: ${k} tem ${ours[k] ?? 'nada'} no site e ${theirs[k] ?? 'nada'} na Fórmula 1`);
  return P;
}
/** The whole comparison. `get(url)` returns the text of a page and `json(url)` an object. */
export async function compare({ site, data = site, now = Date.now(), get, json }) {
  const P = [], seen = []; const [ledger, status, news] = await Promise.all([json(`${data}/data/ledger.json`), json(`${data}/data/status.json`), get(`${site}/news/`)]); const y = ledger.season;
  // Has anything stopped?
  if (now - Date.parse(status.built) > BUILD_MAX) P.push(`O site não é montado desde ${status.built.slice(0, 10)}`); const last = [...news.matchAll(/datetime="(\d{4}-\d\d-\d\d)/g)].map((m) => m[1]).sort().at(-1);
  // The page shows only the day. Two articles a day are due, so a whole day without one is a stop.
  if (!last) P.push('Não achei a data do artigo mais novo em /news/'); else if (last < new Date(now - DAY).toISOString().slice(0, 10)) P.push(`Sem artigo novo desde ${last}`);
  // The season in progress, or the last one
  const [rd, rt, rr, ours] = await Promise.all([get(`${F1}/results/${y}/drivers`), get(`${F1}/results/${y}/team`), get(`${F1}/results/${y}/races`), get(`${site}/seasons/${y}/`)]);
  const theirs = officialRaces(rr, y); const done = Object.values(ledger.races).filter((r) => r[0].endsWith(` ${y}`)); const fresh = theirs.some((r) => now - Date.parse(`${r.d}T12:00:00Z`) < GRACE);
  if (fresh) seen.push('corrida recente: pontos e resultados ficam para a próxima conferência');
  else {
    P.push(...diff('Pilotos', sitePoints(ledger, 'drivers'), officialPoints(rd)), ...diff('Equipes', sitePoints(ledger, 'teams'), officialPoints(rt, true)));
    if (theirs.length !== done.length) P.push(`Corridas de ${y}: ${done.length} no site e ${theirs.length} na Fórmula 1`);
    else { const S = siteDates(ours, y); theirs.forEach((r, i) => { const [title, who] = done[i]; if (plain(who.split(' e ')[0]) !== r.who) P.push(`${title}: ${who} no site e ${r.who} na Fórmula 1`); const s = S.find((x) => x.n === i + 1); if (s && s.d !== r.d) P.push(`${title}: dia ${s.d} no site e ${r.d} na Fórmula 1`); }); if (S.length < done.length) P.push(`Só li ${S.length} datas em /seasons/${y}/`); }
    seen.push(`${y}: ${Object.keys(officialPoints(rd)).length} pilotos, ${Object.keys(officialPoints(rt, true)).length} equipes, ${theirs.length} corridas`);
  }
  // The races to come
  const c = Object.values(ledger.calendar); if (c.length) {
    const Y = +c[0][0].slice(-4); const [a, b] = await Promise.all([get(`${F1}/racing/${Y}`), get(`${site}/schedule/`)]); const O = officialDates(a, Y), all = siteDates(b, Y), S = all.slice(-c.length); const n = Object.keys(O).length;
    if (S.length < c.length) P.push(`Calendário de ${Y}: só li ${S.length} de ${c.length} corridas no site`); if (n < c.length / 2) P.push(`Calendário de ${Y}: só li ${n} corridas na Fórmula 1; a página pode ter mudado de formato`); else for (const s of S) if (O[s.n] && O[s.n] !== s.d) P.push(`Calendário de ${Y}, etapa ${s.n} (${s.u}): ${s.d} no site e ${O[s.n]} na Fórmula 1`); else if (!O[s.n]) P.push(`Calendário de ${Y}: a etapa ${s.n} (${s.u}) não está na Fórmula 1`);
    if (n > all.length) P.push(`Calendário de ${Y}: ${all.length} corridas no site e ${n} na Fórmula 1`); seen.push(`calendário de ${Y}: ${n} corridas`);
  }
  return { problems: P, seen };
}
async function main(site = 'https://gridandlap.com') {
  const load = async (u) => { for (let i = 1; ; i++) { try { const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; site-check)' }, signal: AbortSignal.timeout(25000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.text(); } catch (e) { if (i === 3) throw new Error(`${u}: ${e.message}`); await new Promise((f) => setTimeout(f, 4000 * i)); } } };
  const { problems, seen } = await compare({ site, get: load, json: async (u) => JSON.parse(await load(u)) }); for (const s of seen) console.log(`Conferido: ${s}`);
  if (problems.length) { console.error(problems.map((p) => `::error::${p}`).join('\n')); process.exit(1); } console.log('Tudo igual à Fórmula 1');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv[2]);
