import { avatar, flag, logo } from './avatar.mjs';
// Compares two drivers. Pure code: used when the pages are built and in the browser.
// d: { name, titles, wins, podiums, poles, fl, starts, points, best, races: { raceId: [position, grid, team, year] } }
const n = (x) => Number(x).toLocaleString('en-US'); const pc = (x, s) => (s ? `${((100 * x) / s).toFixed(1)}%` : '0%');
export function headToHead(a, b) {
  const o = { n: 0, race: [0, 0], grid: [0, 0], mates: { n: 0, race: [0, 0], grid: [0, 0] }, years: {} };
  for (const id in a.races) { const x = a.races[id], y = b.races[id]; if (!y) continue;
    const same = x[2] === y[2]; const lots = [o, ...(same ? [o.mates, (o.years[x[3]] ??= { n: 0, team: x[2], race: [0, 0], grid: [0, 0] })] : [])];
    const win = x[0] == null && y[0] == null ? null : x[0] != null && (y[0] == null || x[0] < y[0]) ? 0 : x[0] === y[0] ? null : 1; const g = x[1] == null || y[1] == null || x[1] === y[1] ? null : x[1] < y[1] ? 0 : 1;
    for (const l of lots) { l.n++; if (win != null) l.race[win]++; if (g != null) l.grid[g]++; } }
  return o;
}
// Rows of the career table: label, value A, value B, winner (0, 1 or null).
export function career(a, b) {
  const row = (l, k, f = n) => [l, f(a[k], a), f(b[k], b), a[k] === b[k] ? null : a[k] > b[k] ? 0 : 1]; const rate = (l, k) => { const p = a.starts ? a[k] / a.starts : 0, q = b.starts ? b[k] / b.starts : 0; return [l, pc(a[k], a.starts), pc(b[k], b.starts), p === q ? null : p > q ? 0 : 1]; };
  return [row('World titles', 'titles'), row('Wins', 'wins'), rate('Win rate', 'wins'), row('Podiums', 'podiums'), rate('Podium rate', 'podiums'), row('Pole positions', 'poles'), rate('Pole rate', 'poles'), row('Fastest laps', 'fl'), [...row('Race starts', 'starts').slice(0, 3), null], [...row('Career points', 'points').slice(0, 3), null]];
}
export function versus(a, b) { const h = headToHead(a, b); return h.n ? [['Finished ahead', ...h.race], ['Started ahead', ...h.grid], ...(h.mates.n ? [['Finished ahead as teammates', ...h.mates.race], ['Started ahead as teammates', ...h.mates.grid]] : [])] : []; }
export const summary = (a, b) => { const h = headToHead(a, b); return h.n ? `They entered ${n(h.n)} ${h.n === 1 ? 'race' : 'races'} together${h.mates.n ? `, ${n(h.mates.n)} of them as teammates` : ''}.` : 'They never raced each other in Formula 1.'; };
// Team colors when the two are easy to tell apart, otherwise a fixed blue and red.
const lab = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); const [l, m, s] = [0.4122 * r + 0.5363 * g + 0.0515 * b, 0.2119 * r + 0.6807 * g + 0.1074 * b, 0.0883 * r + 0.2817 * g + 0.63 * b].map(Math.cbrt); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
const far = (a, b) => { const x = lab(a), y = lab(b); return 100 * Math.hypot(...x.map((v, i) => v - y[i])) >= 20; };
export const pair = (a, b) => (a.color && b.color && far(a.color, b.color) ? [a.color, b.color] : ['#0b6bcb', '#d21f3c']);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const val = (s) => parseFloat(String(s).replace(/[,%]/g, '')) || 0;
// The whole comparison as HTML: the same code draws it at build time and in the browser.
export function board(a, b) {
  const c = pair(a, b), rows = career(a, b), vs = versus(a, b); const won = [0, 1].map((i) => rows.filter((r) => r[3] === i).length), scored = rows.filter((r) => r[0] !== 'Race starts' && r[0] !== 'Career points').length;
  const lead = won[0] === won[1] ? `Level: each driver is ahead in ${won[0]} of ${scored} career numbers.` : `${esc(won[0] > won[1] ? a.name : b.name)} is ahead in ${Math.max(...won)} of ${scored} career numbers.`;
  const cell = (r, i) => { const v = [val(r[1]), val(r[2])]; const m = Math.max(...v); return `<td class="s${i}${r[3] === i ? ' win' : ''}"><b>${r[i + 1]}</b><span class="tr"><i style="width:${m ? ((100 * v[i]) / m).toFixed(1) : 0}%"></i></span></td>`; };
  return `<div class="bd" style="--a:${c[0]};--b:${c[1]}"><div class="ld"><b class="${won[0] >= won[1] ? 'up' : ''}" aria-hidden="true">${won[0]}</b><p>${lead}</p><b class="${won[1] >= won[0] ? 'up' : ''}" aria-hidden="true">${won[1]}</b></div>
<table class="mir"><caption class="vh">Career numbers of ${esc(a.name)} and ${esc(b.name)}</caption><thead><tr><th scope="col" class="s0">${esc(a.name)}</th><th scope="col"><span class="vh">Statistic</span></th><th scope="col" class="s1">${esc(b.name)}</th></tr></thead><tbody>${rows.map((r) => `<tr>${cell(r, 0)}<th scope="row">${r[0]}</th>${cell(r, 1)}</tr>`).join('')}</tbody></table>
<h2>On track together</h2><p>${summary(a, b)}</p>${vs.length ? `<div class="vsg">${vs.map(([l, x, y]) => { const t = x + y; const p = t ? Math.round((100 * x) / t) : 50; return `<div class="vs"><h3>${l}</h3><p><b>${x}</b><span>${t ? `${p}% to ${100 - p}%` : 'No data'}</span><b>${y}</b></p><div class="sp"><i style="flex:${x || 0.01}"></i><i style="flex:${y || 0.01}"></i></div><p class="nm"><span>${esc(a.name)}</span><span>${esc(b.name)}</span></p></div>`; }).join('')}</div>` : ''}</div>`;
}
// The card of one driver at the top of the comparison. The photo and the name open the driver page, the logo opens the team page.
export const card = (d) => { const first = d.name.replace(d.last, '').trim(); const mark = logo({ id: d.tid, logo: d.logo }, 64); return `<a class="ph" href="${d.url}" tabindex="-1" aria-hidden="true">${avatar(d, 128, { eager: true })}</a><span class="inf"><strong><a href="${d.url}">${first ? `<i>${esc(first)}</i> ` : ''}${esc(d.last)}</a></strong><small>${flag(d.cc, '', 18, true)}${esc(d.nat)}</small><small>${d.span}</small><small>${esc(d.team)}</small></span><span class="sd">${d.no ? `<b><span class="vh">Number </span>${d.no}</b>` : ''}${mark && d.turl ? `<a class="go2" href="${d.turl}" aria-label="${esc(d.tname)} team page">${mark}</a>` : mark}</span>`; };
