import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./env";

/**
 * The browser client — one per page load, shared by callers. Import from
 * `@meymatrix/supabase/client` (client components, event handlers).
 */
let cached: SupabaseClient | null = null;

export function getBrowserClient(): SupabaseClient {
  if (cached) return cached;
  const { url, publishableKey } = supabaseEnv();
  // Shared session across meyempire.com (owner law 2026-12-18): on
  // *.meyempire.com hosts the auth cookie rides Domain=.meyempire.com,
  // so signing in on ANY app signs every app in. Localhost stays
  // host-only (browsers reject foreign-domain cookies there anyway).
  const host = typeof window !== "undefined" ? window.location.hostname : "";
  const domain = host.endsWith(".meyempire.com") ? ".meyempire.com" : undefined;
  cached = createBrowserClient(url, publishableKey, { cookieOptions: { domain } });
  return cached;
}
