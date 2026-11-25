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
  cached = createBrowserClient(url, publishableKey);
  return cached;
}
