// Avatar as HTML, for pages and for scripts in the browser: a photo when there is a free one, otherwise the initials.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const initials = (n) => { const w = n.split(' '); return `${w[0][0]}${w.length > 1 ? w.at(-1)[0] : ''}`; };
// Dense screens get the larger file, others the smaller one. Sizes: -s 112 px, -m 192 px, full 336 px.
const sizes = (id, n) => { const u = `/avatars/${id}`; return n > 96 || n <= 40 ? '' : ` srcset="${n > 56 ? `${u}-m.webp 2x, ${u}.webp 3x` : `${u}-s.webp 2x, ${u}-m.webp 3x`}"`; };
export const avatar = ({ id, name, photo }, size = 40, { alt = '', eager = false } = {}) => photo
  ? `<img class="av" src="/avatars/${id}${size > 64 ? '' : size > 40 ? '-m' : '-s'}.webp"${sizes(id, size)} width="${size}" height="${size}" alt="${esc(alt)}"${eager ? '' : ' loading="lazy"'} decoding="async">`
  : `<span class="av" aria-hidden="true" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.36)}px">${esc(initials(name))}</span>`;
// Flag of a country by its two-letter code. The alt text is empty where the nationality is already written next to it.
export const flag = (code, alt = '', w = 21, eager = false) => (code ? `<img class="fg" src="/flags/${code.toLowerCase()}.svg" width="${w}" height="${Math.round(w / 1.5)}" alt="${esc(alt)}"${eager ? '' : ' loading="lazy"'} decoding="async">` : '');
// Team logo in a box of fixed size. Teams without a free logo file show only their name, which is always written next to it.
export const logo = ({ id, logo: l }, w = 44, alt = '') => { if (!l) return ''; const h = Math.round(w * 0.6); const k = Math.min(w / l[0], h / l[1]); return `<span class="lg" style="width:${w}px;height:${h}px"><img src="/logos/${id}.webp"${w <= 60 ? ` srcset="/logos/${id}-s.webp 2x, /logos/${id}.webp 3x"` : ''} width="${Math.round(l[0] * k)}" height="${Math.round(l[1] * k)}" alt="${esc(alt)}" loading="lazy" decoding="async"></span>`; };
