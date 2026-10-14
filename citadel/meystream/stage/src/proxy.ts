import type { NextRequest } from "next/server";
import { meyProxy } from "@meygod/auth/proxy";

/**
 * Refresh the Supabase session on every request. The stage is publicly
 * watchable — /admin is guarded page-level by MeyAdminGate (sign-in +
 * allowlist) with RLS as the real guard, so no global middleware block here.
 */
export async function proxy(request: NextRequest) {
  return meyProxy(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
