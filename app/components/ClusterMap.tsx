'use client'
import 'leaflet/dist/leaflet.css'
import type { Map as LeafletMap } from 'leaflet'
import { useEffect, useRef } from 'react'

const COLOR: Record<string, string> = { biotic: '#2a7239', abiotic: '#9a5009', heavy_metal: '#5a4f8f', unknown: '#5d6c61' }

export default function ClusterMap({ points }: { points: { lat: number; lng: number; cause: string }[] }) {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let map: LeafletMap | undefined
    let cancelled = false
    import('leaflet').then((L) => {
      if (cancelled || !box.current) return
      map = L.map(box.current, { scrollWheelZoom: false }).setView([23.83, 90.4], 10)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors', maxZoom: 18 }).addTo(map)
      // Overlapping translucent circles read as density.
      for (const p of points) L.circleMarker([p.lat, p.lng], { radius: 12, stroke: false, fillColor: COLOR[p.cause], fillOpacity: 0.3 }).addTo(map)
    })
    return () => { cancelled = true; map?.remove() }
  }, [points])

  return <div ref={box} className="isolate h-96 rounded-lg bg-[var(--surface-2)]" role="region" aria-label="Map of shared scans by cause" />
}
