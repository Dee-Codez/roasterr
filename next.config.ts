import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["unpdf", "mammoth", "pg"],
  outputFileTracingIncludes: {
    "/api/og/[slug]": ["./assets/**/*"],
  },
  async rewrites() {
    return [
      { source: "/og/r/:slug", destination: "/api/og/:slug" },
      { source: "/launch", destination: "/" },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
