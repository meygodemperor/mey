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
  const { searchParams, origin } = new URL(request.url);
  const next = safeNextPath(searchParams.get("next"));

  const providerError = searchParams.get("error");
  if (providerError) {
    console.error(
      `[auth/callback] provider refused: ${providerError} — ${searchParams.get("error_description") ?? "no description"}`,
    );
    return NextResponse.redirect(
      `${origin}/login?error=provider&next=${encodeURIComponent(next)}`,
    );
  }

  const code = searchParams.get("code");
  if (code) {
    const client = await createServerSupabaseClient();
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    console.error(`[auth/callback] code exchange failed: ${error.message}`);
    return NextResponse.redirect(
      `${origin}/login?error=exchange&next=${encodeURIComponent(next)}`,
    );
  }

  console.error("[auth/callback] hit with no code and no provider error");
  return NextResponse.redirect(`${origin}/login?error=confirm`);
}
