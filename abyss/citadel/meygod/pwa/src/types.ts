/** How a runtime cache rule fetches and stores a response. */
export type RuntimeStrategy = "cache-first" | "network-first" | "stale-while-revalidate";

export interface RuntimeRule {
  /**
   * Same-origin URL path prefix (default), or a regular-expression source when
   * `regex` is true. E.g. "/_next/static/" or "^/api/(?!auth)".
   */
  match: string;
  /** Treat `match` as a `RegExp` source rather than a path prefix. */
  regex?: boolean;
  strategy: RuntimeStrategy;
  /** Cap the number of stored responses for this rule (evicts oldest). */
  maxEntries?: number;
}

/** Configuration for a Mey service worker. */
export interface PwaConfig {
  /** Cache namespace. Default "mey-pwa". */
  cacheName?: string;
  /** Cache version — bump to invalidate every cached entry. Default "v1". */
  version?: string;
  /** Same-origin URLs precached on install (routes + static assets). */
  precache?: string[];
  /** Offline document for navigations. Default "/offline". */
  offlineUrl?: string;
  /** Last-resort document if the offline page isn't cached. Default "/". */
  navigationFallback?: string;
  /** Per-path runtime caching rules, matched in order. */
  runtime?: RuntimeRule[];
  /** Activate a new worker immediately. Default true. */
  skipWaiting?: boolean;
  /** Take control of open clients on activate. Default true. */
  clientsClaim?: boolean;
}
