# Grid & Lap

Source of [gridandlap.com](https://gridandlap.com/), an independent Formula 1 fan site. Not associated with Formula 1, the FIA or any team.

Static site built with Astro. No database, cookies or tracking.

| Command | What it does |
| --- | --- |
| `npm ci` | Install |
| `npm run dev` | Work on the site at localhost:4321 |
| `npm run data` | Download the latest F1DB release and rebuild `src/data/generated/` |
| `npm run build` | Download the data, build to `dist/`, then check links, titles, canonicals and structured data. Cloudflare runs this one |
| `npm run build:offline` | The same without downloading anything |
| `npm run freeze` | Save the text of a new article, so later races never change it |
| `npm test` | Check the calculator and the comparison against official results, after a build |
| `npm run images` | Redraw icons and share images, needed when a circuit is added |

The site updates itself after each race: [docs/automation.md](docs/automation.md).

- Domain and name: `src/lib/site.mjs` (and `public/robots.txt`)
- Circuit texts and the order of the famous ones: `src/data/circuit-notes.mjs`
- Data and circuit outlines: [F1DB](https://github.com/f1db/f1db), CC BY 4.0. Keep the credit in the footer.
- Driver photos: `public/avatars/`, with author and license in `src/data/photos.json`. Free licenses from Wikimedia Commons, except the entries marked "All rights reserved", which come from formula1.com at the owner's decision. Every photo needs its entry, which feeds the credit on the driver page and `/photo-credits/`. `scripts/make-avatars.mjs` does the cropping.
- Flags: [country-flag-icons](https://gitlab.com/catamphetamine/country-flag-icons), MIT.
- Team logos: `public/logos/`, with the source in `src/data/logos.json`. They are trade marks, used only to identify the teams. Files that Wikimedia Commons lists as free, plus files that are not free, marked as such, from formula1.com (current teams) and Wikipedia articles (older teams). `scripts/make-logos.mjs` prepares them.
