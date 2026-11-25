/**
 * Keep post-login redirects on-site. Anything else falls back to home.
 */
export function safeNextPath(value: string | null, fallback = "/"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}
