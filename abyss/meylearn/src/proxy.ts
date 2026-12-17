import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@meymatrix/supabase/server";

/**
 * Seat pages need a MeyLearn account; landing-adjacent public routes
 * (login, certificate verify, offline) stay open.
 * Keep PROTECTED_PREFIXES in sync with MEY_GUARDED_PREFIXES in src/lib/pwa.ts.
 */
const PROTECTED_PREFIXES = [
  "/map",
  "/lessons",
  "/practice",
  "/reviews",
  "/certificates",
  "/discussions",
  "/cohort",
  "/settings",
];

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
