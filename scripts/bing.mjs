// Tells Bing (IndexNow) which pages are new or changed since the last notice it accepted. Bing refuses the addresses of Cloudflare, so this runs on GitHub.
// Use: node scripts/bing.mjs <state.json>. The file remembers the last notice; the published list of pages (data/pages.json) has the date of each change.
import { readFile, writeFile, readdir } from 'node:fs/promises'; import { pathToFileURL } from 'node:url'; import { SITE } from '../src/lib/site.mjs';
export async function tell({ state = {}, site = SITE, key, now = new Date().toISOString(), fetcher = fetch }) {
  const get = async (u) => { const r = await fetcher(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${new URL(u).pathname}: HTTP ${r.status}`); return r; };
  try {
    if ((await (await get(`${site}/${key}.txt`)).text()).trim() !== key) throw new Error('the site does not serve the key');
    const since = state.built ?? 0, list = Object.entries(await (await get(`${site}/data/pages.json?t=${Date.parse(now)}`)).json()).filter(([p, v]) => p.endsWith('/') && Date.parse(v[1]) > since); if (!list.length) return state.error ? { ...state, error: undefined } : null;
    const built = Math.max(...list.map(([, v]) => Date.parse(v[1]))); const r = await fetcher('https://www.bing.com/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList: list.map(([p]) => site + p).slice(0, 10000) }), signal: AbortSignal.timeout(30000) });
    if (![200, 202].includes(r.status)) throw new Error(`Bing: HTTP ${r.status}`); return { built, t: now, count: list.length, status: r.status };
  } catch (e) { return { ...state, error: e.message, tried: now }; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2]; if (!file) throw new Error('Use: node scripts/bing.mjs <state.json>'); const state = JSON.parse(await readFile(file, 'utf8').catch(() => '{}')); const key = (await readdir(new URL('../public/', import.meta.url))).find((f) => /^[0-9a-f]{32}\.txt$/.test(f)).slice(0, -4);
  const next = await tell({ state, key }); if (next) await writeFile(file, `${JSON.stringify(next)}\n`); console.log(next ? JSON.stringify(next) : 'Nothing new since the last notice');
}
