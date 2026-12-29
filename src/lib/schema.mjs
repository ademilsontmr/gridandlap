import { SITE, ogOf } from './site.mjs'; import { circuit, country, code, driver, team, winners, iso, lineup, meta } from './data.mjs'; import next from '../data/generated/next-lineup.json';
export const placeOf = (c) => ({ '@type': 'Place', '@id': `${SITE}${c.url}#circuit`, name: c.name, url: SITE + c.url, address: { '@type': 'PostalAddress', addressLocality: c.place, addressCountry: code(c.country) }, geo: { '@type': 'GeoCoordinates', latitude: c.geo[0], longitude: c.geo[1] } });
export const person = (id) => { const d = driver[id]; return { '@type': 'Person', name: d.name, ...(d.url ? { '@id': `${SITE}${d.url}#driver`, url: SITE + d.url } : {}) }; };
export const crew = (id) => { const t = team[id]; return { '@type': 'SportsTeam', name: t.name, sport: 'Formula 1', ...(t.url ? { '@id': `${SITE}${t.url}#team`, url: SITE + t.url } : {}) }; };
// The teams of a race: those in its result, or the ones entered for a season that has not been run yet.
const entrants = (r) => (r.res ? [...new Set(r.res.r.map((x) => x[2]))] : Object.keys(r.y === meta.season ? lineup : next));
export const event = (r, full = false) => { const c = circuit[r.c]; const w = r.res && winners(r); return {
  '@type': 'SportsEvent', '@id': `${SITE}${r.url}#event`, name: `${r.y} ${r.title}`, url: SITE + r.url, sport: 'Formula 1', startDate: iso(r.u, r.t), endDate: r.u, eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', location: placeOf(c), image: [SITE + ogOf(r.url)],
  description: r.res ? `Round ${r.r} of the ${r.y} Formula 1 season at ${c.name}, won by ${w.map((x) => driver[x[1]].name).join(' and ')}.` : `Round ${r.r} of the ${r.y} Formula 1 season at ${c.name}, ${country(c.country)}.`,
  organizer: { '@type': 'Organization', name: 'Fédération Internationale de l’Automobile', url: 'https://www.fia.com/' }, performer: entrants(r).filter((x) => team[x]).map((x) => (full ? crew(x) : { '@type': 'SportsTeam', name: team[x].name, sport: 'Formula 1' })),
  ...(full ? { ...(r.res ? { competitor: r.res.r.slice(0, 10).map((x) => person(x[1])) } : {}) } : {}) }; };
export const items = (name, l) => ({ '@type': 'ItemList', name, numberOfItems: l.length, itemListElement: l.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, url: SITE + u })) });
