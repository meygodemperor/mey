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

## Push rules

- `push/server` Node-only with `web-push`, imported by Route Handlers and Server Actions only
- `push/client` by client components only
- Subscriptions in shared `mey_push_subscriptions`
- VAPID ecosystem env: `NEXT_PUBLIC_MEY_PUSH_VAPID_PUBLIC`, `MEY_PUSH_VAPID_PRIVATE`

Per table: `createMeySyncedStore`, push/pull against Supabase, register once via `registerMeyFlush`.
