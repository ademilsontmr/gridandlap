// Small tools for the long texts: a steady choice between wordings, a word count, and one link per address.
import { driver, team } from './data.mjs';
export const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
// The same page always gets the same wording; neighboring pages get different ones.
export const picker = (seed) => { let i = 0; return (...l) => l[hash(`${seed}/${i++}`) % l.length]; };
export const plain = (h) => h.replace(/<[^>]*>/g, ' ').replace(/&[^;]+;/g, ' '); export const words = (h) => plain([h].flat(9).join(' ')).split(/\s+/).filter((x) => /\w/.test(x)).length;
export const tidy = (x) => x.replace(/ {2,}/g, ' ').replace(/ ([,.;:])/g, '$1').replace(/Jr\.((?:<\/a>)?)\./g, 'Jr.$1').replace(/\.\.(?!\.)/g, '.').trim();
const byUrl = {}; for (const d of Object.values(driver)) if (d.url) byUrl[d.url] = d;
// Keeps the first link to each address. Later mentions become plain text, and drivers are then called by the last name when nobody else on the page has it.
export function once(paras, { seen = new Set(), max = 99 } = {}) {
  const all = new Set([...paras.join(' ').matchAll(/href="(\/drivers\/[^"]+)"/g)].map((m) => m[1])); const same = {}; for (const u of all) if (byUrl[u]) same[byUrl[u].last] = (same[byUrl[u].last] ?? 0) + 1;
  return paras.map((p) => p.replace(/<a href="([^"]+)">(.*?)<\/a>/g, (m, u, t) => { if (!seen.has(u) && seen.size < max) { seen.add(u); return m; } const d = byUrl[u]; return d && t === d.name && same[d.last] === 1 && seen.has(u) ? d.last : t; }));
}
export const sections = (l, o) => { const flat = l.flatMap(([, p]) => p.map(tidy)); const out = once(flat, o); let i = 0; return l.map(([t, p]) => [t, p.map(() => out[i++])]); };
export const tm = (id) => (team[id].url ? `<a href="${team[id].url}">${team[id].name}</a>` : team[id].name);
// Puts the added parts after a text that is already on the page, without repeating its links.
export const later = (first, extra) => { const seen = new Set([...[first].flat(9).join(' ').matchAll(/href="([^"]+)"/g)].map((m) => m[1])); return sections(extra, { seen, max: seen.size + 18 }); };
