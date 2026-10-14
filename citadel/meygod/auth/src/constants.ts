/**
 * MeyAuth — shared auth configuration for every Mey app.
 *
 * These constants are the single source of truth for cookie behaviour,
 * public paths, and session config. Every Supabase client across the
 * ecosystem uses them, so a session minted on one Mey subdomain is
 * honoured on every other.
 */

export const MEY_AUTH = {
  /** Cookie domain — scoped to every Mey subdomain in production. */
  cookieDomain: ".meygod.com",
  cookieSameSite: "lax" as const,
  cookieSecure: true,
  cookiePath: "/",

  /** Storage key used by the auth client. */
  storageKey: "meygod-auth",

  /** Paths that never require authentication. */
  publicPaths: [
    "/auth",
    "/api/auth",
    "/_next",
    "/favicon.ico",
    "/api/health",
  ],

  /** Where to send users after login / logout. */
  redirectAfterLogin: "/trials",
  redirectAfterLogout: "/",
} as const;

/**
 * The cookie domain to actually use.
 *
 * - Never set on localhost / *.local — a domain there breaks cookie writes,
 *   so development always falls back to host-only cookies.
 * - Otherwise an app may override with `NEXT_PUBLIC_MEY_AUTH_COOKIE_DOMAIN`
 *   (e.g. `.meycult.com` to share subdomains, or `none` for host-only on a
 *   single domain that isn't under `.meygod.com`).
 * - Unset → the shared `.meygod.com` scope in production (unchanged).
 */
function cookieDomainOverride(): string | undefined {
  const raw = process.env.NEXT_PUBLIC_MEY_AUTH_COOKIE_DOMAIN;
  if (raw === undefined) return undefined;
  if (raw === "" || raw === "none") return undefined;
  return raw;
}

export function authCookieDomain(): string | undefined {
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")) {
      return undefined;
    }
    return cookieDomainOverride() ?? MEY_AUTH.cookieDomain;
  }
  // Server: only subdomain-share in production.
  if (process.env.NODE_ENV !== "production") return undefined;
  return cookieDomainOverride() ?? MEY_AUTH.cookieDomain;
}

/** OAuth callback route that `signInWithOAuth` returns to. App-overridable
 * via `NEXT_PUBLIC_MEY_AUTH_CALLBACK` (e.g. MeyCult uses `/occult/commune`). */
export const MEY_AUTH_CALLBACK =
  process.env.NEXT_PUBLIC_MEY_AUTH_CALLBACK ?? "/auth/callback";
