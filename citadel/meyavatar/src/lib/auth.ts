/**
 * Keep post-login redirects on-site. Anything else falls back to the sun seat.
 */
export function safeNextPath(value: string | null, fallback = "/transcend"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}
