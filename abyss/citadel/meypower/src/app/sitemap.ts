import type { MetadataRoute } from "next";

const BASE = "https://meypower.meyempire.com";
const UPDATED = new Date("2026-10-21");

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: BASE, lastModified: UPDATED, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/adults`, lastModified: UPDATED, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/book`, lastModified: UPDATED, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/privacy`, lastModified: UPDATED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/terms`, lastModified: UPDATED, changeFrequency: "yearly", priority: 0.3 },
  ];
}
