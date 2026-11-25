export function isAbsoluteUrl(src: string): boolean {
  return /^https?:\/\//i.test(src) || src.startsWith("data:") || src.startsWith("blob:");
}

/** Resolve a possibly-relative image path against a CDN/base. Pure, no env. */
export function resolveImage(src: string, base?: string): string {
  if (!src) return base ?? src;
  if (isAbsoluteUrl(src) || !base) return src;
  const b = base.replace(/\/+$/, "");
  const s = src.startsWith("/") ? src : `/${src}`;
  return `${b}${s}`;
}
