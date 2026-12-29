# Automatic updates

```
Cron (10 min) -> monitor Worker -> did the source change? -> deploy hook -> Pages build -> checks -> site
                      |                                                          |
                  KV: 1 key (last 60 runs)                  reads what the live site already shows
```

No D1, no R2, no AI and no paid API. Visitors only ever receive static files.

## Where data lives

| Data | Place | Kept |
| --- | --- | --- |
| Results, standings, drivers, teams, circuits | `src/data/generated/`, rebuilt from F1DB by each build | The copy in git is only the starting point |
| Short code of each result, driver, team and circuit | `/data/ledger.json`, published with the site | Replaced on each build |
| Date of the last real change of each page | `/data/pages.json` | Replaced on each build |
| Pages created or updated in the last 15 days (the panel shows 14), with the reason | `/data/history.json` | Replaced on each build |
| Counts, changes and items to review | `/data/status.json` | Replaced on each build |
| Text of the first ten articles | `src/data/news-frozen.json` (git) | Never changed by later races |
| Daily articles | `src/content/news/*.md` (git) | Fixed text |
| Search trends of the day | Branch `trends` | Replaced twice a day |
| Run log | KV key `state` | Last 60 runs |

## Schedule (Brasilia time)

| Time | What is checked |
| --- | --- |
| 06:40 and 18:40 | Everything: results, standings, drivers, teams, circuits, calendar and the newest article |
| Every 10 minutes | Only after a race should have ended, until its result is published, for up to 36 hours |

F1DB usually publishes a race between 3 and 13 hours after the finish. A build starts only when the source has something new.

## Daily articles

```
04:17 / 16:17  GitHub Action "Search trends" -> branch trends
05:00 / 17:00  Claude scheduled task writes one article -> branch claude/news-...
               GitHub Action "Daily articles" checks it, builds the whole site and puts it in Principal
06:40 / 18:40  Cycle of the monitor -> one build publishes the article together with the data
```

The commit of an article starts with `[CF-Pages-Skip]`, so it does not use a build of its own. The rules are in `docs/news-format.md` and `scripts/news.mjs`. A refused article changes nothing, and the panel warns after 26 hours without a new one. To stop the articles, pause the task at claude.ai/code/routines.

## Search engines

Google and Bing read `sitemap.xml`. New and changed pages are also announced with IndexNow, twice: the Worker tells the first engine that accepts (Bing refuses the addresses of Cloudflare), and the workflow "Bing notice" (`.github/workflows/indexnow.yml`, every hour) tells Bing itself with `scripts/bing.mjs`. Only pages whose content changed are sent. The branch `indexnow` remembers the last notice, and the panel shows both.

## Checks before anything goes live

- An older release, a result that disappears or a sudden drop in drivers, teams or circuits stops the build.
- A corrected winner is published and listed for review in the Control Center.
- Links, titles, canonicals, share images and structured data are checked on every page.
- A stopped build changes nothing: Pages keeps serving the previous version.
- Pages without real changes keep their old date, so the sitemap stays honest.

## Season in progress

`going(y)` in `src/lib/data.mjs` says if a season still has races to run. Texts must not call such a season finished. The champion cards show the last season with a champion. `seasonStory` writes a short summary until the last race, then the full story.

After the first race of a new season, check: `src/data/news-2027-lineup.json` and `src/lib/topic-story.mjs` describe the winter before 2027 and need a new text for the next one. New drivers need a photo and notes, but the pages work without them.

## Official check

F1DB is a volunteer database. Every day at 09:20 the workflow "Official check" (`scripts/official.mjs`) reads formula1.com and compares it with the site that is online: points of drivers and teams, winners and days of the races, and the calendar to come. It also fails when a whole day passes without an article or the site is not built for 3 days. GitHub sends an email for each failure. For 36 hours after a race the points and results are not compared, because the source is still late.

- `d` of a race in `src/lib/data.mjs` is the day at the track and `u` the day in UTC. Only Las Vegas differs. Use `iso(r.u, r.t)` for the exact moment.
- The 2027 rules of the FIA (section B, article B2.5.2) set 290 km for a race, and 260 km in Monaco. `planned()` counts the laps of the races to come until F1DB corrects them. The rule returns to 305 km in 2028.
- A driver or team that raced since 2026 keeps the page after leaving the grid, so no address is lost when a season starts.

## Free plan use

| Limit | Allowed | This system |
| --- | --- | --- |
| Cron triggers per account | 5 | 1 |
| Worker requests per day | 100,000 | 144 plus panel visits |
| Pages builds per month | 500 per account | About 60 with two articles a day, plus the races. Stops itself at 120 |

## Install

1. Pages project > Settings > Builds: add a deploy hook for branch `Principal`. Its URL is a secret.
2. Workers & Pages > Create > import this repository. Root directory `monitor`, deploy command `npx wrangler deploy`, no build command. The first deploy creates the KV namespace.
3. In the new Worker > Settings > Variables and Secrets, add two secrets: `DEPLOY_HOOK_URL` and `ADMIN_PASSWORD` (12 characters or more). Any user name works with that password.
4. Open the Worker address and press "Atualizar agora".

## Rollback

- Site: Pages project > Deployments > previous deployment > Rollback.
- Stop updates: remove the cron trigger of `gridandlap-monitor`, or delete the deploy hook. The site stays online.
- Code: `git revert` the commit and push.
