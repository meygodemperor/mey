import { createServiceWorkerSource } from "./sw";
import type { PwaConfig } from "./types";

/**
 * Build a Next.js App Router `GET` handler that serves the service worker.
 *
 * Wire it in `app/sw.js/route.ts`:
 *   `export const GET = createServiceWorkerRoute({ precache: ["/", "/offline"] })`
 *
 * The response sets a JS content type, disables HTTP caching (so a new worker
 * is picked up on the next load), and allows root scope.
 */
export function createServiceWorkerRoute(config: PwaConfig = {}) {
  const source = createServiceWorkerSource(config);

  return function GET(): Response {
    return new Response(source, {
      headers: {
        "Content-Type": "application/javascript; charset=utf-8",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        "Service-Worker-Allowed": "/",
      },
    });
  };
}
