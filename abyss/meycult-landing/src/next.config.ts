import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: ['@meycult/core', '@meyvoid/core'],
  images: {
    remotePatterns: [
      { hostname: '**' },
    ],
  },
}

export default nextConfig
