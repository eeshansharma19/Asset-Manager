import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "/asset-manager";

const nextConfig: NextConfig = {
  basePath,
  assetPrefix: `${basePath}/`,
  images: {
    unoptimized: true,
  },
  output: "standalone",
};

export default nextConfig;
