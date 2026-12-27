// Saves the text of new articles in src/data/news-frozen.json. An article already there stays as it is; `npm run freeze -- <slug>` writes it again.
import { registerHooks } from 'node:module'; import { readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
registerHooks({ load: (u, c, n) => (u.startsWith('file:') && u.endsWith('.json') ? { format: 'module', shortCircuit: true, source: `export default ${readFileSync(fileURLToPath(u), 'utf8')}` } : n(u, c)) });
const F = new URL('../src/data/news-frozen.json', import.meta.url); const old = JSON.parse(readFileSync(F, 'utf8')); for (const slug of process.argv.slice(2)) delete old[slug]; writeFileSync(F, JSON.stringify(old));
const { news } = await import('../src/data/news.mjs'); const out = Object.fromEntries(news.map((x) => [x.slug, x.body()])); writeFileSync(F, `${JSON.stringify(out, null, 1)}\n`); console.log(`${news.length} articles saved, ${news.filter((x) => !old[x.slug]).length} new`);
