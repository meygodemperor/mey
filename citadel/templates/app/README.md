# MeyTemplate — the Mey app starter

Generated apps should rename every `MeyTemplate` / `@meytemplate` /
`meytemplate` token (the generator does this for you) and pick their own
port, domain and theme pack.

## Variants

- **static** (default here): public marketing/info app. No auth, no proxy.
  Delete `src/lib/pwa.ts` guarded prefixes is unnecessary — the PWA shell
  still ships (manifest + worker + offline page), which is fine for static.
- **seat**: add `src/proxy.ts` (copy meyavatar's — `updateSession` +
  `PROTECTED_PREFIXES` kept in sync with `MEY_GUARDED_PREFIXES` in
  `src/lib/pwa.ts`), auth routes, and `@meymatrix/auth` client wiring.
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

Template default port is 3113. The generator allocates the next free odd
port above the highest in use; record the app in `scripts/projects.tsv`
when it deploys.
