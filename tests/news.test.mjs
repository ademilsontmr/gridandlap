// The daily articles: what the checker refuses, how Markdown becomes a page and how searches are ranked.
import test from 'node:test'; import assert from 'node:assert/strict'; import { check, MIN } from '../scripts/news.mjs'; import { rank, key } from '../scripts/trends.mjs'; import { render, count, parse } from '../src/lib/article.mjs';
const known = { driver: new Set(['a-b', 'c-d']), team: new Set(['x']), circuit: new Set(['z']), topics: new Set(['rules', 'x']), subjects: ['rules'], pages: new Set(['/drivers/a-b/', '/circuits/z/', '/news/rules/old/', '/standings/', '/teams/x/', '/schedule/', '/records/']) };
const para = (i) => Array.from({ length: 12 }, (_, k) => `Fact ${i} number ${k} gives the reader one clear and useful detail about the race.`).join(' ');
const META = { topic: 'rules', slug: 'f1-tires', title: 'F1 tires explained', h1: 'F1 tires: what each color means', short: 'F1 tires', description: 'F1 tires come in several colors, and each one has a job. See what they mean, how long they last and which rules every team must follow in a dry race.', lede: 'Three colors for dry races and two for rain.', published: '2027-01-02', edition: 1, season: 2027, keyword: 'F1 tires', secondary: ['a', 'b', 'c'], intent: 'informational', demand: '22, US/GB', drivers: ['a-b'], teams: [], circuits: ['z'], big: ['5', 'types of tire'], art: { drivers: ['a-b'] }, sources: [['One', 'https://www.fia.com/a'], ['Two', 'https://www.pirelli.com/b']], own: [['/standings/', 'Standings']] };
const BODY = `F1 tires have five types. [A B](/drivers/a-b/) used three. ${para(1)}\n\n## One\n\nSee [the track](/circuits/z/). ${para(2)}\n\n## Two\n\nSee [the old story](/news/rules/old/). ${para(3)}\n\n## Three\n\nThe [table](/standings/) shows it. ${para(4)}\n\nTable: Points\n\n| Driver | Points |\n| --- | --- |\n| A B | 10 |\n`;
const file = (m = {}, b = BODY) => `---\n${Object.entries({ ...META, ...m }).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---\n${b}`; const run = (m, b, o = {}) => check(file(m, b), { known, today: '2027-01-02', others: [], ...o }).join('\n');
const other = (m) => ({ meta: { ...META, slug: 'o', title: 'o', h1: 'o', description: 'o', lede: 'o', keyword: 'other', big: ['1', 'x'], art: { teams: ['x'] }, ...m }, body: 'Nothing.' });
test('a complete article passes', () => { assert.ok(count(BODY) >= MIN, String(count(BODY))); assert.equal(run(), ''); });
test('short, padded, copied or invented-looking articles are refused', () => {
  assert.match(run({}, BODY.replace(para(4), '')), /more than 600/); assert.match(run({}, `${BODY}\nIn conclusion, that is all.`), /padding/); assert.match(run({}, `${BODY}\n${para(1)}`), /repeated/); assert.match(run({}, BODY, { others: [{ ...other({}), body: para(2) }] }), /copied/); assert.match(run({ keyword: 'pit stop' }), /h1 must contain/);
  assert.match(run({ sources: META.sources.slice(0, 1) }), /sources: use 2/); assert.match(run({ sources: [META.sources[0], ['x', 'https://fia.com/c']] }), /different sites/); assert.match(run({ sources: [META.sources[0], ['x', 'https://en.wikipedia.org/wiki/x']] }), /not accepted/); assert.match(run({ drivers: ['zz'] }), /unknown driver/);
});
test('internal links are balanced and the picture is unique', () => {
  assert.match(run({}, BODY.replace('[the old story](/news/rules/old/)', 'it')), /4 to 8/); assert.match(run({}, BODY.replace('/circuits/z/', '/circuits/q/')), /does not exist/); assert.match(run({}, BODY.replace('/standings/', '/drivers/a-b/')), /only once/);
  assert.match(run({}, BODY, { others: [other({ big: META.big, art: META.art })] }), /must be unique/); assert.match(run({}, BODY, { others: [other({ art: META.art })] }), /last 2 articles/);
});
test('two articles a day, never three, and no keyword twice', () => {
  assert.match(run({}, BODY, { others: [other({})] }), /edition must be 2/); assert.equal(run({ edition: 2 }, BODY, { others: [other({})] }), ''); assert.match(run({ edition: 3 }, BODY, { others: [other({}), other({})] }), /already 2/); assert.match(run({ published: '2027-01-01' }), /today/); assert.match(run({}, BODY, { others: [other({ published: '2027-01-01', keyword: 'tires F1' })] }), /keyword is already/);
});
test('Markdown becomes the markup of the site', () => {
  const h = render(parse(file()).body, (x) => (x === 'A B' ? '<b>badge</b>' : null)); assert.match(h, /<caption>Points<\/caption>/); assert.match(h, /<th scope="row"><b>badge<\/b><\/th><td>10<\/td>/); assert.ok(!h.includes('Table: ')); assert.match(h, /<a href="\/drivers\/a-b\/">A B<\/a>/); assert.match(render('[x](https://a.b/c)'), /rel="noopener"/);
});
test('searches are ranked by place and market, without games and gossip', () => {
  const l = rank([{ q: 'f1 2027 calendar', market: 'us', pos: 1 }, { q: 'f1 calendar 2027', market: 'gb', pos: 0 }, { q: 'f1 2027 game', market: 'us', pos: 0 }, { q: 'f1 tires', market: 'us', pos: 5 }], [{ q: 'lando norris', traffic: 20000, geo: 'GB' }], new Set([key('F1 tires')])); assert.deepEqual(l.map((x) => x.keyword), ['lando norris', 'f1 calendar 2027', 'f1 tires']); assert.equal(l[2].used, true); assert.match(l[0].trending, /20000/);
});
