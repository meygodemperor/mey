import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@meymatrix/supabase/server";

/**
 * Session refresh on every route + the account gate: browsing is public
 * (PLAN §7 — matters, opportunities, agencies and heroes are readable
 * signed-out; acting needs a seat). Only the Sword — your own account —
 * is sign-in only; hitting it signed-out redirects to login with a
 * return-to (`next`). Keep MEY_GUARDED_PREFIXES in src/lib/pwa.ts in sync.
 */
const PROTECTED_PREFIXES: string[] = ["/sword"];

function isPublicHeroCard(pathname: string): boolean {
  // /hero/<slug> — a public card, not the editor at /hero.
  return /^\/hero\/[^/]+$/.test(pathname);
}

export default async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;
  const guarded =
    !isPublicHeroCard(pathname) &&
    PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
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
