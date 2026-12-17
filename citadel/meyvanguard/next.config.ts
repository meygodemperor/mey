import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fleet dev tier (dev.meyempire.com) — inert in production builds.
  allowedDevOrigins: ["dev.meyvanguard.meyempire.com"],
  // Loop apps are screenshot-diffed constantly; the dev badge would sit
  // on the corner of every capture (loop rounds 7-8).
  devIndicators: false,
  // Every @meymatrix/* dependency must be listed — the kit is source-only.
  // (font is CSS-only via @import; listing it is harmless and future-proof.)
  transpilePackages: [
    "@meymatrix/ui",
    "@meymatrix/supabase",
    "@meymatrix/auth",
    "@meymatrix/pwa",
    "@meymatrix/font",
    "@meymatrix/gov",
    "@meymatrix/ledger",
    "@meymatrix/works",
    "@meymatrix/academy",
  ],
};

export default nextConfig;
