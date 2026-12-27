import type { NextConfig } from "next";
import path from "path";

const CORS_PUBLIC_HEADERS = [
  { key: "Access-Control-Allow-Origin", value: "*" },
  { key: "Access-Control-Allow-Methods", value: "GET, HEAD, OPTIONS" },
  { key: "Access-Control-Allow-Headers", value: "Content-Type" },
];

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {
    root: path.resolve(__dirname, ".."),
  },
  async headers() {
    return [
      { source: "/agent-manifest.json", headers: CORS_PUBLIC_HEADERS },
      { source: "/repomap.network.json", headers: CORS_PUBLIC_HEADERS },
      { source: "/links.json", headers: CORS_PUBLIC_HEADERS },
      { source: "/agent-mcp.json", headers: CORS_PUBLIC_HEADERS },
      { source: "/.well-known/:path*", headers: CORS_PUBLIC_HEADERS },
      { source: "/demo-maps/:path*", headers: CORS_PUBLIC_HEADERS },
      {
        source: "/runtime/sandbox-worker.js",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
