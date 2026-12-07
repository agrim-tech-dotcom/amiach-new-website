import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    qualities: [75, 90, 95, 100],
  },
  experimental: {
    agentUpgrade: "security",
  },
};

export default nextConfig;
