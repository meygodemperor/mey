import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@meymatrix/ui", "@meymatrix/editor", "@meymatrix/supabase", "@meymatrix/auth", "@meymatrix/pwa"],
};

export default nextConfig;
