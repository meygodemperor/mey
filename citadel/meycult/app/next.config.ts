import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@meygod/core", "@meygod/pwa", "@meygod/ui", "@meygod/auth", "@meycult/core"],
};

export default nextConfig;
