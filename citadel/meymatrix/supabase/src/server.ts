import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "./env";

/**
 * Server client for Server Components, Route Handlers and Server Actions.
 * Reads (and writes, where the context allows) the auth cookies.
 * Import from `@meymatrix/supabase/server` — never from client code.
 */
export async function createServerSupabaseClient(): Promise<SupabaseClient> {
  const { url, publishableKey } = supabaseEnv();
  const store = await cookies();
  return createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (toSet) => {
        for (const { name, value, options } of toSet) store.set(name, value, options);
      },
    },
  });
}

export interface SessionRefresh {
  response: NextResponse;
  user: User | null;
}

/**
 * Middleware session refresh. Call first in the app's `middleware.ts`, then
 * apply the app's own route guards on `response` — it already carries the
 * refreshed cookies, so return it (or a redirect built from the request).
 */
export async function updateSession(request: NextRequest): Promise<SessionRefresh> {
  const response = NextResponse.next({ request });
  const { url, publishableKey } = supabaseEnv();
  const client = createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value, options } of toSet) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        }
      },
    },
  });
  const { data } = await client.auth.getUser();
  return { response, user: data.user };
}
