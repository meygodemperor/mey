import type { NextRequest } from "next/server";
import { meyProxy } from "@meygod/auth/proxy";

/**
 * Refresh the Supabase session on every request. The landing and cult pages
 * are browsable anonymously — registering/login is what needs a session — so
 * no global guard here.
 */
export async function proxy(request: NextRequest) {
  return meyProxy(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
