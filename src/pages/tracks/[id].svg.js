// Track maps as image files. A dot laps each one in race direction, so every place that shows the image is animated.
// <layout>.svg is for cards; <layout>-s.svg has a thicker line and a bigger dot, for thumbnails.
import { circuits } from '../../lib/data.mjs'; import { track } from '../../lib/track.mjs';
export const getStaticPaths = () => circuits.flatMap((c) => [['', 6, 8], ['-s', 10, 17]].map(([k, line, dot]) => ({ params: { id: c.now.id + k }, props: { c, line, dot } })));
export function GET({ props: { c, line, dot } }) {
  const t = track(c.now.id, c.dir); const [x, y, w, h] = t.box(0); const s = Math.min(270 / w, 170 / h); const lap = Math.min(28, Math.max(10, c.now.km * 3.4)).toFixed(1); const n = (v) => (v / s).toFixed(1);
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" width="320" height="220"><title>${c.name} track map</title><style>@media (prefers-reduced-motion:reduce){circle{display:none}}</style><g transform="translate(${(160 - (x + w / 2) * s).toFixed(2)} ${(110 - (y + h / 2) * s).toFixed(2)}) scale(${s.toFixed(4)})"><path id="p" d="${t.d}" fill="none" stroke="#fff" stroke-width="${n(line)}" stroke-linejoin="round"/><circle r="${n(dot)}" fill="#d21f3c" stroke="#fff" stroke-width="${n(dot / 3)}"><animateMotion dur="${lap}s" repeatCount="indefinite" calcMode="linear" keyTimes="0;1" keyPoints="${t.rev ? '1;0' : '0;1'}"><mpath href="#p"/></animateMotion></circle></g></svg>`, { headers: { 'Content-Type': 'image/svg+xml' } });
}
