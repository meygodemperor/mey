import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@meygod/ui", "@meygod/core", "@meygod/pwa", "@meygod/auth"],
};

export default nextConfig;
