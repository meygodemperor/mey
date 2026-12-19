import { createHash, randomBytes } from "node:crypto";
import type { User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { redirect } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "./client";

/**
 * Server account helpers. Import from `@meymatrix/auth/server` — Server
 * Components, Route Handlers and Server Actions only.
 */

/** The signed-in user, or null. Validated against the Supabase server. */
export async function getSessionUser(): Promise<User | null> {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();
  return data.user;
}

/**
 * The signed-in user, or a redirect to login preserving `nextPath` for the
 * post-login return. Call at the top of protected Server Components.
 */
export async function requireUser(nextPath: string, loginPath = "/login"): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect(`${loginPath}?next=${encodeURIComponent(nextPath)}`);
  return user;
}

/**
 * Standard Google sign-in starter (kit-owned — apps must not copy this
 * logic). Builds the Supabase authorize URL on the server (PKCE
 * verifier + S256 challenge via Node crypto) and stores the verifier
 * in the exact cookie the callback exchange reads back — so the
 * phone needs no scripts, no WebCrypto, and no hydration for this
 * tap. Works from any origin (prod domain, localhost, LAN IP)
 * because the return address derives from the incoming request.
 * Mount as `export const GET = createGoogleRoute({ fallback })` in
 * the app's `app/auth/google/route.ts`.
 */
export function createGoogleRoute(options?: { fallback?: string }) {
  const fallback = options?.fallback ?? "/";
  return async function GET(request: NextRequest) {
    const url = new URL(request.url);
    const host =
      request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
    const proto =
      request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "") ?? "http";
    const origin = proto + "://" + host;
    const next = safeNextPath(url.searchParams.get("next"), fallback);

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!supabaseUrl) {
      return NextResponse.redirect(
        origin + "/login?error=provider&next=" + encodeURIComponent(next),
      );
    }
    const ref = new URL(supabaseUrl).hostname.split(".")[0];

    // High-entropy verifier (unreserved chars only, per RFC 7636) + S256 challenge.
    const verifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");

    // Same cookie the Supabase server client reads in /auth/callback:
    // `sb-<ref>-auth-token-code-verifier`, JSON-wrapped exactly as the
    // SDK writes it (its reader JSON-parses and drops anything else).
    // Short-lived, host-only (no Domain so it stays on this origin),
    // Lax so the top-level return trip carries it. No Secure flag —
    // the dev server runs over plain http on the LAN.
    const callback = new URL("/auth/callback", origin);
    callback.searchParams.set("next", next);
    const authorize = new URL(supabaseUrl + "/auth/v1/authorize");
    authorize.searchParams.set("provider", "google");
    authorize.searchParams.set("redirect_to", callback.toString());
    // Always show Google's account chooser (owner law 2026-12-18):
    // signed-in accounts are one click, never a forced password
    // re-entry. Without this param Google silently SSOs for a single
    // remembered account and drops to identifier entry otherwise.
    authorize.searchParams.set("prompt", "select_account");
    authorize.searchParams.set("code_challenge", challenge);
    authorize.searchParams.set("code_challenge_method", "s256");

    const response = NextResponse.redirect(authorize.toString());
    response.cookies.set("sb-" + ref + "-auth-token-code-verifier", JSON.stringify(verifier), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 300,
    });
    return response;
  };
}

/**
 * Standard OAuth/email-link return (kit-owned — apps must not copy
 * this logic). Exchanges the code for a session and sends the user
 * to their `next` page. On exchange failure it retries ONCE via a
 * fresh Google code (cookie-guarded): a cold dev compile (fleet
 * wake) can outlive the first code's validity, and the retry —
 * silent SSO when a Google session + consent already exist — makes
 * that invisible instead of dumping the user on the password form.
 * Mount as `export const GET = createCallbackRoute({ fallback })`
 * in the app's `app/auth/callback/route.ts`.
 */
export function createCallbackRoute(options?: { fallback?: string }) {
  const fallback = options?.fallback ?? "/";
  return async function GET(request: NextRequest) {
    // Next dev builds request.url from the listen address (0.0.0.0), not
    // the Host the phone sent — origin comes from the headers instead,
    // which keeps the landing address right on prod, localhost, LAN.
    const url = new URL(request.url);
    const host =
      request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
    const proto =
      request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "") ?? "http";
    const origin = `${proto}://${host}`;
    const next = safeNextPath(url.searchParams.get("next"), fallback);

    const providerError = url.searchParams.get("error");
    if (providerError) {
      console.error(
        `[auth/callback] provider refused: ${providerError} — ${url.searchParams.get("error_description") ?? "no description"}`,
      );
      return NextResponse.redirect(
        `${origin}/login?error=provider&next=${encodeURIComponent(next)}`,
      );
    }

    const code = url.searchParams.get("code");
    if (code) {
      const client = await createServerSupabaseClient();
      const { error } = await client.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(`${origin}${next}`);
      console.error(`[auth/callback] code exchange failed: ${error.message}`);
      if (!request.cookies.get("mey-auth-retry")?.value) {
        const retry = NextResponse.redirect(
          `${origin}/auth/google?next=${encodeURIComponent(next)}`,
        );
        retry.cookies.set("mey-auth-retry", "1", {
          httpOnly: true,
          sameSite: "lax",
          path: "/auth",
          maxAge: 300,
        });
        return retry;
      }
      return NextResponse.redirect(
        `${origin}/login?error=exchange&next=${encodeURIComponent(next)}`,
      );
    }

    console.error("[auth/callback] hit with no code and no provider error");
    return NextResponse.redirect(`${origin}/login?error=confirm`);
  };
}
