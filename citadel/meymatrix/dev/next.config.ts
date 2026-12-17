import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@meymatrix/ui"],
  // Fleet dev tier (dev.meyempire.com) — inert in production builds.
  allowedDevOrigins: ["dev.meymatrix.meyempire.com"],
};

export default nextConfig;
