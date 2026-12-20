import type { NextConfig } from 'next';

// Deployed to: https://policyecho.russkysong.com/
const nextConfig: NextConfig = {
  output: 'export',
  reactStrictMode: true,
  // Prevent many expensive pattern pages from sharing one worker timeout.
  experimental: { staticGenerationMaxConcurrency: 1 },
  generateBuildId: async () => process.env.CF_PAGES_COMMIT_SHA ?? 'local-static-export',
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
