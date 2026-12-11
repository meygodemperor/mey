import { getBrowserClient } from "@meymatrix/supabase/client";

/**
 * Browser account flows. Import from `@meymatrix/auth/client` (client
 * components, event handlers). Results pass through the Supabase shape —
 * check `error`, then `data.user` / `data.session`.
 */
export function signUpWithPassword(email: string, password: string, emailRedirectTo?: string) {
  return getBrowserClient().auth.signUp({
    email,
    password,
    ...(emailRedirectTo ? { options: { emailRedirectTo } } : {}),
  });
}

export function signInWithPassword(email: string, password: string) {
  return getBrowserClient().auth.signInWithPassword({ email, password });
}

/**
 * Google SSO via the shared Supabase project (must be enabled in the
 * dashboard with the project's OAuth client). Bounce through the app's
 * `/auth/callback` so the session lands in cookies, then on to `nextPath`.
 * Returns Supabase's `{ data: { url }, error }` — the caller redirects to
 * `data.url`. Browser only (`window.location.origin`).
 */
export function signInWithGoogle(nextPath = "/") {
  const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
  return getBrowserClient().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });
}

/**
 * Keep post-login redirects on-site. Anything not starting with a single
 * "/" (protocol-relative "//evil" included) falls back. Lives here so every
 * app's auth callback gets the same safe default instead of reinventing it.
 */
export function safeNextPath(value: string | null, fallback = "/"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}

export function signOut() {
  return getBrowserClient().auth.signOut();
}
