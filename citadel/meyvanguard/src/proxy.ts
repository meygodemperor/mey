import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@meymatrix/supabase/server";

/**
 * Session refresh on every route + the seat gate: the seven direction
 * pages are sign-in only. Landing, constitution, roadmap and
 * certificate verification stay public; hitting a guarded prefix
 * signed-out redirects to login with a return-to (`next`). The one
 * public exception under a guarded prefix is the public Hero Card
 * (/hero/<slug>). Keep MEY_GUARDED_PREFIXES in src/lib/pwa.ts in sync.
 */
const PROTECTED_PREFIXES: string[] = [
  "/hero",
  "/academy",
  "/call",
  "/alliance",
  "/agency",
  "/council",
  "/sword",
];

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
