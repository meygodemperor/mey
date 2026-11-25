import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** The two public routes. The festival leads: it is the beacon. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE.url}/festival`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: SITE.url, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
  ];
}
