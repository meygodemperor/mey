import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { safeNextPath } from "@/lib/auth";

/** Email-confirmation and OAuth landing: exchange the code, then onward. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const next = safeNextPath(searchParams.get("next"));

  const providerError = searchParams.get("error");
  if (providerError) {
    return NextResponse.redirect(`${origin}/login?error=provider&next=${encodeURIComponent(next)}`);
  }

  const code = searchParams.get("code");
  if (code) {
    const client = await createServerSupabaseClient();
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    return NextResponse.redirect(`${origin}/login?error=exchange&next=${encodeURIComponent(next)}`);
  }

  return NextResponse.redirect(`${origin}/login?error=confirm`);
}
