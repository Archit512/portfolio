import type { NextConfig } from "next";

/**
 * Static export so the site can be hosted on GitHub Pages.
 * NEXT_PUBLIC_BASE_PATH is "" for a user site (<user>.github.io)
 * and "/<repo-name>" for a project site. The GitHub Actions workflow sets it.
 */
const rawBasePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const basePath = rawBasePath === "/" ? "" : rawBasePath.replace(/\/$/, "");

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
  reactStrictMode: true,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
