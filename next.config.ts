import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: ["*"],
  // Reduce memory usage in dev
  experimental: {
    optimizeCss: false,
  },
};

export default nextConfig;
