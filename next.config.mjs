import { newsRedirects } from './data/news.ts'

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return Object.entries(newsRedirects).map(([source, destination]) => ({
      source: `/news/${source}`,
      destination: `/news/${destination}`,
      permanent: true,
    }))
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    // All /images/* are static content synced from the codebase (admin uploads
    // go to /uploads/* with unique names), so they can be cached long-term.
    return [
      {
        source: '/images/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
    ];
  },
};

export default nextConfig;
