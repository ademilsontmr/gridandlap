// Draws the icon files. Run after changing the mark: npm run images. The share images are made by the build, see src/og.
import sharp from 'sharp'; import { smallMark } from '../src/lib/mark.mjs'; import { writeFileSync } from 'node:fs';
const P = new URL('../public/', import.meta.url).pathname;
// The browser tab gets the flag alone. Phones cut the icon to their own shape, so there the flag sits on a full green square.
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512">${smallMark()}</svg>`; const app = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512"><rect width="64" height="64" fill="#0c3b2e"/><g transform="translate(9.6 9.6) scale(.7)">${smallMark('#fff', '#0c3b2e', '#d21f3c')}</g></svg>`;
writeFileSync(`${P}favicon.svg`, icon); await Promise.all([['icon-512', 512], ['apple-touch-icon', 180], ['favicon-48', 48]].map(([n, s]) => sharp(Buffer.from(n === 'favicon-48' ? icon : app)).resize(s).png().toFile(`${P}${n}.png`)));
