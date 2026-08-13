import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // The dev badge sits over the scene and ends up in rendered stills.
  devIndicators: false,
  images: {
    // Track artwork comes off the YouTube thumbnail host.
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
      {
        /* The worker decides what everything else is allowed to cache, so
           it is the one file that must never be served from a cache. */
        source: "/sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ]
  },
}

export default nextConfig
