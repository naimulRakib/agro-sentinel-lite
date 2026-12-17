'use client'
import { useEffect, useRef } from 'react'
import { useLeaflet } from './useLeaflet'
import { pick, type Lang } from '@/lib/i18n/text'

/** Tap the map to place a point. Used when GPS is too rough to trust. */
export default function PointPicker({ position, lang, onPoint }: { position: [number, number] | null; lang: Lang; onPoint: (at: [number, number]) => void }) {
  const t = pick(lang)
  const { box, ready } = useLeaflet(position ?? [23.85, 90.35], position ? 16 : 10, true)
  const handler = useRef(onPoint)
  useEffect(() => { handler.current = onPoint })

  useEffect(() => {
    if (!ready) return
    const click = (e: { latlng: { lat: number; lng: number } }) => {
      const at: [number, number] = [e.latlng.lat, e.latlng.lng]
      // From far out a finger covers a whole village: go in first, then place.
      if (ready.map.getZoom() < 15) return void ready.map.setView(at, 17)
      handler.current(at)
    }
    ready.map.on('click', click)
    return () => { ready.map.off('click', click) }
  }, [ready])

  useEffect(() => {
    if (!ready) return
    ready.layer.clearLayers()
    if (position) ready.L.circleMarker(position, { radius: 9, color: '#ffffff', fillColor: '#a62a22', fillOpacity: 1 }).addTo(ready.layer)
  }, [ready, position])

  return (
    <div className="grid gap-1.5">
      <p className="m-0 text-[14px]">{t('Zoom in and tap where you are standing.', 'কাছে এনে আপনি যেখানে আছেন সেখানে চাপ দিন।')}</p>
      <div ref={box} className="isolate h-64 rounded-lg bg-[var(--surface-2)]" role="region" aria-label={t('Map to place the report', 'প্রতিবেদনের জায়গা বসানোর মানচিত্র')} />
    </div>
  )
}
