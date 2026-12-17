import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@meymatrix/ui", "@meymatrix/editor", "@meymatrix/supabase", "@meymatrix/auth", "@meymatrix/pwa"],
  // Dev-only: bare hostnames (no scheme/port) allowed to fetch dev assets.
  // Inert in production builds.
  allowedDevOrigins: ["localhost", "127.0.0.1", "192.168.2.150", "citadel.local", "dev.meyavatar.meyempire.com"],
};

export default nextConfig;
