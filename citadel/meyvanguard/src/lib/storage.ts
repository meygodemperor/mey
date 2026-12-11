/**
 * Public-bucket URL helpers — avatars, report photos and certificates
 * live in the public meyvanguard-* buckets; URLs derive from the
 * publishable project URL, never stored.
 */

function projectUrl(): string {
  return (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
}

export function bucketUrl(bucket: string, path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  const base = projectUrl();
  if (!base) return null;
  return `${base}/storage/v1/object/public/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export function avatarUrl(path: string | null | undefined): string | null {
  return bucketUrl("meyvanguard-avatars", path);
}

export function reportPhotoUrl(path: string | null | undefined): string | null {
  return bucketUrl("meyvanguard-report-photos", path);
}

export function certificateUrl(path: string | null | undefined): string | null {
  return bucketUrl("meyvanguard-certificates", path);
}
