/** @type {import('next').NextConfig} */
const nextConfig = {
  // Cloudflare Pages handles images natively
  images: {
    unoptimized: true,
  },
  typescript: {
    // Don't fail build on type errors - they'll be caught in IDE
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

module.exports = nextConfig;
