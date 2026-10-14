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
 * The cookie domain to actually use. Never set on localhost — a `.meygod.com`
 * domain on `localhost` breaks cookie writes, so development falls back to
 * host-only cookies.
 */
export function authCookieDomain(): string | undefined {
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")) {
      return undefined;
    }
    return MEY_AUTH.cookieDomain;
  }
  // Server: only subdomain-share in production.
  return process.env.NODE_ENV === "production" ? MEY_AUTH.cookieDomain : undefined;
}

/** OAuth callback route that `signInWithOAuth` returns to. */
export const MEY_AUTH_CALLBACK = "/auth/callback";
