import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Output standalone build for Docker deployment
  output: 'standalone',

  // Experimental features from Next.js 15
  experimental: {
    // Enable partial prerendering for data-heavy pages
    ppr: true,
    // Server Actions are stable in 15 but still behind flag for some edge cases
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },

  // Rewrites for API proxying (dev only; use nginx/ALB in production)
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${process.env.API_BASE_URL || 'http://localhost:4000'}/api/v1/:path*`,
      },
    ];
  },

  // Cache configuration for static assets
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.amazonaws.com',
      },
    ],
  },
};

export default nextConfig;
