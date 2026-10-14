import { NextResponse, type NextRequest } from "next/server";
import { createMeyServerClient } from "@meygod/auth/server";

/** Only allow same-origin, absolute-path redirects. */
function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/oracle/initiate";
  return value;
}

/** OAuth / email callback: exchange the code for a session, then land. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (code) {
    const supabase = await createMeyServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/oracle/commence?auth=error`);
}
