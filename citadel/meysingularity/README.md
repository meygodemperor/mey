# MeySingularity — the Mey app starter

Generated apps should rename every `MeySingularity` / `@meysingularity` /
`meysingularity` token (the generator does this for you) and pick their own
port, domain and theme pack.

## Variants

- **static** (default here): public marketing/info app. No auth, no proxy.
  Delete `src/lib/pwa.ts` guarded prefixes is unnecessary — the PWA shell
  still ships (manifest + worker + offline page), which is fine for static.
- **seat**: scaffold with `node scripts/new-app.mjs <slug> --seat` — the
  generator installs `src/proxy.ts` (modelled on MeyAvatar's —
  `updateSession` + `PROTECTED_PREFIXES` kept in sync with
  `MEY_GUARDED_PREFIXES` in `src/lib/pwa.ts`), the `/login` + `/signup`
  pages, the `/auth/callback` + `/auth/google` routes, a `/dashboard`
  start page + guarded start URL, and a seat AppShell whose nav slot is
  `AppSeatNav`. Default (non-seat) output is unchanged.
  - **Nav law:** never hand-roll nav bars — mount `AppSeatNav` (a
    `MeyAxialNav`, `origin="sun"`) and fill its `hrefs`/`labels` maps;
    never subset the seven-eye row (missing entries render as dead
    buttons); never override dock positioning with `!important` CSS —
    re-voice through theme tokens.
- **appliance**: single-operator (like MeyChess). No login UI; server-side
  owner client. Keep the PWA wiring, drop auth entirely.

## Theming

The shell binds `theme="porcelain"` and `globals.css` imports
`@meymatrix/ui/themes/porcelain`. Packs: `porcelain` (sun comic), `brutal`
(fire signal), `paper` (lightning editorial), `signal` (style salon), `way`
(MeyGateway dark), `neutral` (identity-accent). To re-skin: change both the
`theme` prop and the pack import. App-specific flourishes go in app CSS
under `[data-mey-theme="<pack>"]` or via `data-part` hooks — never fork a
Mey component.

## Service worker

`public/sw.js` is the template worker (VERSION `mey-template-1`, precache
`/` + `/offline` + icons). Bump VERSION per release; the build-id
placeholder pattern (`__MEY_BUILD_ID__`) was deliberately not kept — a
literal version that a human bumps beats a placeholder nobody substitutes.

## Ports

Template default port is 3159. The generator allocates the next free odd
port above the highest in use; record the app in `scripts/projects.tsv`
when it deploys.
