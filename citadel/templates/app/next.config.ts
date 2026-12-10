import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
