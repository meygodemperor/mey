import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@meygod/core/db";
import { MEY_AUTH, authCookieDomain } from "./constants";

export type MeySupabaseServerClient = ReturnType<typeof createServerClient<Database>>;

/**
 * Per-request server Supabase client for Server Components, Route Handlers,
 * and Server Actions. Never cache this across requests.
 */
export async function createMeyServerClient(): Promise<MeySupabaseServerClient> {
  const cookieStore = await cookies();
  const domain = authCookieDomain();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: {
        domain,
        path: MEY_AUTH.cookiePath,
        sameSite: MEY_AUTH.cookieSameSite,
        secure: MEY_AUTH.cookieSecure,
      },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Components cannot write cookies — the proxy refreshes
            // the session on every request instead.
          }
        },
      },
    },
  );
}
