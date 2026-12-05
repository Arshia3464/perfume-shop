import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
    // Allows images from local/self-hosted S3 (RustFS) endpoints without private-IP Next/Image rejections
    unoptimized: true,
  },
};

export default nextConfig;
