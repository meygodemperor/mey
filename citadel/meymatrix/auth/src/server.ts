import type { User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { redirect } from "next/navigation";

/**
 * Server account helpers. Import from `@meymatrix/auth/server` — Server
 * Components, Route Handlers and Server Actions only.
 */

/** The signed-in user, or null. Validated against the Supabase server. */
export async function getSessionUser(): Promise<User | null> {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();
  return data.user;
}

/**
 * The signed-in user, or a redirect to login preserving `nextPath` for the
 * post-login return. Call at the top of protected Server Components.
 */
export async function requireUser(nextPath: string, loginPath = "/login"): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect(`${loginPath}?next=${encodeURIComponent(nextPath)}`);
  return user;
}
