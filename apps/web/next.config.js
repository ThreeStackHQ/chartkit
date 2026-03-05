/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@chartkit/db'],
  experimental: {
    serverComponentsExternalPackages: ['bcryptjs'],
  },
}

module.exports = nextConfig
