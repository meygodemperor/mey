/**
 * Wikimedia Commons photo resolver (server-side) — same verified shape
 * as MeyHeroix: first raster search hit's thumbnail is the deed photo.
 * Fail-soft per card: any failure returns null and the card renders its
 * night-sky plate instead. Results ride Next's fetch cache (24h).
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
        headers: { "user-agent": "MeyHero/1.0 (https://meyhero.meyempire.com; deed photos)" },
        next: { revalidate: 86400 },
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

export async function fetchCommonsPhoto(query: string): Promise<CommonsPhoto | null> {
  const q = query.trim();
  if (!q) return null;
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
    return {
      url,
      credit: credit ? `Photo: ${credit} · Wikimedia Commons` : "Photo: Wikimedia Commons",
      title: pick.page.title ?? q,
    };
  } catch {
    return null;
  }
}
