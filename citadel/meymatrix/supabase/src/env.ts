/**
 * Shared-project env. Read from `NEXT_PUBLIC_*` — inlined per app bundle by
 * Next, so every app needs its own `.env.local` (see `citadel/.env.example`).
 * Safe to import from browser or server code: `process.env` only.
 */
export interface SupabaseEnv {
  url: string;
  publishableKey: string;
}

export function supabaseEnv(): SupabaseEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const missing = [
    !url ? "NEXT_PUBLIC_SUPABASE_URL" : null,
    !publishableKey ? "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" : null,
  ].filter((v): v is string => v !== null);
  if (missing.length > 0) {
    throw new Error(
      `[meymatrix/supabase] missing ${missing.join(", ")} — copy them from citadel/.env.local into the app's own .env.local`,
    );
  }
  return { url: url as string, publishableKey: publishableKey as string };
}
