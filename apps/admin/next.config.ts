import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@hungphu/ui', '@hungphu/shared'],
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
