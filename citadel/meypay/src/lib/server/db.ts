import "server-only";
import { createServiceSupabaseClient } from "@meymatrix/supabase/server";

/**
 * The server-side MeyPay client — service role, bypasses RLS. Every
 * mutation in the app flows through a Next route handler using this
 * client; the browser only ever reads (RLS public SELECT).
 */
export function serviceClient() {
  return createServiceSupabaseClient();
}

export type ServiceClient = ReturnType<typeof serviceClient>;
