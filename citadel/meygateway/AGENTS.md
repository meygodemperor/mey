# AGENTS.md — MeyGateway (static variant)

The public portfolio site: twelve enterprises, funding, deck. Deliberately
the **static template variant** — no auth, no Supabase, no PWA (no manifest,
no worker). Dev port 3107. Binds `theme="way"` on both shells
(`GatewayShell`, `DeckShell`); the `way` identity is wordmark-only.

Verify: `pnpm --filter @meygateway/site typecheck`.

Known gaps (accepted, tracked in the refactor plan addendum):

- The `way` theme pack CSS is not imported; the site's `gw-*` palette in
  `globals.css` duplicates the way tokens. Importing
  `@meymatrix/ui/themes/way` and deriving `gw-*` from `--mey-*` is the
  cleanup when next touched.
- `projects.tsv` row still carries `TODO_vercel_project_id` — create the
  Vercel project before first deploy (deploy.sh now refuses TODO rows).
- Fonts: single strategy (`@meymatrix/font/css` only; `next/font` removed
  in iteration 2 — the way pack falls back to fontsource family names).
