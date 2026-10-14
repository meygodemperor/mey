import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@meygod/ui", "@meygod/core", "@meygod/pwa", "@meyvanguard/core"],
};

export default nextConfig;
