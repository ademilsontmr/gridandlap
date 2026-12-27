// Articles written in Markdown, one file each in src/content/news/. The format is explained in docs/news-format.md.
import { readdirSync, readFileSync } from 'node:fs'; import { join } from 'node:path'; import { Marked } from 'marked';
export const DIR = join(process.cwd(), 'src/content/news');
/** Front matter with one `key: JSON value` per line. */
export function parse(raw) {
  const m = raw.replace(/\r/g, '').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/); if (!m) throw new Error('The file must start with front matter between --- lines'); const meta = {};
  for (const l of m[1].split('\n')) { const k = l.match(/^(\w+): (.+)$/); if (!k) throw new Error(`Front matter line not understood: ${l}`); try { meta[k[1]] = JSON.parse(k[2]); } catch { throw new Error(`${k[1]}: write the value as JSON (text in double quotes, or a list)`); } }
  return { meta, body: m[2] };
}
/** The words a reader sees: no addresses, tables or marks. Tables do not count as text. */
export const plain = (md) => md.replace(/^\|.*$/gm, ' ').replace(/^Table: .*$/gm, ' ').replace(/\]\([^)]*\)/g, ' ').replace(/[#*_`|[\]>]/g, ' ');
export const count = (md) => plain(md).split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
export const files = () => readdirSync(DIR).filter((f) => f.endsWith('.md'));
export const read = (skip) => files().filter((f) => f !== skip).map((f) => parse(readFileSync(join(DIR, f), 'utf8')));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Markdown to HTML. `badge(text)` may return a richer first cell for a table row, such as a driver with the photo. */
export function render(md, badge = () => null) {
  const M = new Marked({ renderer: {
    link({ href, tokens }) { const t = this.parser.parseInline(tokens); return `<a href="${esc(href)}"${href.startsWith('/') ? '' : ' rel="noopener"'}>${t}</a>`; },
    table({ header, rows, caption }) { const cell = (c) => this.parser.parseInline(c.tokens); const strip = (h) => h.replace(/<[^>]*>/g, '').trim();
      return `<div class="tw nt"><table>${caption ? `<caption>${esc(caption)}</caption>` : ''}<thead><tr>${header.map((c, i) => `<th scope="col"${i ? '' : ' class="l"'}>${cell(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => { const h = cell(c); return i ? `<td>${h}</td>` : `<th scope="row">${badge(strip(h)) ?? h}</th>`; }).join('')}</tr>`).join('')}</tbody></table></div>`; },
  } });
  const l = M.lexer(md); const out = []; let cap = null; for (const t of l) { if (t.type === 'paragraph' && t.text.startsWith('Table: ')) { cap = t.text.slice(7); continue; } if (t.type === 'table') { t.caption = cap; cap = null; } out.push(t); } out.links = l.links; return M.parser(out).trim();
}
