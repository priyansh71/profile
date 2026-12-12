/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [{ source: "/resume.pdf", destination: "/api/resume" }];
  },
  reactStrictMode: true,
}

module.exports = nextConfig
