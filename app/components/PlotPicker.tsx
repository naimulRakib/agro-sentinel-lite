'use client'
import { useEffect, useRef, useState } from 'react'
import { useLeaflet } from './useLeaflet'
import { areaDecimals, centre, type Point } from '@/lib/engine/polygon'
import { num, pick, type Lang } from '@/lib/i18n/text'

/** Tap to place the plot, or tap its corners to draw it and measure the area. */
export default function PlotPicker({ position, lang, onPick }: {
  position: Point | null
  lang: Lang
  onPick: (at: Point, boundary: Point[], decimals: number | null) => void
}) {
  const t = pick(lang)
  const [drawing, setDrawing] = useState(false)
  const [satellite, setSatellite] = useState(true)
  const [corners, setCorners] = useState<Point[]>([])
  const { box, ready } = useLeaflet(position ?? [23.85, 90.35], position ? 17 : 11, satellite)
  // The click handler is bound once; it reads the current mode from here.
  const state = useRef({ drawing, corners, onPick })
  useEffect(() => { state.current = { drawing, corners, onPick } })

  const update = (next: Point[]) => {
    setCorners(next)
    if (next.length >= 3) state.current.onPick(centre(next), next, areaDecimals(next))
  }

  useEffect(() => {
    if (!ready) return
    const click = (e: { latlng: { lat: number; lng: number } }) => {
      const at: Point = [e.latlng.lat, e.latlng.lng]
      // From far out a finger covers a whole village: go in first, and draw only once the field is visible.
      const far = ready.map.getZoom() < 15
      if (far) ready.map.setView(at, 17)
      if (state.current.drawing) return far ? undefined : update([...state.current.corners, at])
      setCorners([])
      state.current.onPick(at, [], null)
    }
    ready.map.on('click', click)
    return () => { ready.map.off('click', click) }
  }, [ready])

  useEffect(() => {
    if (!ready) return
    const { L, layer } = ready
    layer.clearLayers()
    if (corners.length >= 3) L.polygon(corners, { color: '#ffd166', weight: 3, fillOpacity: 0.25 }).addTo(layer)
    else if (corners.length) L.polyline(corners, { color: '#ffd166', weight: 3 }).addTo(layer)
    for (const c of corners) L.circleMarker(c, { radius: 5, color: '#1d3b29', fillColor: '#ffd166', fillOpacity: 1 }).addTo(layer)
    if (position && corners.length < 3) L.circleMarker(position, { radius: 9, color: '#ffffff', fillColor: '#a62a22', fillOpacity: 1 }).addTo(layer)
  }, [ready, corners, position])

  // Follow a position set from outside (the location button or typed coordinates).
  const lat = position?.[0]
  const lng = position?.[1]
  useEffect(() => {
    if (ready && lat !== undefined && lng !== undefined && !ready.map.getBounds().contains([lat, lng])) ready.map.setView([lat, lng], 17)
  }, [ready, lat, lng])

  const decimals = corners.length >= 3 ? areaDecimals(corners) : null
  return (
    <div className="grid gap-2">
      <p className="m-0 text-[14px]">{drawing ? t('Zoom to your field, then tap each corner in turn.', 'আপনার জমি কাছে এনে প্রতিটি কোণায় একে একে চাপ দিন।') : t('Tap the map where your plot is.', 'মানচিত্রে আপনার জমির জায়গায় চাপ দিন।')}</p>
      <div ref={box} className="isolate h-72 rounded-lg bg-[var(--surface-2)]" role="region" aria-label={t('Plot location map', 'জমির অবস্থানের মানচিত্র')} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={drawing ? 'btn-secondary' : 'btn-ghost'} aria-pressed={drawing} onClick={() => { setDrawing((d) => !d); setCorners([]) }}>{t('Draw the boundary', 'সীমানা আঁকুন')}</button>
        {corners.length > 0 && <button type="button" className="btn-ghost" onClick={() => update(corners.slice(0, -1))}>{t('Undo', 'পেছনে যান')}</button>}
        <button type="button" className="btn-ghost" onClick={() => setSatellite((s) => !s)}>{satellite ? t('Street map', 'রাস্তার মানচিত্র') : t('Satellite', 'স্যাটেলাইট')}</button>
        {decimals !== null && <span role="status" className="text-[14px] font-medium">{t(`Measured area: about ${decimals.toFixed(1)} decimals`, `মাপা জমি: প্রায় ${num(lang, decimals, 1)} শতাংশ`)}</span>}
      </div>
    </div>
  )
}
