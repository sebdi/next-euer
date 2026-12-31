import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return ["/oauth/authorize", "/mcp"].map((source) => ({
      source,
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "Referrer-Policy", value: "no-referrer" },
      ],
    }));
  },
  experimental: { serverActions: { bodySizeLimit: 4_250_000 } },
};

export default nextConfig;
