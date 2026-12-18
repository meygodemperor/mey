import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { safeNextPath } from "@/lib/auth";

/**
 * Email-confirmation and OAuth landing: Supabase redirects here with a
 * `code` (or provider `error` params), we exchange the code for a session
 * and send the user on to their `next` page. Failures redirect to login
 * with a distinct `error` code (`provider` | `exchange` | `confirm`) plus a
 * server-side log line, so the cause is diagnosable from the terminal.
 */
export async function GET(request: NextRequest) {
  // Next dev builds request.url from the listen address (0.0.0.0), not the
  // Host the phone sent — so the origin comes from the headers instead,
  // which keeps the landing address right on prod, localhost, and LAN.
  const url = new URL(request.url);
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const proto =
    request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "") ?? "http";
  const origin = proto + "://" + host;
  const next = safeNextPath(url.searchParams.get("next"));

  const providerError = url.searchParams.get("error");
  if (providerError) {
    console.error(
      "[auth/callback] provider refused: " + providerError + " — " + (url.searchParams.get("error_description") ?? "no description"),
    );
    return NextResponse.redirect(
      origin + "/login?error=provider&next=" + encodeURIComponent(next),
    );
  }

  const code = url.searchParams.get("code");
  if (code) {
    const client = await createServerSupabaseClient();
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(origin + next);
    console.error("[auth/callback] code exchange failed: " + error.message);
    // Retry once via a fresh Google code: a cold dev compile (fleet
    // wake) can outlive the first code's validity. Cookie-guarded so a
    // persistent failure still lands on login?error=exchange.
    if (!request.cookies.get("mey-auth-retry")?.value) {
      const retry = NextResponse.redirect(
        origin + "/auth/google?next=" + encodeURIComponent(next),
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
      origin + "/login?error=exchange&next=" + encodeURIComponent(next),
    );
  }

  console.error("[auth/callback] hit with no code and no provider error");
  return NextResponse.redirect(origin + "/login?error=confirm");
}
