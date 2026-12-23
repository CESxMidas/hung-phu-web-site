import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@hungphu/ui', '@hungphu/shared'],
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
};

export default nextConfig;
