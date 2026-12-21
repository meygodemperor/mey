/**
 * MeyTranscendance service worker — app-owned, self-contained (no kit imports;
 * workers can't resolve workspace packages). Cache-first shell, offline-first
 * data lives in IndexedDB on the client — this file only keeps the shell and
 * static assets available and wakes clients for sync and push.
 *
 * Two offline truths:
 * - Public pages are precached at install — a logged-out offline launch
 *   always has the landing, festival, login and fallback.
 * - Seat pages cache on first online visit. You can't sign in offline, so
 *   any logged-in offline session necessarily had an online pass before it —
 *   and that pass cached the seats. Precaching seats at install would store
 *   logged-out redirects under seat URLs, so runtime caching owns them.
 */
// Bump on every sw.js change — cache names derive from VERSION, so the
// activate-time purge only fires for versions that actually change.
const VERSION = "mey-avatar-2026-12-21-calendar-mandala-questfix-2";
const SHELL = "mey-shell-" + VERSION;
const PAGES = "mey-pages-" + VERSION;
const STATIC_CACHE = "mey-static-" + VERSION;

// Race budget — slower than this, the cache wins and the network refreshes
// it in the background. Slow wifi behaves like offline: instant, then fresh.
const NAV_TIMEOUT_MS = 8000;

const PRECACHE = [
  "/",
  "/festival",
  "/login",
  "/signup",
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  // No skipWaiting here — the new worker parks in `waiting` so the app
  // controls the handoff (banner tap, or silently while backgrounded).
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => {})))),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.endsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") void self.skipWaiting();
});

function fetchWithTimeout(request, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("slow-network")), timeoutMs);
    fetch(request).then(
      (response) => {
        clearTimeout(timer);
        resolve(response);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

async function handleNavigation(request) {
  const cached = await caches.match(request).catch(() => undefined);
  try {
    let response = await fetchWithTimeout(request.clone(), NAV_TIMEOUT_MS);
    // A navigation that server-redirects (e.g. /dashboard -> /, or a signed-out
    // seat -> /login?next=…) comes back flagged `redirected`; returning that
    // response to respondWith fails the navigation outright (net::ERR_FAILED
    // in Chrome) — the post-OAuth landing on /dashboard was exactly this.
    // Re-fetch the final URL so the response handed back is a plain 200.
    // WebKitGTK (wallpaper player) throws on the Request-object re-fetch and
    // on cache.put inside this path (2026-12-19): fetch by URL string, guard
    // the put, and keep the original redirected response if the re-fetch
    // fails — WebKit tolerates redirected responses, Chrome gets the 200.
    if (response && response.redirected && response.url) {
      try {
        const refetched = await fetchWithTimeout(response.url, NAV_TIMEOUT_MS);
        if (refetched && refetched.ok) response = refetched;
      } catch {}
    }
    if (response && (response.ok || response.redirected)) {
      try {
        const cache = await caches.open(PAGES);
        await cache.put(response.url || request.url, response.clone());
      } catch {}
      return response;
    }
    throw new Error("bad-response");
  } catch {
    // Slow or dead network: serve what we have, refresh next time.
    if (cached) return cached;
    const fallback = await caches.match("/offline");
    if (fallback) return fallback;
    throw new Error("offline");
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Auth, mutations and the MCP consent surfaces always hit the network —
  // never serve or store them. The consent page is one-time and must be
  // fresh: a cached or offline-fallback answer would break the OAuth
  // round trip in the browser mid-signin.
  if (
    url.pathname.startsWith("/auth/") ||
    url.pathname.startsWith("/api/push/") ||
    url.pathname.startsWith("/mcp") ||
    url.pathname.startsWith("/api/mcp") ||
    url.pathname.startsWith("/api/ai/")
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request));
    return;
  }
  if (url.pathname.match(/\.(js|css|woff2?|png|jpg|jpeg|svg|webp|ico|json)$/)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              void caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
  }
});

// Background Sync — wake every client so the sync engine flushes the outbox.
self.addEventListener("sync", (event) => {
  if (event.tag !== "mey-sync") return;
  event.waitUntil(
    self.clients.matchAll({ includeUncontrolled: true, type: "window" }).then((clients) => {
      for (const client of clients) client.postMessage("mey-flush");
    }),
  );
});

// Push — the payload carries title/body/url from the send route.
self.addEventListener("push", (event) => {
  let data = { title: "MeyTranscendance", body: "Something stirred.", url: "/" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    // Keep the defaults.
  }
  event.waitUntil(
    self.registration.showNotification(data.title, { body: data.body, icon: "/icons/icon-192.png", data: { url: data.url ?? "/" } }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          void client.navigate(url).then(() => client.focus());
          return;
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    }),
  );
});
