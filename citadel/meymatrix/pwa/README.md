# @meymatrix/pwa

The Mey ecosystem's offline-first kit. IndexedDB is the source of truth the UI
reads; Supabase is the backend it converges with. No app logic lives here —
apps declare stores, the kit handles durability, ordering and triggers.

## Use in a Next app (MeyAvatar is the reference)

1. Depend on it (`workspace:*`) + `transpilePackages`.
2. Generate icons: `node ../meymatrix/pwa/scripts/gen-icons.mjs --src <logo> --out public/icons`.
3. Copy `public/sw.js` from MeyAvatar (self-contained worker: precache shell,
   NetworkFirst navigations with `/offline` fallback, `mey-sync` + push handlers).
4. Add `app/manifest.ts` from `MeyPwaConfig`, an `/offline` page, and mount
   `registerMeyServiceWorker()` + `useMeyPwa()` in the root layout.
5. Render the install/update banners with the kit's `MeyPwaPrompt` (from
   `@meymatrix/pwa/react`, fed by `useMeyPwa()`). The banner anchors at the
   TOP of the viewport (`prompt.css`): safe-area offset only on mobile —
   where the axial nav is a bottom dock — and below the
   `--mey-axial-nav-top-height` zone on desktop, where the bar rides the
   top. Never copy prompt positioning into the app.
5. Per table: `createMeySyncedStore("alias")` + push/pull against Supabase,
   registered once via `registerMeyFlush`.

## Rules

- Never cache `/auth/*` or POSTs in the worker; never put personal rows in a
  precache. Mirrors hold the signed-in user's rows only.
- Server code imports `@meymatrix/pwa/push/server`; client code imports
  `@meymatrix/pwa/push/client`. Crossing that line bundles Node into the browser.
  The package root (`@meymatrix/pwa`) is the client-safe surface
  (config + sync + react + push/client) and never re-exports the server.
- Storage keys stay lowercase (`mey-pwa`, `mey-pwa-install-dismissed`).
