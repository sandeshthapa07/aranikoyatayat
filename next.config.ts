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
}

export default nextConfig
