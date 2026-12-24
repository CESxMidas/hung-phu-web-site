import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@hungphu/ui', '@hungphu/shared'],
  async rewrites() {
    const target = process.env.API_PROXY_TARGET?.replace(/\/+$/, '');
    if (!target) {
      return [];
    }
    return [
      {
        source: '/api-proxy/:path*',
        destination: `${target}/:path*`,
      },
    ];
  },
};

export default nextConfig;
