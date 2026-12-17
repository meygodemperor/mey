/**
 * Wikimedia Commons photo resolver (server-side) — same verified shape
 * as MeyHeroix: first raster search hit's thumbnail is the deed photo.
 * Fail-soft per card: any failure returns null and the card renders its
 * night-sky plate instead.
 *
 * Cache law: only confirmed hits (a picked raster photo) are cached —
 * 24h, in-process per server instance. Misses (empty pages, 429s,
 * network errors, no raster pick) are NEVER cached: the fetch runs
 * `cache: "no-store"` with no Data Cache entry, so the next request
 * retries Commons instead of serving a cached failure for a day.
 * Callers cap concurrency (see enrichDeeds in server-data.ts).
 */

export interface CommonsPhoto {
  url: string;
  credit: string;
  title: string;
}

interface CommonsResponse {
  query?: {
    pages?: Record<
      string,
      {
        title?: string;
        index?: number;
        imageinfo?: Array<{
          thumburl?: string;
          url?: string;
          mime?: string;
          width?: number;
          height?: number;
          extmetadata?: Record<string, { value?: string }>;
        }>;
      }
    >;
  };
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchCommons(query: string): Promise<CommonsResponse | null> {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: query,
    gsrnamespace: "6",
    gsrlimit: "5",
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiurlwidth: "1000",
  });
  // Commons search is flaky under bursts (empty pages, occasional 429s):
  // one retry after a short beat before the caller plates fail-soft.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
        headers: { "user-agent": "MeyAgency/1.0 (https://meyagency.meyempire.com; world covers)" },
        // Never Data-Cached: an empty-pages or 429 response must not be
        // stored for 24h. Hits are cached explicitly in fetchCommonsPhoto.
        cache: "no-store",
      });
      if (!res.ok) {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 700));
          continue;
        }
        return null;
      }
      const data = (await res.json()) as CommonsResponse;
      if (Object.keys(data.query?.pages ?? {}).length > 0 || attempt === 1) return data;
      await new Promise((r) => setTimeout(r, 700));
    } catch {
      if (attempt === 1) return null;
      await new Promise((r) => setTimeout(r, 700));
    }
  }
  return null;
}

/** Confirmed-hit cache (24h, this server instance only). Misses never land here. */
const HIT_TTL_MS = 86_400_000;
const hitCache = new Map<string, { photo: CommonsPhoto; expiresAt: number }>();

export async function fetchCommonsPhoto(query: string): Promise<CommonsPhoto | null> {
  const q = query.trim();
  if (!q) return null;
  const cached = hitCache.get(q);
  if (cached) {
    if (cached.expiresAt > Date.now()) return cached.photo;
    hitCache.delete(q);
  }
  try {
    const data = await fetchCommons(q);
    if (!data) return null;
    const pages = Object.values(data.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 99) - (b.index ?? 99),
    );
    const raster = pages
      .map((page) => ({ page, info: page.imageinfo?.[0] }))
      .filter(({ page, info }) => {
        const url = info?.thumburl || info?.url;
        if (!url) return false;
        if (info?.mime && !info.mime.startsWith("image/")) return false;
        return !/\.pdf$/i.test(page.title ?? "");
      });
    const ordered = [
      ...raster.filter(({ info }) => (info?.width ?? 0) >= (info?.height ?? 0)),
      ...raster.filter(({ info }) => (info?.width ?? 0) < (info?.height ?? 0)),
    ];
    const pick = ordered[0];
    if (!pick) return null;
    const url = (pick.info?.thumburl || pick.info?.url) as string;
    const creditRaw =
      pick.info?.extmetadata?.Artist?.value || pick.info?.extmetadata?.Credit?.value || "";
    const credit = stripHtml(creditRaw).slice(0, 120);
    const photo: CommonsPhoto = {
      url,
      credit: credit ? `Photo: ${credit} · Wikimedia Commons` : "Photo: Wikimedia Commons",
      title: pick.page.title ?? q,
    };
    // Only a confirmed raster pick enters the cache (24h). Every miss
    // path above returns null uncached and retries on the next request.
    hitCache.set(q, { photo, expiresAt: Date.now() + HIT_TTL_MS });
    return photo;
  } catch {
    return null;
  }
}
