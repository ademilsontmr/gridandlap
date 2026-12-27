// Runs after the build. A page gets a new date only when its own content changed, so the sitemap and the structured data tell search
// engines the truth. It also keeps the list of pages created or updated in the last days, for the Control Center.
import { readdir, readFile, writeFile } from 'node:fs/promises'; import { createHash } from 'node:crypto'; import { pathToFileURL } from 'node:url'; import { execFileSync } from 'node:child_process'; import { live } from './guard.mjs'; import { SITE } from '../src/lib/site.mjs';
const STAMP = /"dateModified":"(\d{4}-\d\d-\d\d)"/; const unescape = (s) => s.replace(/&#38;|&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;|&#34;/g, '"');
/** The content of a page: title, description, text and links of its main part. The header, the footer, the styles and the share buttons under the title do not count. */
export const content = (html) => [html.match(/<title>.*?<\/title>/s)?.[0], html.match(/<meta name="description"[^>]*>/)?.[0], (html.match(/<main[\s\S]*<\/main>/)?.[0] ?? html).replace(/<div class="hs"[\s\S]*?<\/ul>[\s\S]*?<\/div>/, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]*?(?:(href|src)="([^"]*)")?[^>]*>/g, (m, a, b) => (b ? ` ${b} ` : ' ')).replace(/\/_astro\/[^\s"]+/g, '').replace(/\s+/g, ' ')].join('\n');
/** `data` is the date of the data, which every page starts with. Articles have a date of their own and keep it. */
export function settle(html, now, prev, data) {
  const hash = createHash('sha256').update(content(html)).digest('base64url').slice(0, 12); const changed = !prev || prev[0] !== hash; const at = changed ? now : prev[1]; const own = html.match(STAMP)?.[1];
  return { html: own === data && prev ? html.replace(STAMP, `"dateModified":"${at.slice(0, 10)}"`) : html, entry: [hash, at], changed };
}
const KEPT = 15 * 864e5, LIST = 40; // one day more than the panel shows; long lists keep their total and the first 40 pages
const event = (t, isNew, why, paths, titles, more = {}) => ({ t, new: isNew, why, n: paths.length, pages: paths.slice(0, LIST).map((p) => [p, titles[p] ?? p]), ...more });
export function reason(cats = {}) { const N = { results: 'resultados', standings: 'classificação', schedule: 'calendário', drivers: 'pilotos', teams: 'equipes', circuits: 'circuitos' }; const l = Object.entries(N).filter(([k]) => cats[k]?.[1]).map(([k, x]) => `${x} (${cats[k][1]})`); return l.length ? `Dados novos: ${l.join(', ')}` : null; }
export function chronicle({ prev, old, changed, titles, now, cats, sha = null, note = null }) {
  const events = prev?.events ? [...prev.events] : []; const list = changed.filter((p) => p !== '/404.html');
  if (!old) return { t: now, sha, events: [event(now, true, 'Primeira publicação do site', list, titles, { by: 'person', note, sha })] };
  const person = Boolean(sha && prev?.sha && sha !== prev.sha); const who = !sha || !prev?.sha ? {} : person ? { by: 'person', note, sha } : { by: 'robot' }; const data = reason(cats); const why = person ? `Mudança no site${data ? `. ${data}` : ''}` : data ?? 'Conteúdo recalculado';
  const fresh = list.filter((p) => !old[p]), upd = list.filter((p) => old[p]); const posts = fresh.filter((p) => /^\/news\/(?!page\/)[^/]+\/[^/]+\/$/.test(p)), rest = fresh.filter((p) => !posts.includes(p));
  if (posts.length) events.push(event(now, true, 'Artigo novo', posts, titles, who)); if (rest.length) events.push(event(now, true, person ? why : 'Página criada nesta publicação', rest, titles, who)); if (upd.length) events.push(event(now, false, why, upd, titles, who));
  return { t: now, sha: sha ?? prev?.sha ?? null, events: events.filter((x) => Date.parse(now) - Date.parse(x.t) <= KEPT).sort((a, b) => b.t.localeCompare(a.t)) };
}
async function main() {
  const D = new URL('../dist/', import.meta.url); const json = async (n) => JSON.parse(await readFile(new URL(`data/${n}`, D), 'utf8')); const status = await json('status.json'); const now = status.built; const data = JSON.parse(await readFile(new URL('../src/data/generated/meta.json', import.meta.url), 'utf8')).updated.slice(0, 10);
  const [old, prev] = await Promise.all([live('pages.json'), live('history.json')]); const pages = {}, changed = [], titles = {};
  for (const f of (await readdir(D, { recursive: true })).filter((x) => x.endsWith('.html')).sort()) {
    const path = '/' + f.replace(/index\.html$/, ''); const file = new URL(f, D); const html = await readFile(file, 'utf8'); const r = settle(html, now, old?.[path], data); titles[path] = unescape(html.match(/<title>(.*?)<\/title>/s)?.[1] ?? path);
    if (r.html !== html) await writeFile(file, r.html); pages[path] = r.entry; if (r.changed) changed.push(path);
  }
  const map = new URL('sitemap.xml', D); if (old) await writeFile(map, (await readFile(map, 'utf8')).replace(/<loc>([^<]*)<\/loc><lastmod>([^<]*)/g, (m, u, d) => (d === data && pages[u.slice(SITE.length)] ? `<loc>${u}</loc><lastmod>${pages[u.slice(SITE.length)][1].slice(0, 10)}` : m)));
  let note = null; try { note = execFileSync('git', ['log', '-1', '--format=%s'], { encoding: 'utf8' }).trim(); } catch { /* the message is optional */ }
  const put = (n, x) => writeFile(new URL(`data/${n}`, D), JSON.stringify(x)); await put('pages.json', pages); await put('status.json', { ...status, pages: { total: Object.keys(pages).length, changed: changed.length } }); await put('history.json', chronicle({ prev, old, changed, titles, now, cats: status.cats, sha: process.env.CF_PAGES_COMMIT_SHA, note }));
  console.log(`Pages: ${changed.length} changed, ${Object.keys(pages).length - changed.length} untouched`);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
