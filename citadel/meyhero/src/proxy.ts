import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@meymatrix/supabase/server";

/**
 * Session refresh on every route + the seat gate: Hero, Call and Archive
 * are sign-in seats (acting needs a seat). Landing, Feed, Places,
 * Rankings, Campaigns (browsing + applying) stay public. Keep
 * MEY_GUARDED_PREFIXES in src/lib/pwa.ts in sync.
 */
const PROTECTED_PREFIXES: string[] = ["/hero", "/call", "/archive"];

export default async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;
  const guarded = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (guarded && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|_next/webpack-hmr|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)"],
};
