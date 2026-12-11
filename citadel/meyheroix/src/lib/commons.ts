/**
 * Wikimedia Commons photo resolver (server-side).
 *
 * Shape verified 2026-12-11 against the live API:
 *   GET /w/api.php?action=query&format=json&generator=search
 *     &gsrsearch=<query>&gsrnamespace=6&gsrlimit=1
 *     &prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1000
 *   -> query.pages[pageid] = { title, index, imageinfo: [{ thumburl, url, width, height, extmetadata }] }
 *
 * Every deed/challenge carries a commons_query keyword; the first search
 * hit's thumbnail is the photo. Fail-soft per card: any failure (network,
 * no hits, no imageinfo) returns null and the card renders its halftone
 * burst plate instead. Results ride Next's fetch cache (24h) so a page
 * render does not re-hit Commons for every visitor.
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
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchCommonsPhoto(query: string): Promise<CommonsPhoto | null> {
  const q = query.trim();
  if (!q) return null;
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: q,
    gsrnamespace: "6",
    gsrlimit: "3",
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiurlwidth: "1000",
  });
  try {
    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
      headers: { "user-agent": "MeyHeroix/1.0 (https://meyheroix.meyempire.com; deed photos)" },
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as CommonsResponse;
    const pages = Object.values(data.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 99) - (b.index ?? 99),
    );
    // Raster photos only (search hits include PDFs/book scans); prefer the
    // first landscape hit, else the first raster hit, in search order.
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
    return {
      url,
      credit: credit ? `Photo: ${credit} · Wikimedia Commons` : "Photo: Wikimedia Commons",
      title: pick.page.title ?? q,
    };
  } catch {
    return null;
  }
}
