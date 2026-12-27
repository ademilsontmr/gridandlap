// Only the flags the site uses, from country-flag-icons (MIT).
import fs from 'node:fs'; import path from 'node:path'; import { drivers, circuits, code } from '../../lib/data.mjs';
export const getStaticPaths = () => [...new Set([...drivers.map((d) => code(d.nat)), ...circuits.map((c) => code(c.country))])].map((c) => ({ params: { code: c.toLowerCase() } }));
export const GET = ({ params }) => new Response(fs.readFileSync(path.resolve('node_modules/country-flag-icons/3x2', `${params.code.toUpperCase()}.svg`), 'utf8'), { headers: { 'Content-Type': 'image/svg+xml' } });
