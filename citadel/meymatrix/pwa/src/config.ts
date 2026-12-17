/**
 * MeyPwaConfig — one per app. The app's `manifest.ts` route and layout both
 * read this, so the manifest, icons and theme never disagree.
 */
export interface MeyPwaIcon {
  src: string;
  sizes: string;
  type: string;
  purpose?: "any" | "maskable" | "monochrome";
}

export interface MeyPwaShortcut {
  name: string;
  url: string;
  description?: string;
}

export interface MeyPwaConfig {
  name: string;
  shortName: string;
  description: string;
  /** Where an install launches. Almost always "/". */
  startUrl: string;
  /** Scope the worker controls. Almost always "/". */
  scope: string;
  display?: "standalone" | "minimal-ui" | "browser";
  orientation?: "portrait" | "landscape" | "any";
  themeColor: string;
  backgroundColor: string;
  icons: MeyPwaIcon[];
  /** App-icon long-press targets. Kept short — deep seats, not pages. */
  shortcuts?: MeyPwaShortcut[];
}

/**
 * The standard icon set every Mey app generates from its logo source
 * (see `scripts/gen-icons.mjs`). Lives under `<app>/public/icons/`.
 */
export function standardMeyIcons(base = "/icons"): MeyPwaIcon[] {
  return [
    { src: `${base}/icon-192.png`, sizes: "192x192", type: "image/png", purpose: "any" },
    { src: `${base}/icon-512.png`, sizes: "512x512", type: "image/png", purpose: "any" },
    { src: `${base}/icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
  ];
}

/** True on the fleet dev tier — `dev.*` hosts, the same rule the naming
 *  helper below has always used. The kit's fast boot/shutdown paths key
 *  off this so production timing and behaviour never move. */
export function meyIsDevHost(host: string | null | undefined): boolean {
  return host?.startsWith("dev.") ?? false;
}

/**
 * Client-side dev-tier check: a `dev.*` hostname, or any non-production
 * build (local `next dev`). Server code passes the Host header to
 * {@link meyIsDevHost} instead.
 */
export function meyIsDevTier(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return typeof window !== "undefined" && meyIsDevHost(window.location.hostname);
}

/**
 * Dev-tier display naming: on the fleet's dev.* hosts the installed PWA is
 * "<Name> Dev" so its home-screen label never collides with the production
 * install. `host` is the request Host header (next/headers in manifest
 * routes and generateMetadata). Production hosts keep the plain name.
 */
export function meyDevTierName(name: string, host: string | null | undefined): string {
  return meyIsDevHost(host) ? `${name} Dev` : name;
}

/** Background Sync tag the worker and the flush scheduler agree on. */
export const MEY_SYNC_TAG = "mey-sync";

/** IndexedDB database holding every mirror store plus the shared outbox. */
export const MEY_PWA_DB = "mey-pwa";

/** Message the worker posts to clients when a sync event fires. */
export const MEY_FLUSH_MESSAGE = "mey-flush";

/** Window event fired after every flush completes — mirror may have moved. */
export const MEY_SYNC_EVENT = "mey-sync";

/** Flush scheduler defaults — angel-tuned, not load-bearing. */
export const MEY_FLUSH_INTERVAL_MS = 33333;
/** Idle backoff ceiling — a quiet app polls this rarely; writes reset it. */
export const MEY_FLUSH_MAX_INTERVAL_MS = 199998;
/** Coalescing window after a local write before the push fires. */
export const MEY_FLUSH_WRITE_DELAY_MS = 777;
export const MEY_MAX_ATTEMPTS = 66;
/** How often the online probe re-checks real connectivity. */
export const MEY_ONLINE_PROBE_MS = 33333;
/** How often a live page checks for a new worker, plus on foreground. */
export const MEY_SW_UPDATE_MS = 3333333;
/** Online probe timeout — a hung request counts as offline. */
export const MEY_ONLINE_PROBE_TIMEOUT_MS = 6666;
/** Dev-tier boot deferral — first flush/connectivity work waits for idle
 *  so it never competes with the first paint on a cold Pi node, and the
 *  idle callback is capped here so a busy main thread can't starve it. */
export const MEY_DEV_BOOT_DELAY_MS = 3333;
/** Dev-tier write coalescing — longer than production so HMR reload
 *  storms don't turn every write burst into a network flush. */
export const MEY_DEV_FLUSH_WRITE_DELAY_MS = 5555;
/** Hard cap on the pagehide (last-chance) flush — fire-and-forget past
 *  this so tab close / app eviction never waits on the network. */
export const MEY_FLUSH_HIDE_TIMEOUT_MS = 3330;
