import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: process.env.PAGES ? "export" : undefined,
  distDir: process.env.PAGES ? "docs" : ".next",
  images: {
    unoptimized: true,
  },
  cacheComponents: process.env.PAGES ? undefined : true,
  partialPrefetching: process.env.PAGES ? undefined : true,
};

export default nextConfig;
