import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@meymatrix/supabase/server";

/**
 * Seat pages need a Mey account; the landing and the festival stay public.
 * Session cookies refresh on every route — the guard below only redirects.
 */
const PROTECTED_PREFIXES = ["/transcend", "/enlighten", "/manifest", "/evolve", "/quests", "/citadel", "/mcp", "/ai"];

export default async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;
  const guarded = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (guarded && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    // Keep the full incoming path (query included) so a re-login returns
    // to the exact seat, not just its pathname.
    url.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // _next/webpack-hmr carries the dev websocket — it must never hit the auth
  // proxy or the HMR connection wedges.
  matcher: ["/((?!_next/static|_next/image|_next/webpack-hmr|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)"],
};
