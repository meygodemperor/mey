---
name: mey-pwa-sync
description: Use when touching service workers, manifests, offline pages, IndexedDB sync, push notifications, or PWA installability in any Mey app. Encodes the Mey offline-first always-on standard with MeyAvatar as reference.
---

# Mey PWA Sync

Every app that installs the PWA kit is installable and works offline (static-variant apps like MeyGateway deliberately ship no PWA — see templates/app README for variants). IndexedDB is the source of truth the UI reads. Supabase is the backend it converges with, never the other way round.

`@meymatrix/pwa` owns the kit: installability, sync engine with mirrors and op outbox, flush triggers, and push. App owns store declarations and push/pull mapping.

## Wire a new app — MeyAvatar is the reference; new apps start from `citadel/templates/app`

1. `workspace:*` dep plus `transpilePackages`
2. Icons via `pwa/scripts/gen-icons.mjs` (or an app-local generator, e.g. meychess `gen_icons.py`)
3. App-owned `public/sw.js` — copy MeyAvatar. Workers cannot resolve workspace packages, worker stays self-contained.
4. `app/manifest.ts` from `MeyPwaConfig`, public `/offline` fallback page
5. `registerMeyServiceWorker()` plus `useMeyPwa()` in root layout, production-only registration

## Worker rules

- Registration production-only, never in dev
- Never cache `/auth/*`, push routes, or POSTs
- Never precache personal rows — mirrors hold signed-in user's rows only
- Precache shell, NetworkFirst navigations with `/offline` fallback
- **readyState rule:** `registerMeyServiceWorker` registers immediately
  (plus the background-sync request) when `document.readyState ===
  "complete"` at mount, else on window `load` (once). Hydration landing
  after `load` must never strand the origin with no worker. The kit
  function is the sole registration site — app-side `readyState` /
  direct `serviceWorker.register` copies are forbidden (they drift and
  double-register); verify prod registrations = 1 after deploy.

## Push rules

- `push/server` Node-only with `web-push`, imported by Route Handlers and Server Actions only
- `push/client` by client components only
- Subscriptions in shared `mey_push_subscriptions`
- VAPID ecosystem env: `NEXT_PUBLIC_MEY_PUSH_VAPID_PUBLIC`, `MEY_PUSH_VAPID_PRIVATE`

Per table: `createMeySyncedStore`, push/pull against Supabase, register once via `registerMeyFlush`.

## Offline queue law

- **Queue only on NETWORK failure** — a `TypeError` from fetch,
  `navigator.onLine === false` at catch time, an abort/timeout, or a 5xx
  (kit: `meyIsNetworkFailure` in `@meymatrix/pwa/sync`). Retry those.
- **Never queue on a refusal the server answered** — 4xx, a Postgrest
  error code, or a validation throw will never land on retry. Kit
  `meyFlushOutbox` dead-letters refusals (and exhausted network retries)
  to the `dead-letter` store instead of retrying to `MEY_MAX_ATTEMPTS`
  and dropping silently; read them with `meyDeadLetterOps`, replay with
  `meyReplayDeadLetters` only after fixing the cause.
- Hand-rolled fetch queues in app code follow the same classification —
  and must surface the dead-letter count honestly. A board that badges
  every refused op as "pending" forever (pending-count UI with no
  dead-letter path) is the anti-pattern: the badge lies, the queue
  wedges behind poisoned ops, and the user can never tell a refusal
  from a slow network.

## App-frame contract (round 11 — the "it's an app, not a page" rules)

Installed PWAs must behave like apps, not documents:

- **Document lock**: `html, body { overscroll-behavior: none; }` and
  the app frame at `100dvh` with `overflow: hidden`; inner regions
  own scrolling with `overscroll-behavior: contain`. Kit:
  `<MeyShell frame="app">` (MeyEditorShell precedent).
- **No iOS focus zoom**: text controls render at ≥16px on coarse
  pointers (`@media (pointer: coarse)` in controls.css/chats;
  opt out per-control with `.mey-control-dense`). Sub-16px inputs
  make Safari zoom on focus AND stay zoomed after blur.
- **Viewport**: `viewportFit: "cover"` + `interactiveWidget:
  "resizes-content"` so safe-area insets apply and the keyboard
  resizes content instead of overlaying it.
- **Safe areas**: fixed-bottom surfaces (composers, FABs, banners)
  pad by `env(safe-area-inset-bottom)`; top chrome by inset-top.
- Template globals ship the lock by default; scrolling marketing
  pages opt out explicitly.

## MeyShell z-stack + iOS backing (Round 17)

- **Stack, lowest to highest:** ambient stage (`MeyBackground`, z-0)
  < iOS Safari bottom-bar backing plate (z-1) < content wrapper
  (z-10) < dock/nav (z-50). The backing solidifies only the
  background below the dock zone; above the stage, below content,
  it can never paint over content or move the nav.
- **Never nest the backing inside the nav's own stacking context.**
  That was the Round 17 failure: a plate nested in the nav paints
  over the whole page. Shell-level placement only.
- **The backing renders only on iOS WebKit**, gated by
  `@supports (-webkit-touch-callout: none)` (every iOS browser is
  WebKit with the same floating bar). **Chrome and emulators cannot
  trigger that gate** — on desktop the plate's computed style is
  inert (`content: none`-class off state), so never sign the plate
  off from desktop/emulator captures; it needs real iOS WebKit.
- Current state (Round 18): the plate is opt-in via MeyShell's
  `iosBacking` prop and absent by default (not enabled for MeyAvatar);
  the stack + gate rules above are the contract it keeps when enabled.

## Dead letters are pending writes (2026-12-18 incident law)

Refused ops dead-letter out of the outbox (offline queue law). Any
pull sweep that deletes local rows the server lacks MUST treat
dead-lettered rowIds as pending — use kit `meyUnconvergedRowIds(store)`
(or `meyUnconvergedOps`) instead of counting the outbox alone, or the
sweep deletes the user's refused-but-unsynced row (MeyAvatar board
marks, 2026-12-18). Kit behaviour since the fix: `meyFlushOutbox` pull
phase already counts dead-lettered rows as pending, `MeyFlushResult`
carries `deadLetteredTotal`, `useMeyPwa()` exposes `deadLetterCount`
+ `replayDeadLetters()`, enqueueing a fresh write supersedes a dead
letter for the same row, and `registerMeyFlush` replays dead letters
once at boot so devices self-heal after the cause is deployed away.
Never badge a dead-lettered row as merely "pending" forever, and
never drop it silently.
