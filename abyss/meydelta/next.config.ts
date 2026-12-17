import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fleet dev tier (dev.meyempire.com) — inert in production builds.
  allowedDevOrigins: ["dev.meydelta.meyempire.com"],
  // Every @meymatrix/* dependency must be listed — the kit is source-only.
  // (font is CSS-only via @import; listing it is harmless and future-proof.)
  transpilePackages: [
    "@meymatrix/ui",
    "@meymatrix/supabase",
    "@meymatrix/auth",
    "@meymatrix/pwa",
    "@meymatrix/font",
  ],
};

export default nextConfig;
