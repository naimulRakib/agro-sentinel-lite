import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'AgroSentinel',
    short_name: 'AgroSentinel',
    description: 'Crop disease, chemical burn or heavy metal?',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#f5f6f2',
    theme_color: '#1d3b29',
    icons: [{ src: '/icons/icon-192.svg', sizes: 'any', type: 'image/svg+xml' }],
  }
}
