import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * OAuth callback helper — host route calls this with its server client,
 * then redirects to `next` (default '/').
 */
export async function exchangeCodeForSession(
  supabase: SupabaseClient,
  code: string | null,
  next = '/',
): Promise<{ next: string; error: string | null }> {
  if (!code) return { next, error: 'missing_code' }
  const { error } = await supabase.auth.exchangeCodeForSession(code)
  return { next, error: error ? error.message : null }
}
