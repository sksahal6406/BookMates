import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Book/avatar photos served from Cloudflare R2's custom domains — see
    // R2_PUBLIC_URL in .env.example (media.bookmates.in in prod,
    // media-dev.bookmates.in in dev/preview).
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.bookmates.in",
      },
    ],
  },
};

export default nextConfig;
