import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@meygod/core/db";
import { MEY_AUTH, authCookieDomain } from "./constants";

export type MeySupabaseClient = SupabaseClient<Database>;

let singleton: MeySupabaseClient | null = null;

/**
 * Create a browser Supabase client. Cookies are shared across every Mey
 * subdomain in production so a session on one site is honoured on all.
 */
export function createMeyBrowserClient(): MeySupabaseClient {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: {
        domain: authCookieDomain(),
        path: MEY_AUTH.cookiePath,
        sameSite: MEY_AUTH.cookieSameSite,
        secure: MEY_AUTH.cookieSecure,
      },
    },
  );
}

/** Singleton browser client — safe to call from any client component. */
export function getMeyBrowserClient(): MeySupabaseClient {
  if (!singleton) singleton = createMeyBrowserClient();
  return singleton;
}
