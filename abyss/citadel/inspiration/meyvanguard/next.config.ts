import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@meygod/core", "@meygod/pwa", "@meygod/ui", "@meyvanguard/core"],
};

export default nextConfig;
