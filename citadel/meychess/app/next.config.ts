import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@meymatrix/ui", "@meymatrix/supabase", "@meymatrix/auth", "@meymatrix/pwa", "@meymatrix/font"],
};

export default nextConfig;
