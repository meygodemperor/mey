import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@meymatrix/supabase/server";

/**
 * The working seats need a Mey account (workshop board, materials
 * ledger, loadout planner — acting needs a seat); the factory front
 * door, catalogue and 3D forge stay public to browse. Session cookies
 * refresh on every route — the guard below only redirects. Keep
 * PROTECTED_PREFIXES in sync with MEY_GUARDED_PREFIXES in
 * src/lib/pwa.ts — both lists guard the same seats.
 */
const PROTECTED_PREFIXES = ["/orders", "/materials", "/loadout"];

export default async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;
  const guarded = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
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
