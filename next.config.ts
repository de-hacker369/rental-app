import type { NextConfig } from "next";

// Uploaded house photos come from our Supabase project, and from no other website.
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;

const config: NextConfig = {
  // Next writes what a form sends to its log while developing. Ours can hold passwords.
  logging: { serverFunctions: false },
  poweredByHeader: false,
  images: {
    qualities: [75, 90],
    remotePatterns: supabase ? [new URL("/storage/v1/object/public/house-photos/**", supabase)] : [],
    // Only for the practice copy of Supabase on this computer.
    dangerouslyAllowLocalIP: supabase?.hostname === "127.0.0.1",
  },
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
