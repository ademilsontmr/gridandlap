import { comparable, careerOf } from '../../../lib/duels.mjs';
export const getStaticPaths = () => comparable.map((d) => ({ params: { id: d.id } }));
export const GET = ({ params }) => new Response(JSON.stringify(careerOf(params.id)), { headers: { 'Content-Type': 'application/json' } });
