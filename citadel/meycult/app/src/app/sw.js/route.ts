import { createServiceWorkerRoute } from "@meygod/pwa";

/**
 * The MeyCult service worker, served at /sw.js.
 * Version the precache after breaking changes.
 *
 * Development serves a self-evicting no-op worker instead of the real one:
 * Turbopack chunk URLs are stable across edits, so a caching worker would
 * pin stale JS against fresh SSR HTML (hydration mismatches + stale stages)
 * and self-perpetuate via cache-first hits. The no-op worker deletes every
 * cache it finds (healing browsers stuck on older workers), claims clients,
 * and never intercepts fetches.
 */
const DEV_NOOP_WORKER = `/* MeyCult dev no-op worker — evicts stale caches, intercepts nothing. */
self.addEventListener("install", function (event) {
  event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) { return caches.delete(key); }));
    }).then(function () { return self.clients.claim(); })
  );
});
`;

const prodGET = createServiceWorkerRoute({
  cacheName: "meycult",
  version: "v7",
  precache: [
    "/",
    "/whitepaper",
    "/bazaar/unveil",
    "/occult/initiate",
    "/occult/commence",
    "/occult/boon",
    "/bazaar",
    "/alchemy",
    "/prophecy",
    "/treasury",
    "/occult",
    "/atlas",
    "/pyramid",
    "/offline",
    "/manifest.webmanifest",
    "/favicon.svg",
    "/icons/icon-192.png",
    "/icons/icon-512.png",
    "/icons/maskable-512.png",
    "/icons/apple-touch-icon.png",
    "/products/influence.png",
    "/products/fate.png",
  ],
  offlineUrl: "/offline",
  navigationFallback: "/",
  runtime: [
    { match: "/_next/static/", strategy: "cache-first" },
    { match: "/_next/image", strategy: "stale-while-revalidate" },
  ],
});

export function GET(): Response {
  if (process.env.NODE_ENV !== "production") {
    return new Response(DEV_NOOP_WORKER, {
      headers: {
        "Content-Type": "application/javascript; charset=utf-8",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        "Service-Worker-Allowed": "/",
      },
    });
  }
  return prodGET();
}
