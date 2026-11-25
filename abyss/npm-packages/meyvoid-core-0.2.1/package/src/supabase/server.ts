import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export interface ServerEnv {
  url: string;
  anonKey: string;
}

function env(): ServerEnv {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  };
}

/** Next.js Server Component / Route Handler / Server Action client. */
export async function createSupabaseServerClient(override: Partial<ServerEnv> = {}) {
  const { url, anonKey } = { ...env(), ...override };
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component — read-only there.
          // The proxy refreshes sessions on every request.
        }
      },
    },
  });
}
