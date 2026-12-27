// Prepares team logos. Usage: node scripts/make-logos.mjs <folder>, with raw/<team id> and logos.json (license, author and source of each file).
import fs from 'node:fs'; import sharp from 'sharp';
const dir = process.argv[2]; const list = JSON.parse(fs.readFileSync(`${dir}/logos.json`)); fs.mkdirSync('public/logos', { recursive: true }); const out = {};
const skip = new Set(fs.existsSync(`${dir}/skip.json`) ? JSON.parse(fs.readFileSync(`${dir}/skip.json`)) : []); const https = (u) => u.replace(/^http:/, 'https:');
for (const [id, x] of Object.entries(list).sort()) {
  if (!x || skip.has(id) || !fs.existsSync(`${dir}/raw/${id}`)) continue;
  if (/BY/.test(x.lic) && !x.author) throw new Error(`${id}: ${x.lic} needs an author`);
  const i = await sharp(`${dir}/raw/${id}`).trim({ threshold: 12 }).resize(240, 144, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 86 }).toFile(`public/logos/${id}.webp`); await sharp(`public/logos/${id}.webp`).resize(120, 72, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 88 }).toFile(`public/logos/${id}-s.webp`);
  out[id] = { w: i.width, h: i.height, by: (x.author || '').replace(/\s+/g, ' ').trim(), lic: x.lic, ...(x.licUrl ? { url: https(x.licUrl) } : {}), ...(x.src ? { src: https(x.src) } : {}) };
}
fs.writeFileSync('src/data/logos.json', JSON.stringify(out, null, 1) + '\n'); console.log(Object.keys(out).length, 'logos:', Object.keys(out).join(', '));
