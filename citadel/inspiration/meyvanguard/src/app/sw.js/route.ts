import { createServiceWorkerRoute } from "@meygod/pwa";

/**
 * The MeyVanguard service worker, served at /sw.js.
 *
 * Precaches the app shell (routes + brand assets) so the PWA opens offline;
 * static assets self-heal via stale-while-revalidate. Bump `version` to
 * invalidate every cached entry after a breaking change.
 */
export const GET = createServiceWorkerRoute({
  cacheName: "meyvanguard",
  version: "v1",
  precache: [
    "/",
    "/constitution",
    "/roadmap",
    "/customize",
    "/offline",
    "/manifest.webmanifest",
    "/favicon.svg",
    "/icon.svg",
    "/icon-192.png",
    "/icon-512.png",
    "/icon-maskable-512.png",
    "/og.png",
  ],
  offlineUrl: "/offline",
  navigationFallback: "/",
  runtime: [
    { match: "/_next/static/", strategy: "cache-first" },
    { match: "/_next/image", strategy: "stale-while-revalidate" },
  ],
});
