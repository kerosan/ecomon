import type { NextConfig } from "next";

const isPages = process.env.PAGES === "true";
const nextConfig: NextConfig = {
  /* config options here */
  output: isPages ? "export" : undefined,
  distDir: isPages ? "docs" : ".next",
  basePath: isPages ? "/ecomon" : "",
  cacheComponents: isPages ? false : true,
  images: {
    unoptimized: true,
  },
  partialPrefetching: isPages ? false : true,
};

export default nextConfig;
