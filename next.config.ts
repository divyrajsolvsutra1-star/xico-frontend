import type { NextConfig } from "next";

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

if (!configuredApiUrl) {
  throw new Error("NEXT_PUBLIC_API_URL must be set in the frontend environment.");
}

const backendUrl = configuredApiUrl.replace(/\/api$/i, "");

try {
  new URL(backendUrl);
} catch {
  throw new Error("NEXT_PUBLIC_API_URL must be an absolute URL.");
}

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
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
