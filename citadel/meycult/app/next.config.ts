import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@meygod/core", "@meygod/pwa", "@meygod/ui", "@meycult/core"],
};

export default nextConfig;
