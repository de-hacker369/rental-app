import type { NextConfig } from "next";

const config: NextConfig = {
  // Next writes what a form sends to its log while developing. Ours can hold passwords.
  logging: { serverFunctions: false },
  poweredByHeader: false,
  images: { qualities: [75, 90] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Other websites cannot put our log in page inside theirs.
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      { source: "/new-password", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
    ];
  },
};

export default config;
