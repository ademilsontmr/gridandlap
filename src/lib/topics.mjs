// The subcategories of the news. A driver, team or circuit gets a page when an article is about it, or when at least two articles concern it.
import { news } from '../data/news.mjs'; import { driver, team, circuit, metres, plural, byYear } from './data.mjs'; import next from '../data/news-2027-lineup.json';
const SUBJECT = {
  'driver-market': { name: 'Driver market', h1: 'F1 driver market', lede: 'Who drives where: seats, contracts, race numbers and new faces.', page: ['/drivers/', 'See all drivers'] },
  'car-launches': { name: 'Car launches', h1: 'F1 car launches', lede: 'Launch dates, new liveries and the tests before the season.', page: ['/teams/', 'See all teams'] },
  rules: { name: 'Rules', h1: 'F1 rules explained', lede: 'What changes in the cars and in the races, in plain words.' },
  calendar: { name: 'Calendar', h1: 'F1 calendar news', lede: 'New races, races that leave and changes of date.', page: ['/schedule/', 'See the full schedule'] },
  championship: { name: 'Title race', h1: 'F1 title race', lede: 'Points, chances and the numbers behind the two championships.', page: ['/championship-calculator/', 'Try the championship calculator'] },
  explained: { name: 'F1 explained', h1: 'F1 explained', lede: 'How Formula 1 works, in plain words: cars, tires, pit stops and teams.', page: ['/records/', 'See the records'] },
};
export const subjects = Object.keys(SUBJECT);
/** Only the drivers, teams and circuits of the coming races have enough to tell for a page of their own. */
export const current = new Set([...Object.keys(next), ...Object.values(next).flat(), ...byYear[2027].map((r) => r.c)]);
const SHORT = { portimao: 'Portimão', istanbul: 'Istanbul Park', 'spa-francorchamps': 'Spa', catalunya: 'Barcelona' }; // names of circuits that are too long for a label
const ids = (x) => [...new Set([x.topic, ...x.drivers, ...x.teams, ...(x.circuits ?? []), ...(x.also ?? [])])];
export const newsOf = (id) => news.filter((x) => ids(x).includes(id));
const build = (id) => { const l = newsOf(id), base = { id, url: `/news/${id}/`, news: l };
  if (SUBJECT[id]) return { ...base, kind: 'subject', ...SUBJECT[id] };
  const x = driver[id] ?? team[id] ?? circuit[id]; if (!x?.url) throw new Error(`News topic without a page: ${id}`); const kind = driver[id] ? 'driver' : team[id] ? 'team' : 'circuit';
  const facts = kind === 'circuit' ? [['Lap', metres(x.now.km)], ['Turns', x.now.turns], ['Races', x.held]] : [['Titles', x.titles], ['Wins', x.wins], ['Podiums', x.podiums]];
  const lede = kind === 'driver' ? `Stories about ${x.name}, a driver with ${plural(x.wins, 'win')} in Formula 1.` : kind === 'team' ? `Stories about ${x.name}: results, drivers and what comes next.` : '';
  const name = SHORT[id] ?? x.name; return { ...base, kind, name, h1: `${name} news`, lede: kind === 'circuit' ? `Stories about ${name} and its place on the calendar.` : lede, page: [x.url, kind === 'driver' ? 'Open the driver page' : kind === 'team' ? 'Open the team page' : 'Open the circuit page'], facts }; };
const all = [...new Set(news.flatMap(ids))]; const ORDER = ['subject', 'team', 'driver', 'circuit'];
export const topics = all.filter((id) => SUBJECT[id] || news.some((x) => x.topic === id) || (current.has(id) && newsOf(id).length > 1)).map(build).sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || b.news.length - a.news.length);
export const topic = Object.fromEntries(topics.map((x) => [x.id, x]));
