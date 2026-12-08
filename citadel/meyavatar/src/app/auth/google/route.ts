import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth";

/**
 * Google sign-in starter. Builds the Supabase authorize URL on the server
 * (PKCE verifier + S256 challenge via Node crypto) and stores the verifier
 * in the exact cookie the `/auth/callback` exchange reads back — so the
 * phone needs no scripts, no WebCrypto, and no hydration for this tap.
 * Works from any origin (prod domain, localhost, LAN IP) because the
 * return address is derived from the incoming request.
 */
export async function GET(request: NextRequest) {
  // request.url's host is the listen address in dev (0.0.0.0) — the real
  // origin comes from the Host header the phone actually sent.
  const url = new URL(request.url);
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const proto =
    request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "") ?? "http";
  const origin = `${proto}://${host}`;
  const next = safeNextPath(url.searchParams.get("next"));

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    return NextResponse.redirect(`${origin}/login?error=provider&next=${encodeURIComponent(next)}`);
  }
  const ref = new URL(supabaseUrl).hostname.split(".")[0];

  // High-entropy verifier (unreserved chars only, per RFC 7636) + S256 challenge.
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");

  // Same cookie the Supabase server client reads in /auth/callback:
  // `sb-<ref>-auth-token-code-verifier`, JSON-wrapped exactly as the
  // SDK writes it (its reader JSON-parses and drops anything else).
  // Short-lived, host-only (no Domain so it stays on this origin),
  // Lax so the top-level return trip carries it. No Secure flag — the
  // dev server runs over plain http on the LAN.
  const callback = new URL("/auth/callback", origin);
  callback.searchParams.set("next", next);
  const authorize = new URL(`${supabaseUrl}/auth/v1/authorize`);
  authorize.searchParams.set("provider", "google");
  authorize.searchParams.set("redirect_to", callback.toString());
  authorize.searchParams.set("code_challenge", challenge);
  authorize.searchParams.set("code_challenge_method", "s256");

  const response = NextResponse.redirect(authorize.toString());
  response.cookies.set(`sb-${ref}-auth-token-code-verifier`, JSON.stringify(verifier), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 300,
  });
  return response;
}
