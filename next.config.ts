import type { NextConfig } from "next";

const extraOrigins =
  process.env.ALLOWED_DEV_ORIGINS?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean) ?? [];

const nextConfig: NextConfig = {
  // Next 16 blocks /_next/* unless Origin is exactly "localhost".
  // Cursor port-forward and Simple Browser typically send 127.0.0.1.
  allowedDevOrigins: [
    "127.0.0.1",
    "0.0.0.0",
    "null",
    "*.*.*.*",
    "**.localhost",
    "**.cursor.com",
    "**.cursor.sh",
    "**.github.dev",
    "**.ngrok-free.app",
    "**.ngrok.io",
    ...extraOrigins,
  ],
  serverExternalPackages: ["@prisma/client", "@prisma/adapter-better-sqlite3", "better-sqlite3", "pdf-parse"],
  experimental: {
    serverActions: {
      bodySizeLimit: "12mb",
    },
  },
};

export default nextConfig;
