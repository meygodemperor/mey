import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@meymatrix/ui", "@meymatrix/supabase", "@meymatrix/auth", "@meymatrix/pwa", "@meymatrix/font"],
  // Fleet dev tier (dev.meyempire.com) — inert in production builds.
  allowedDevOrigins: ["dev.meychess.meyempire.com"],
};

export default nextConfig;
