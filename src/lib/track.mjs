// Geometry of a circuit outline: its bounding box, and which way the line was drawn compared with the race direction.
import { svgPathProperties } from 'svg-path-properties'; import outlines from '../data/generated/outlines.json';
const cache = {};
// Suzuka is a figure of eight, so its direction cannot be read from the area. Checked by hand: drawn in race direction.
const FORCE = { 'suzuka-1': false, 'suzuka-2': false };
const near = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
function join(d) {
  const parts = new svgPathProperties(d).getParts().filter((q) => q.length > 0); const runs = []; for (const q of parts) { const pts = Array.from({ length: 13 }, (_, i) => q.getPointAtLength((q.length * i) / 12)); const z = runs.at(-1); if (z && near(z.at(-1), pts[0]) < 0.01) z.push(...pts.slice(1)); else runs.push(pts); }
  if (runs.length < 2) return d; const line = runs.shift(); while (runs.length) { const e = line.at(-1); let b = null; runs.forEach((q, i) => { for (const [k, o] of [[near(e, q[0]), false], [near(e, q.at(-1)), true]]) if (!b || k < b.k) b = { k, i, o }; }); const [q] = runs.splice(b.i, 1); line.push(...(b.o ? q.reverse() : q)); }
  return `M${line.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L')}Z`;
}
export function track(id, dir) {
  if (cache[id]) return cache[id];
  const raw = outlines[id]; const d = /[Mm].*[Mm]/s.test(raw) ? join(raw) : raw; const p = new svgPathProperties(d); const len = p.getTotalLength(); const pts = Array.from({ length: 240 }, (_, i) => p.getPointAtLength((len * i) / 240));
  const xs = pts.map((q) => q.x), ys = pts.map((q) => q.y); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const area = pts.reduce((s, q, i) => { const n = pts[(i + 1) % 240]; return s + q.x * n.y - n.x * q.y; }, 0);
  return (cache[id] = { d, len, box: (pad) => [x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad].map((n) => +n.toFixed(1)), rev: FORCE[id] ?? (area > 0) !== (dir !== 'ANTI_CLOCKWISE') });
}
