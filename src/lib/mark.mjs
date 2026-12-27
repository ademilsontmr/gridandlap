// The site's own mark: a waving flag with the ampersand of Grid & Lap, a red stripe and a checkered end. Used by the header, the footer and the icon files.
const f = (n) => +n.toFixed(2);
// Cloth that follows a sine wave. cell() gives the outline of a piece, with edges from 0 to 1 across and down.
const cloth = (x0, y0, w, h, wave) => { const pt = (u, v) => [x0 + u * w + 1.3 * Math.sin(v * Math.PI), y0 + v * h + wave * Math.sin(0.5 + u * Math.PI * 2)];
  return (a, b, c, d) => { const p = [], m = Math.max(2, Math.round((d - b) * 8)), n = Math.max(2, Math.round(((c - a) * w) / 3)); for (let i = 0; i <= n; i++) p.push(pt(a + ((c - a) * i) / n, b)); for (let i = 1; i < m; i++) p.push(pt(c, b + ((d - b) * i) / m)); for (let i = n; i >= 0; i--) p.push(pt(a + ((c - a) * i) / n, d)); for (let i = m - 1; i > 0; i--) p.push(pt(a, b + ((d - b) * i) / m)); return `M${p.map((q) => q.map(f).join(' ')).join('L')}Z`; }; };
const draw = (cell, [s0, s1], [c0, c1, cols], k, cx, cy) => (bg = '#0c3b2e', line = '#fff', red = '#ff4d5e') => { let d = ''; const w = (c1 - c0) / cols; for (let i = 0; i < cols; i++) for (let j = i % 2; j < 4; j += 2) d += cell(c0 + i * w, j / 4, c0 + (i + 1) * w, (j + 1) / 4);
  return `<path d="${cell(0, 0, 1, 1)}" fill="${bg}" stroke="${bg}" stroke-width="3" stroke-linejoin="round"/><path d="${d}" fill="${line}"/><path d="${cell(s0, -0.03, s1, 1.03)}" fill="${red}"/><path transform="translate(${cx} ${cy}) scale(${k}) translate(-27 -31.5) skewX(-10)" d="M47 51 23 25C18 19 21 12 29 12s11 8 5 13L23 33c-9 6-8 18 4 18 10 0 17-7 19-17" fill="none" stroke="${line}" stroke-width="6.8" stroke-linejoin="round" stroke-linecap="round"/>`; };
// The full flag, 84 by 64.
export const flagMark = draw(cloth(2.5, 9.5, 79, 45, 5), [0.615, 0.665], [0.71, 0.98, 2], 0.84, 27, 33.64);
// A simpler, square one for very small sizes and icons, 64 by 64.
export const smallMark = draw(cloth(2.5, 6.5, 59, 51, 3.6), [0.665, 0.735], [0.775, 1, 1], 0.85, 22.6, 32.23);
