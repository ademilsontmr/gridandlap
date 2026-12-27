// /news/ shows the latest articles. The older ones are in /news/page/2/ and so on, so every article always has a link.
import { news } from '../data/news.mjs';
export const FIRST = 17, SIZE = 24; const older = news.slice(FIRST);
export const pages = Array.from({ length: Math.ceil(older.length / SIZE) }, (_, i) => ({ n: i + 2, url: `/news/page/${i + 2}/`, l: older.slice(i * SIZE, (i + 1) * SIZE) }));
export const last = pages.length + 1;
