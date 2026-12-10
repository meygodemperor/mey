# @meymatrix/auth

The Mey ecosystem's shared account: email signup/login/logout plus Google
OAuth, and server session helpers against the one shared Supabase project.
No profiles, no app tables, no app logic.

## Imports

| Import | Use | Where |
|---|---|---|
| `@meymatrix/auth` (root) | client-safe account flows (`signUpWithPassword`, `signInWithPassword`, `signOut`) | client components |
| `@meymatrix/auth/client` | same client surface, explicit subpath | client code |
| `@meymatrix/auth/server` | `getSessionUser()` (server-validated), `requireUser()` | server code, route handlers |

The root never re-exports `./server`.

## Notes

- Session validation splits in two on purpose: server code uses
  `getSessionUser()` (`auth.getUser()`, validated); client code may use
  `getSession()` only for offline guards.
- Google sign-in: `signInWithGoogle()` on the client, or the server-route
  PKCE pattern in meyavatar (`src/app/auth/google/route.ts`).
- Password reset / profile fields are app concerns; this package owns only
  the account primitives.

## Reference wiring

MeyAvatar is the reference app (`src/components/AuthForm.tsx`,
`src/proxy.ts`, `src/lib/auth.ts`).
