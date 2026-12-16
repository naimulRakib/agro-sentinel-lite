'use client'
import 'leaflet/dist/leaflet.css'
import type { LayerGroup, Map as LeafletMap } from 'leaflet'
import { useEffect, useRef, useState } from 'react'

export const TILES = {
  map: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: '© OpenStreetMap contributors' },
  satellite: { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attribution: 'Imagery © Esri, Maxar, Earthstar Geographics' },
} as const

/** A Leaflet map in `box`, with a street / satellite background and one layer for our own shapes. */
export function useLeaflet(centre: [number, number], zoom: number, satellite: boolean) {
  const box = useRef<HTMLDivElement>(null)
  const start = useRef({ centre, zoom })
  const [ready, setReady] = useState<{ L: typeof import('leaflet'); map: LeafletMap; layer: LayerGroup }>()

  useEffect(() => {
    let map: LeafletMap | undefined
    let cancelled = false
    import('leaflet').then((L) => { // loaded here because Leaflet needs a browser
      if (cancelled || !box.current) return
      map = L.map(box.current, { scrollWheelZoom: false }).setView(start.current.centre, start.current.zoom)
      setReady({ L, map, layer: L.layerGroup().addTo(map) })
    })
    return () => { cancelled = true; map?.remove() }
  }, [])

  useEffect(() => {
    if (!ready) return
    const tiles = TILES[satellite ? 'satellite' : 'map']
    const layer = ready.L.tileLayer(tiles.url, { attribution: tiles.attribution, maxZoom: 18 }).addTo(ready.map)
    return () => { layer.remove() }
  }, [ready, satellite])

  return { box, ready }
}

/** Leaflet treats a string label as HTML. Names come from farmers and map data, so hand it a text node. */
export function textLabel(value: string) {
  const el = document.createElement('span')
  el.textContent = value
  return el
}
