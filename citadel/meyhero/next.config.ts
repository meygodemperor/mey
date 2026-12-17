import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Loop apps are screenshot-diffed constantly; the dev badge would sit
  // on the corner of every capture (loop rounds 7-8).
  devIndicators: false,
  // Dev resources (HMR) served to the LAN/Tailscale hostnames the owner
  // actually opens — same list MeyAvatar carries. Without this the
  // /_next/hmr websocket from citadel.local is blocked in dev.
  allowedDevOrigins: ["localhost", "127.0.0.1", "192.168.2.150", "citadel.local", "citadel.tail0053d0.ts.net", "dev.meyhero.meyempire.com"],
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
