import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@hungphu/ui', '@hungphu/shared'],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
