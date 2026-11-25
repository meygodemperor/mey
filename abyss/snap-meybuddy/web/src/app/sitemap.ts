import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/lib/queries/products";

const BASE = "https://meybuddy.meyempire.com";

const STATIC_ROUTES = ["", "/shop", "/about", "/visit", "/meygod", "/rewards", "/faq"];

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await getSitemapEntries();
  return [
    ...STATIC_ROUTES.map((r) => ({
      url: `${BASE}${r || "/"}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: r === "" ? 1 : 0.7,
    })),
    ...entries.map((p) => ({
      url: `${BASE}/shop/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
      images: [p.image.startsWith("http") ? p.image : `${BASE}${p.image}`],
    })),
  ];
}
