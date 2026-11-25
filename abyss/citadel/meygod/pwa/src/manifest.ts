export interface PwaIcon {
  src: string;
  sizes?: string;
  type?: string;
  purpose?: "any" | "maskable" | "monochrome";
}

/**
 * A web app manifest. Structurally compatible with Next's
 * `MetadataRoute.Manifest`, without depending on Next.
 */
export interface PwaManifest {
  name: string;
  short_name: string;
  description?: string;
  start_url?: string;
  scope?: string;
  display?: "fullscreen" | "standalone" | "minimal-ui" | "browser";
  orientation?: string;
  background_color?: string;
  theme_color?: string;
  icons?: PwaIcon[];
  [key: string]: unknown;
}

const DEFAULTS: Partial<PwaManifest> = {
  start_url: "/",
  scope: "/",
  display: "standalone",
  background_color: "#000000",
  theme_color: "#000000",
};

/** Build a manifest with the sensible PWA defaults filled in. */
export function createManifest(manifest: PwaManifest): PwaManifest {
  return { ...DEFAULTS, ...manifest };
}
