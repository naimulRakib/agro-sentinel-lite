import type { NextConfig } from 'next'
// Static export: plain HTML/CSS/JS, no server code.
const nextConfig: NextConfig = { output: 'export', images: { unoptimized: true } }
export default nextConfig
