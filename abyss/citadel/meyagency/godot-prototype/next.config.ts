import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@meymatrix/ui", "@meymatrix/supabase", "@meymatrix/auth", "@meymatrix/font"],
  async headers() {
    return [
      {
        source: "/game/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
