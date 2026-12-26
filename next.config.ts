import type { NextConfig } from "next";

/**
 * What a page may load, and where it may send anything: this site only. A picture someone opens in a
 * tool can then not reach another server, whatever the code does. blob: and data: are files made or
 * opened in the page itself. Inline scripts are our own: the theme, and what Next writes into its pages.
 */
const POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "media-src 'self' blob: data:",
  "font-src 'self' data:",
  "connect-src 'self' blob: data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const nextConfig: NextConfig = {
  cacheComponents: true,
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        // The dev server needs more than this: eval, and a socket for its updates.
        ...(process.env.NODE_ENV === 'production' ? [{ key: 'Content-Security-Policy', value: POLICY }] : []),
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }, {
      // The one page that may ask for the camera, once somebody presses its button (src/tools/qr-code/camera.tsx). Later entries win.
      source: '/tools/qr-code/qr-code-scanner',
      headers: [{ key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' }],
    }, {
      // A picture keeps its name when it changes, so a browser may keep it for a day, not for good. Without this it asks for each one again on every page.
      source: '/:dir(gradients|tools|compress|cut)/:file(.+\\.(?:webp|png|jpg|svg))',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }],
    }];
  },
  // The pictures of the site come in the sizes they are shown in (src/components/picture.tsx). This closes the
  // address of the image service, which would otherwise make pictures for anybody who asks, on our account.
  images: { unoptimized: true },
  // The first production address keeps working but sends visitors (and search
  // engines) to the current one, so only one address gets indexed.
  async redirects() {
    return [{
      // The gradient tool moved from / to /tools/gradient (v3): links that open a style keep working.
      source: '/',
      has: [{ type: 'query', key: 'style' }],
      destination: '/tools/gradient',
      permanent: true,
    }, {
      source: '/:path*',
      has: [{ type: 'host', value: 'gradient-studio-eight.vercel.app' }],
      destination: 'https://healingstudio.vercel.app/:path*',
      permanent: true,
    }];
  },
  // The pictures of the styles live beside their pages, and src/proxy.ts leaves names with a dot alone. One that is not
  // there, such as a picture of last year, would be taken for a style then, and get a 200 the first time. This comes
  // after the files, so only for those; what Next asks for (.rsc, .segments, .prefetch) goes through.
  async rewrites() {
    return [{ source: '/gradients/:file([^/]+\\.(?!rsc|segments|prefetch)[^/]+)', destination: '/not-found-page' }];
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
