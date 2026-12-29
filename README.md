# On Location

An interactive map of New York City that shows where film and TV productions shoot, month by month. Areas of the city rise as 3D bars sized by the number of permitted shoots, and a timeline scrubs through the months.

It is a static site: TypeScript, Vite and deck.gl. The data is fetched and aggregated ahead of time by scripts and committed as JSON, so the site makes no API calls for data while it runs.

## Data

The permit counts come from NYC Open Data Film Permits, dataset `tg4x-b46p`. The data has no production titles. The committed `public/data/counts.json` covers 2023-01 to 2026-02 and was generated on 2026-05-20.

The landmarks layer uses a separate list of filming locations (`public/data/locations.json`). `scripts/locations.ts` pulls candidate locations from Wikidata for manual review.

## What is in the repo

- `index.html`: the single page that loads the app.
- `src/`: the front end. `main.ts` is the app, `effects.ts` the post-processing passes, `theme.ts` the day and night palettes, `style.css` the design tokens and styles, `debug-panel.ts` a tweak panel that only loads in the dev server.
- `scripts/`: the data scripts, run by hand (see below).
- `public/data/`: the generated data the site reads: permit counts, community district and zip code boundaries, and the landmarks file.
- `.github/workflows/deploy.yml`: builds the site and deploys it to GitHub Pages on every push to `main`.
- `SPEC.md`, `DESIGN.md`, `PLAN-v1.5.md`, `SETUP.md`, `CLAUDE.md`: project docs (see the end).

## Running it

You need Node.js and npm. `SETUP.md` has the full first-time checklist.

```
npm ci
npm run dev        # local dev server
npm run build      # type-check and production build into dist/
npm run preview    # serve the production build locally
npm run typecheck  # type-check only
```

In the dev server, add `?debug` to the URL to open the tweak panel.

## Regenerating the data

The site works from the committed files in `public/data/`, so none of this is needed just to run it. The scripts read their keys from a git-ignored `.env` file.

| Command | What it does | Needs |
|---|---|---|
| `npm run data` | Fetches the permits and rewrites `public/data/counts.json` | `NYC_APP_TOKEN` |
| `npm run boundaries` | Downloads and simplifies the boundary GeoJSON; skips files that already exist | nothing |
| `npm run captions` | Writes one-line monthly summaries to `public/data/captions.json` using the Anthropic API | `ANTHROPIC_API_KEY` |
| `npm run blocks` | Geocodes permit street segments and writes `public/data/blocks.json`; the first run is slow | `NYC_APP_TOKEN`, `NYC_GEO_KEY` |
| `npm run locations` | Queries Wikidata and writes `public/data/locations-candidates.json` for manual review | nothing |

Things to know:

- `captions.json` and `blocks.json` are not committed. They exist only after you run those scripts.
- `package.json` also lists `curate-locations`, `enrich-locations` and `diary` scripts, but the files they point to are not in this repo, so those three commands will not run.
- The Letterboxd diary layer has been removed from the site. `public/data/diary.json` is git-ignored so that a regenerated copy cannot be committed and deployed.

## Docs

- `SPEC.md`: scope, goals and non-goals. Written before the build; the code has since gone further in places (for example the landmarks layer).
- `DESIGN.md`: design tokens, themes and the decisions log.
- `PLAN-v1.5.md`: the phase-by-phase plan for the features after v1.
- `SETUP.md`: first-time setup checklist.
- `CLAUDE.md`: commands, conventions and constraints for working in the repo.
