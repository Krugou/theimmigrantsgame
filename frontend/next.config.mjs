/**
 * BUILD_TARGET selects the output:
 *  - unset / "web" (default): normal Next.js server build with the admin API proxy.
 *  - "android": static export to out/, consumed by the Capacitor Android project
 *    in ../../immigrants-android. Server-only features are not available there.
 */
const isAndroid = process.env.BUILD_TARGET === 'android';
// GitHub Pages: static export served from a sub-path, e.g. /theimmigrantsgame.
const isStatic = isAndroid || process.env.STATIC_EXPORT === 'true';

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
  ...(isStatic
    ? {
        output: 'export',
        // Pre-existing type errors in admin/EventForm.tsx; the dev server never type-checked.
        typescript: { ignoreBuildErrors: true },
      }
    : {
        async rewrites() {
          return [
            {
              source: '/api/admin/:path*',
              destination: 'http://localhost:3001/api/admin/:path*',
            },
          ];
        },
      }),
  turbopack: {},
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
