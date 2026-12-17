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
   registered once via `registerMeyFlush`. Apps without their own mount can
   use the kit's `MeyPwaMount` (from `@meymatrix/pwa/react`) instead of
   copying the register + banner wiring.

## Rules

- Never cache `/auth/*` or POSTs in the worker; never put personal rows in a
  precache. Mirrors hold the signed-in user's rows only.
- Server code imports `@meymatrix/pwa/push/server`; client code imports
  `@meymatrix/pwa/push/client`. Crossing that line bundles Node into the browser.
  The package root (`@meymatrix/pwa`) is the client-safe surface
  (config + sync + react + push/client) and never re-exports the server.
- Storage keys stay lowercase (`mey-pwa`, `mey-pwa-install-dismissed`).

## Dev tier (`dev.*` hosts) — fast boot, fast shutdown

Fleet dev nodes (`dev.<app>…`, `next dev` on a Pi) boot and evict often, so
the kit takes fast paths there — detected by `meyIsDevTier()` (`dev.*`
hostname or any non-production build; server code uses `meyIsDevHost(host)`,
the same `dev.` rule `meyDevTierName` has always used). Production hosts
run the original timing and behaviour untouched:

- No worker: registration is skipped, stray-worker cleanup runs once at
  idle, Background Sync registration is a no-op, and push subscribe/get/
  unsubscribe short-circuit (no `serviceWorker.ready` pend-forever).
- No boot network: the mount-time connectivity probe and its interval
  don't run (`navigator.onLine` is trusted), and the worker update checks
  (`getRegistration`/`update()`/update timer) never arm.
- Flush at idle: `kickMeyFlush()` and the write coalescer defer to
  `requestIdleCallback` (capped at `MEY_DEV_BOOT_DELAY_MS`), the polling
  floor is the idle ceiling (`MEY_FLUSH_MAX_INTERVAL_MS`), and the first
  poll waits out the boot delay.
- Shutdown never waits: the `pagehide` last-chance flush is capped at
  `MEY_FLUSH_HIDE_TIMEOUT_MS`, fire-and-forget, and never queues a re-run
  behind a live flush. `unregisterMeyFlush()` removes every listener and
  timer it installed.
- IndexedDB keeps one cached connection (yielded instantly on another
  tab's version bump) instead of open-per-operation — priming and pulls
  no longer pay an open+close per store per row.
