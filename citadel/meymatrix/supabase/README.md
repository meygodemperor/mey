# @meymatrix/supabase

The Mey ecosystem's only Supabase pipe — browser/server client factories,
cookie handling and realtime subscriptions against the one shared project.
No app logic lives here.

## Imports

| Import | Use | Where |
|---|---|---|
| `@meymatrix/supabase` (root) | client-safe surface: `getBrowserClient`, realtime subscribers | client components, islands |
| `@meymatrix/supabase/client` | browser client factory | client code |
| `@meymatrix/supabase/server` | server client + `updateSession` for the proxy, `redirectWithSessionCookies` / `copySessionCookies` for guard redirects, `getPublicUrlFromStorage(bucket, path)` | server code, route handlers, `proxy.ts` |
| `@meymatrix/supabase/realtime` | `subscribeTableChanges` | client code |

The root never re-exports `./server`.

## Environment

Copy `citadel/.env.example` to the app's `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (sb_publishable_*)
- `SUPABASE_SERVICE_ROLE_KEY` — server-only, never in client code

## Database law

- One shared Supabase project for all Mey apps.
- Shared tables are prefixed `mey_*`; app-private tables use the app prefix
  (`meyavatar_*`, `meychess_*`). Older prefixes in
  `citadel/supabase/migrations/` are frozen history, not a pattern to follow.
- Migrations live in `citadel/supabase/migrations/` and are the only way the
  schema changes.
- Every table gets RLS. The owner-policy pattern to copy is
  `20261118000000_mey_pwa.sql` (`mey_push_subscriptions`).

## Reference wiring

MeyAvatar is the reference app (`src/proxy.ts`, `src/app/auth/*`,
`src/lib/transcend.ts` for realtime).
