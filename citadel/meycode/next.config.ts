import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The recreation is screenshot-diffed constantly; the dev badge
  // would sit on the status bar in every capture.
  devIndicators: false,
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
