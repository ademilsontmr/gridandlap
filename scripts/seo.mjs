// SEO tools for the articles, free and without an account.
//   node scripts/seo.mjs brief "f1 tires"                      before writing: the related searches and the questions people type in Google, in English
//   node scripts/seo.mjs audit src/content/news/<slug>.md      after writing: a score from 0 to 100 and what to improve
import { readFile } from 'node:fs/promises'; import { pathToFileURL } from 'node:url'; import { parse, plain, count } from '../src/lib/article.mjs';
const low = (s) => String(s).toLowerCase().replace(/[’']/g, "'"); const STOP = new Set('a an the of in on at for to and or is are was were be do does did how what when why who which where with from by it its this that you your'.split(' '));
const stem = (w) => w.replace(/(ies)$/, 'y').replace(/(?<=[^s])s$/, ''); const terms = (s) => low(s).split(/[^\p{L}\p{N}]+/u).filter((w) => w && !STOP.has(w)).map(stem);
/** Share of the words of a search that the text has. */
export const covers = (text, q) => { const T = new Set(terms(text)), l = terms(q); return l.length ? l.filter((w) => T.has(w)).length / l.length : 1; };
const syllables = (w) => Math.max(1, (w.toLowerCase().replace(/[^a-z]/g, '').replace(/e$/, '').match(/[aeiouy]+/g) ?? []).length);
/** Flesch reading ease: 60 or more is plain English. */
export function ease(text) { const s = text.split(/[.!?]+(?:\s|$)/).filter((x) => /[a-z]/i.test(x)), w = text.split(/\s+/).filter((x) => /[a-z]/i.test(x)); return w.length ? Math.round(206.835 - 1.015 * (w.length / s.length) - 84.6 * (w.reduce((n, x) => n + syllables(x), 0) / w.length)) : 0; }
/** Each item: [points, passed, advice]. */
export function audit(raw) {
  const { meta, body } = parse(raw); const kw = low(meta.keyword), text = plain(body), prose = plain(body.replace(/^#+ .*$/gm, '').replace(/^[-*] /gm, '')); const heads = [...body.matchAll(/^#{2,3} (.+)$/gm)].map((m) => m[1]); const paras = body.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p && !/^(#|\||[-*] |\d+\. |Table: )/.test(p)); const first = plain(paras[0] ?? ''); const n = count(body);
  const longest = Math.max(...paras.map(count)); const parts = body.split(/^## /m).slice(1).map((x) => [x.split('\n')[0], count(x)]); const thin = parts.filter(([, c]) => c < 40), fat = parts.filter(([, c]) => c > 350); const S = prose.split(/(?<=[.!?])\s+/).filter((x) => count(x)); const long = S.filter((x) => count(x) > 30).length; const e = ease(prose); const anchors = [...body.matchAll(/\[([^\]]+)\]\(/g)].map((m) => low(m[1])); const poor = anchors.filter((a) => /^(here|click here|this|this page|read more|link|more)$/.test(a)); const miss = meta.secondary.filter((q) => covers(text, q) < 0.75); const front = low(meta.title).indexOf(terms(kw)[0]);
  const A = [
    [10, covers(meta.title, kw) === 1, `title: use every word of the keyword “${meta.keyword}”`], [4, front >= 0 && front <= 25, 'title: put the keyword near the beginning'], [4, meta.title.length >= 35, `title has ${meta.title.length} characters: use 35 to 60, with a detail that makes people click`],
    [6, covers(meta.slug, kw) >= 0.75, 'slug: use the words of the keyword'], [6, meta.slug.split('-').length <= 8, 'slug: 8 words at most'], [8, heads.some((h) => covers(h, kw) >= 0.6), 'headings: at least one ## or ### with the main words of the keyword'],
    [10, count(first) <= 80 && covers(first, kw) === 1, `first paragraph has ${count(first)} words: answer the search in 80 or fewer, with the words of the keyword`], [14, !miss.length, `secondary searches not answered in the text: ${miss.join('; ')}`], [8, heads.some((h) => /\?$/.test(h) || /^(how|what|when|why|who|where|which)\b/i.test(h)), 'headings: answer at least one question people search for, with the question as the heading'],
    [8, e >= 50, `reading ease is ${e}: 50 or more is needed; use shorter sentences and simpler words`], [5, long <= S.length * 0.12, `${long} sentences have more than 30 words`], [5, longest <= 110, `the longest paragraph has ${longest} words: 110 at most`],
    [6, !thin.length && !fat.length, `uneven sections: ${[...thin.map(([h, c]) => `“${h}” has only ${c} words`), ...fat.map(([h, c]) => `“${h}” has ${c} words, divide it`)].join('; ')}`], [3, /^(\||[-*] |\d+\. )/m.test(body), 'add a table or a list with the key facts: Google can show it in the results'], [3, !poor.length, `links with empty words: ${poor.join(', ')}`],
  ]; return { score: A.reduce((s, [p, ok]) => s + (ok ? p : 0), 0), todo: A.filter(([, ok]) => !ok).map(([p, , m]) => `${m} (${p} points)`), words: n, ease: e };
}
export const PASS = 85;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function brief(keyword, fetcher = fetch) {
  const forms = [keyword, `${keyword} `, `how ${keyword}`, `what ${keyword}`, `why ${keyword}`, `when ${keyword}`, `who ${keyword}`, `is ${keyword}`, `${keyword} vs`, `${keyword} explained`]; const hits = {}, errors = [];
  for (const q of forms) for (const gl of ['us', 'gb']) { try { const r = await fetcher(`https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=${gl}&q=${encodeURIComponent(q)}`, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; site-build)' }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); const [, l] = await r.json(); l.forEach((x, i) => { hits[x] = (hits[x] ?? 0) + 10 - Math.min(i, 9); }); } catch (e) { errors.push(e.message); } await wait(50); }
  const l = Object.entries(hits).sort((a, b) => b[1] - a[1]).map(([q]) => q).filter((q) => q !== low(keyword)); const ask = /^(how|what|why|when|who|where|which|is|are|do|does|can|will)\b/; return { questions: l.filter((q) => ask.test(q)).slice(0, 12), related: l.filter((q) => !ask.test(q)).slice(0, 20), errors };
}
async function main([cmd, x]) {
  if (cmd === 'brief' && x) { const b = await brief(x); if (b.errors.length > 10) throw new Error(`Google did not answer: ${b.errors[0]}`); console.log(`Searches around “${x}”, most common first. Use only those the article can answer with confirmed facts.\nQuestions:\n${b.questions.map((q) => `- ${q}`).join('\n') || '- none'}\nRelated:\n${b.related.map((q) => `- ${q}`).join('\n') || '- none'}`); return; }
  if (cmd === 'audit' && x) { const r = audit(await readFile(x, 'utf8')); console.log(`SEO score: ${r.score} of 100 (${PASS} needed). ${r.words} words, reading ease ${r.ease}.${r.todo.length ? `\n${r.todo.map((t) => `- ${t}`).join('\n')}` : ''}`); if (r.score < PASS) process.exit(1); return; }
  throw new Error('Use: node scripts/seo.mjs brief "<keyword>", or audit <file>');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2));
