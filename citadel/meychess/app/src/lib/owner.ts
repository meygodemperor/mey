/**
 * The owner's server identity — server-only, never shipped to the client.
 * The app is single-user (the operator): the browser never logs in; the
 * server stamps every write with the owner id and reads through the same
 * filter. The service key stays on the server side of the bundle.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const MEYCHESS_OWNER_UID =
  process.env.MEYCHESS_OWNER_UID ??
  "a9234c93-1f57-4c6c-a992-af317e6347e5";

let cached: SupabaseClient | null = null;

export function ownerClient(): SupabaseClient {
  if (!cached) {
    cached = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } },
    );
  }
  return cached;
}
