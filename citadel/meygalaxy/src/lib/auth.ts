/**
 * Re-export of the kit helper with this app's seat default (/dashboard).
 * New code may import `safeNextPath` from `@meymatrix/auth/client`
 * directly and pass the fallback explicitly.
 */
import { safeNextPath as kitSafeNextPath } from "@meymatrix/auth/client";

export function safeNextPath(value: string | null, fallback = "/dashboard"): string {
  return kitSafeNextPath(value, fallback);
}
