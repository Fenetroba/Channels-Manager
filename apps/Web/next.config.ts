import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@channel-manager/shared'],
  allowedDevOrigins: ['192.168.8.183'],
  // Allow YouTube thumbnail images
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'yt3.ggpht.com' },
      { protocol: 'https', hostname: 'yt3.googleusercontent.com' },
    ],
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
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
