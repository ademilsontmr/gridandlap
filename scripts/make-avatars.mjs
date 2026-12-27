// Crops driver photos to square avatars. Usage: node scripts/make-avatars.mjs <folder>
// The folder holds raw/<driver id>, cand.json (author, license and source of each photo) and faces.json ({ id: { w, h, faces: [[x, y, w, h, confidence]] } }).
import fs from 'node:fs'; import sharp from 'sharp';
const dir = process.argv[2]; const read = (f) => JSON.parse(fs.readFileSync(`${dir}/${f}.json`)); const faces = read('faces'); const fix = fs.existsSync(`${dir}/crops.json`) ? read('crops') : {};
const out = 'public/avatars'; fs.mkdirSync(out, { recursive: true }); const photos = {}; const skip = [];
const clean = (s) => s.replace(/^(File:)?\S.*?\.(jpe?g|png) ?: /i, '').replace(/Unknown author Unknown author/, 'Unknown author').replace(/No machine-readable author provided\. (.*?) assumed.*/, '$1').replace(/\s*\( ?talk ?\)/g, '').replace(/,? (NL-HaNA|\/ neg\. stroken).*$/, '').replace(/^Nationaal Archief.*/, 'Anefo / Nationaal Archief').replace(/\s+/g, ' ').replace(/[\s;,]+$/, '').trim();
for (const c of read('cand')) {
  const f = faces[c.id]; const x = fix[c.id]; if (!f?.w || x === null || (!x && !f.faces.some((b) => b[3] >= 60))) { skip.push(c.id); continue; }
  // Faces under 60 pixels are too blurry to use. The largest face, with room for hair and shoulders. crops.json overrides it with [left, top, side] in pixels, or null to leave the photo out.
  let left, top, side; if (x) [left, top, side] = x; else { const b = [...f.faces].sort((a, z) => z[2] * z[3] - a[2] * a[3])[0]; const own = /reserved/.test(c.lic); side = Math.min(b[3] * (own ? 2 : 1.85), f.w, f.h); left = b[0] + b[2] / 2 - side * (own ? 0.46 : 0.5); top = b[1] + b[3] / 2 - side * (own ? 0.54 : 0.51); }
  side = Math.floor(Math.min(side, f.w, f.h)); left = Math.round(Math.max(0, Math.min(left, f.w - side))); top = Math.round(Math.max(0, Math.min(top, f.h - side)));
  const s = sharp(`${dir}/raw/${c.id}`).rotate().extract({ left, top, width: side, height: side }).flatten({ background: '#e3ebe6' });
  // Three sizes, so that every place on the site gets at least two pixels per screen pixel. Old photos that are smaller than that are never enlarged.
  const big = Math.min(336, side); await s.clone().resize(big).webp({ quality: 86, smartSubsample: true }).toFile(`${out}/${c.id}.webp`); await s.clone().resize(Math.min(192, side)).webp({ quality: 84, smartSubsample: true }).toFile(`${out}/${c.id}-m.webp`); await s.clone().resize(Math.min(112, side)).webp({ quality: 82, smartSubsample: true }).toFile(`${out}/${c.id}-s.webp`);
  if (!clean(c.author) && /BY/.test(c.lic)) throw new Error(`${c.id}: ${c.lic} needs an author`);
  const year = (c.date.match(/(?:19|20)\d\d/) ?? [])[0]; photos[c.id] = { px: big, by: clean(c.author) || 'Unknown author', lic: c.lic, ...(c.licUrl ? { url: c.licUrl.replace(/^http:/, 'https:') } : {}), src: c.src.replace(/^http:/, 'https:'), ...(year ? { y: +year } : {}) };
}
fs.writeFileSync('src/data/photos.json', JSON.stringify(Object.fromEntries(Object.entries(photos).sort()), null, 1) + '\n');
console.log(Object.keys(photos).length, 'avatars, without:', skip.join(', '));
