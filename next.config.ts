import type { NextConfig } from "next";

// Replit serves the app through its own domains, so allow those hosts.
const replitDomains = (process.env.REPLIT_DOMAINS ?? "").split(",").filter(Boolean);
const devDomain = process.env.REPLIT_DEV_DOMAIN;

const config: NextConfig = {
  serverExternalPackages: ["@libsql/client"],
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*"] },
  allowedDevOrigins: devDomain ? [devDomain] : [],
  experimental: { serverActions: { allowedOrigins: replitDomains } },
};

export default config;
