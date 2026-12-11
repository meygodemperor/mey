import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@meymatrix/supabase/server";

/**
 * Session refresh on every route. MeyVanguard browsing is public —
 * every board reads signed-out — so no page is behind the guard;
 * acting (votes, delegations, signups, progress, reports) checks the
 * session in its route handler instead. Keep MEY_GUARDED_PREFIXES in
 * src/lib/pwa.ts in sync (both empty) if a seat page ever lands.
 */
const PROTECTED_PREFIXES: string[] = [];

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
