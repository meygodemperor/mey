# @meyavatar/app

MeyAvatar — a superhero festival in Bellville, and the home of the
MeyAvatar Superhero Festival.

- Domain: `meyavatar.meyempire.com`
- Dev port: `1111` (`pnpm dev:avatar` from `citadel/`)
- Element: `sun` — bound to the `flare` pack (white/orange comic; light
  canonical, dark ink mode via the nav mode switch)
- Canonical facts live in `src/lib/festival.ts`. Nothing else types a date, a
  time, a venue detail or a map coordinate.
- Styling: Tailwind utilities in JSX. The app has exactly one CSS file,
  `src/app/globals.css` (tokens, base, keyframes, a few shared utilities).
  No page-specific stylesheets.

## Routes

| Route                | What it is                                                              |
| -------------------- | ----------------------------------------------------------------------- |
| `/`                  | The cover: eye, lockup, the event line, what this is, what's on, next festival |
| `/transcend`       | The sun seat: the MeyGateway mandala, full-viewport and scroll-free |
| `/citadel`           | The air seat: the board's last 33 days as a heatmap and a card per day |
| `/citadel/[day]`     | One day's finished board, read-only: mandala, grade, notes |
| `/festival`          | The detail: what's on, cosplay, games, stage, coming later, where, tickets, before you come, questions |
| `/festival/countdown`| The countdown screen: eye, name, day, clock. No nav, no footer, noindex |

## The map

`MeyMap` (from `@meymatrix/ui`) renders a committed basemap as themed SVG —
no SDK, no API key, no runtime tiles. The map is static and zoomed out to the
streets around the stadium, with one eye marking the venue.

```
node scripts/gen-map.mjs --venue=bellville --out=public/maps   # (in meymatrix/ui)
```

Run it **locally** and commit the JSON. A 2800 × 1400 m window takes ~1–2 min
against a public Overpass mirror; never wire it into a build.

## Layout

```
src/app/          routes, metadata, JSON-LD, opengraph-image, robots, sitemap
src/components/   shell, nav, footer, landing/*, festival/*
src/lib/          site.ts (identity), festival.ts (facts)
public/maps/      generated basemaps (committed)
```

The kit owns the stage and the voices (`MeyBackground`, `MeyButton`,
`MeyCard`, `MeyWordmark`, `MeyHeroWordmark`, `MeyMap`). This app owns layout,
paper texture and copy. Tokens are `--av-*` in `src/app/globals.css`,
exposed to Tailwind as `--color-tr-*`; small-text orange is
`--color-av-accent-ink` (5:1 on paper) while `--color-tr-accent` (#ff4400)
is reserved for fills and large type.
