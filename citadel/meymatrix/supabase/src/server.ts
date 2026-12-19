import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "./env";

/**
 * Server client for Server Components, Route Handlers and Server Actions.
 * Reads (and writes, where the context allows) the auth cookies.
 * Import from `@meymatrix/supabase/server` — never from client code.
 */
/** Shared-cookie domain from a public host header. The fleet dev tier
 * reaches `next dev` through nginx + an SSH tunnel, so the listen host
 * (`request.nextUrl.hostname`, e.g. 0.0.0.0) is NOT the public host —
 * deriving the cookie domain from it silently drops `.meyempire.com`
 * on dev and writes host-only duplicates next to the shared cookie
 * (prod/Vercel unaffected, which hid this). Always prefer the
 * forwarded/public Host the browser actually used. */
function sharedCookieDomain(hostish: string | null | undefined): string | undefined {
  const hostname = (hostish ?? "").split(":")[0]?.trim().toLowerCase();
  return hostname?.endsWith(".meyempire.com") ? ".meyempire.com" : undefined;
}

export async function createServerSupabaseClient(): Promise<SupabaseClient> {
  const { url, publishableKey } = supabaseEnv();
  const store = await cookies();
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "";
  const domain = sharedCookieDomain(host);
  return createServerClient(url, publishableKey, {
    cookieOptions: { domain },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (toSet) => {
        // RSC renders are read-only: store.set throws there ("Cookies can
        // only be modified in a Server Action or Route Handler") when
        // supabase-js refreshes mid-render, killing requireSeat-style
        // guards. Middleware already persisted refreshed cookies on the
        // request, so swallow the RSC write and keep the session.
        for (const { name, value, options } of toSet) {
          try {
            store.set(name, value, options);
          } catch {
            /* read-only RSC context — middleware owns cookie writes */
          }
        }
      },
    },
  });
}

/**
 * Service-role client — server-only, bypasses RLS. For single-operator
 * appliances and server routes that stamp the owner identity themselves.
 * Never import from client code; the key must never be NEXT_PUBLIC_*.
 * This is the one sanctioned pipe for service-role access — apps should
 * not reach for `@supabase/supabase-js` directly to build one.
 */
export function createServiceSupabaseClient(): SupabaseClient {
  const { url } = supabaseEnv();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not set — copy it into the app's .env.local (server-only; never prefix it NEXT_PUBLIC_).",
    );
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export interface SessionRefresh {
  response: NextResponse;
  user: User | null;
}

/**
 * Copy every cookie refreshed onto `source` (the updateSession response)
 * onto another response — the redirect you build when a guard refuses.
 * A bare `NextResponse.redirect(url)` silently DROPS the refreshed
 * session cookies updateSession just wrote (session-drop fix: the guard
 * redirect used to discard the supabase response and return a fresh
 * redirect, so a rotated/expired cookie never reached the browser and
 * the next request re-refreshed against the stale jar forever).
 */
export function copySessionCookies(target: NextResponse, source: NextResponse): NextResponse {
  for (const cookie of source.cookies.getAll()) {
    target.cookies.set(cookie.name, cookie.value, {
      expires: cookie.expires,
      maxAge: cookie.maxAge,
      domain: cookie.domain,
      path: cookie.path,
      secure: cookie.secure,
      httpOnly: cookie.httpOnly,
      sameSite: cookie.sameSite,
      partitioned: cookie.partitioned,
      priority: cookie.priority,
    });
  }
  return target;
}

/**
 * Redirect that keeps updateSession's refreshed cookies. Seat proxies
 * MUST use this (or copySessionCookies) for unauthenticated redirects —
 * never `NextResponse.redirect(url)` on its own after updateSession.
 */
export function redirectWithSessionCookies(url: URL, sessionResponse: NextResponse): NextResponse {
  return copySessionCookies(NextResponse.redirect(url), sessionResponse);
}

/**
 * Public URL for a Storage object, server-side — the helper apps used to
 * hand-roll as `storage.from(bucket).getPublicUrl(path).data.publicUrl`
 * in every component. Async because the server client factory is.
 */
export async function getPublicUrlFromStorage(bucket: string, path: string): Promise<string> {
  const client = await createServerSupabaseClient();
  return client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

/**
 * Middleware session refresh. Call first in the app's `middleware.ts`, then
 * apply the app's own route guards on `response` — it already carries the
 * refreshed cookies, so return it (or a redirect built from the request).
 * When you DO redirect, build it with redirectWithSessionCookies(url,
 * response) so the refreshed cookies ride along instead of being dropped.
 */
export async function updateSession(request: NextRequest): Promise<SessionRefresh> {
  const response = NextResponse.next({ request });
  const { url, publishableKey } = supabaseEnv();
  // Public host from headers, never nextUrl.hostname (dev listen host).
  const publicHost =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.hostname;
  const domain = sharedCookieDomain(publicHost);
  const client = createServerClient(url, publishableKey, {
    cookieOptions: { domain },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value, options } of toSet) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        }
      },
    },
  });
  const { data } = await client.auth.getUser();
  return { response, user: data.user };
}
