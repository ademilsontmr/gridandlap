// The share image of every page. See src/og/cards.mjs.
import { cards } from '../../og/cards.mjs'; import { render } from '../../og/draw.mjs'; import { ogOf } from '../../lib/site.mjs';
const list = [...cards.keys()]; const jobs = new Map(); const job = (p) => { if (!jobs.has(p)) jobs.set(p, cards.get(p)().then(render)); return jobs.get(p); };
export const getStaticPaths = () => list.map((p, i) => ({ params: { page: ogOf(p).slice(4, -4) }, props: { i } }));
// A few images ahead are prepared at the same time, which makes the build faster.
export const GET = async ({ props: { i } }) => { if (import.meta.env.PROD) for (const p of list.slice(i, i + 8)) job(p).catch(() => {}); const b = await job(list[i]); jobs.set(list[i], Promise.resolve(b)); setTimeout(() => jobs.delete(list[i]), 0); return new Response(b, { headers: { 'Content-Type': 'image/jpeg' } }); };
