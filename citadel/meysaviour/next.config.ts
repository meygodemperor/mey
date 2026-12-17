import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Loop apps are screenshot-diffed constantly; the dev badge would sit
  // on the corner of every capture (loop rounds 7-8).
  devIndicators: false,
  // Seat-jar isolation for verification: 127.0.0.1 gets its own cookie jar
  // (localhost shares one Supabase session across every fleet app).
  allowedDevOrigins: ["127.0.0.1", "dev.meysaviour.meyempire.com"],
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
