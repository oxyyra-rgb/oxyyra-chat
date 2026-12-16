import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@oxyyra/shared"],
  async headers() {
    return ["/login", "/signup"].map(source => ({ source, headers: [
      { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ] }));
  },
  async rewrites() {
    return {
      // Preserve existing template links; resolve from Storage, not public assets.
      beforeFiles: [{ source: "/ai-setup-template.json", destination: "/download/ai-setups/blank-template/file" }],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
