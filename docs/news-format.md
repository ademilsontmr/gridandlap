# Article format

Two articles a day, one in each run. One file: `src/content/news/<slug>.md`. Front matter has one `key: value` per line, and every value is JSON (text in double quotes, a number, a list or an object). `node scripts/news.mjs check <file>` tests every rule below.

| Key | Rule |
| --- | --- |
| `topic` | Subject in the address: `driver-market`, `car-launches`, `rules`, `calendar`, `championship`, `explained`, or the id of a driver, team or circuit of the coming season |
| `slug` | Short address, lowercase words with hyphens. Equal to the file name. Never change it later |
| `title` | SEO title, 60 characters at most, unique |
| `h1` | Headline with the main keyword, 85 characters at most. Honest, no clickbait |
| `short` | Name in the breadcrumb, 32 characters at most |
| `description` | Meta description, 130 to 160 characters, with the main keyword |
| `lede` | One or two sentences under the headline and in lists, 200 characters at most |
| `published` | The day the article goes live, `YYYY-MM-DD`: the output of `node scripts/news.mjs date`. The exact time is added when it is accepted |
| `edition` | `1` for the first article of the day, `2` for the second |
| `season` | Season the article is about, as a number. It groups the articles on /news/ |
| `keyword` | Main keyword, as people type it. In the h1, the description and the first paragraph. Never one that another article has |
| `secondary` | At least 3 related searches |
| `intent` | `informational`, `commercial`, `transactional` or `navigational` |
| `demand` | Why this keyword: position, countries and rising volume, exactly as `scripts/trends.mjs` printed them, with the date. Not shown on the site |
| `drivers`, `teams`, `circuits` | Ids from `src/data/generated/`, only those the article is about, the most important first. `[]` when none. They link the article to those pages |
| `big` | `["key number", "what it is"]`, at most 9 and 34 characters. The number must be in the text |
| `art` | Who is in the picture: `{"drivers": ["id"]}` (1 or 2), `{"teams": ["id"]}` (1 to 3) or `{"circuit": "id"}`. Different from the last 2 articles |
| `tone` | Optional. Team id that gives the picture its color |
| `sources` | `[["Name of the page, site", "https://..."]]`. 2 or 3 pages of different sites, opened and used. Official pages first. No social networks, forums or wikis |
| `own` | Up to 3 pages of this site where the numbers can be checked: `[["/standings/", "2026 standings"]]`. `[]` when none |

The build draws a share image for each article from `h1`, `big` and `art`. No two may be equal.

## Text

- Markdown, more than 600 words without counting tables, 1,600 at most. At least 3 `##` headings, `###` for details. No H1, no HTML, no images.
- Before each table write a line `Table: what it shows`, then an empty line. In the first column write only the full name of the driver or team (`Kimi Antonelli`, `Red Bull`) and the site adds the photo or the logo and the link. 4 columns at most.
- 4 to 8 internal links, each page once, with a slash at both ends and no `#`. At least 3 sections of the site, at most half in the same section, at least one earlier article, at most 3 in one paragraph. A page linked in each of the last 3 articles needs a rest.
- No padding: every paragraph gives a fact, a number or an explanation. The checker refuses common empty phrases and repeated sentences.
- Never invent. What cannot be confirmed stays out.

## SEO

`node scripts/seo.mjs brief "<keyword>"` lists the questions and related searches people type in Google in English. Choose `secondary` and the question headings from it. `node scripts/seo.mjs audit <file>` gives a score from 0 to 100, and `news.mjs check` needs 85:

- Title of 35 to 60 characters with every word of the keyword, near the beginning. Slug with the words of the keyword, 8 at most.
- First paragraph of 80 words at most that answers the search. Every `secondary` search answered in the text.
- One heading with the words of the keyword and one with a question people ask, answered right below it.
- Reading ease of 50 or more, few sentences over 30 words, paragraphs of 110 words at most, sections of 40 to 350 words, a table or a list, and links whose words say where they go.

The score helps the reader find and understand the text. Never add a sentence, a repeated keyword or an unconfirmed fact only to raise it.

The site itself already adds the structured data (NewsArticle, breadcrumbs), the canonical address, the sitemap and the notice to the search engines.

## Useful commands

- `node scripts/news.mjs list`: all articles with keyword, picture and links.
- `node scripts/trends.mjs`: what people search for. The branch `trends` has a copy made at 04:17 and 16:17 in Brasilia: `git show origin/trends:topics.txt`, and `git show origin/trends:briefs.txt` for the questions and related searches of the 40 best topics. Where Google cannot be reached, use these copies.
- `node --import ./scripts/json-hook.mjs script.mjs`: runs a script that imports `src/lib/data.mjs` (`driver`, `team`, `circuit`, `byYear`, `standings`, `champion`), to count wins, points and places.
