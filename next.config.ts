import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The first production address keeps working but sends visitors (and search
  // engines) to the current one, so only one address gets indexed.
  async redirects() {
    return [{
      source: '/:path*',
      has: [{ type: 'host', value: 'gradient-studio-eight.vercel.app' }],
      destination: 'https://healingstudio.vercel.app/:path*',
      permanent: true,
    }];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
