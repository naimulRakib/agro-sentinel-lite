'use client'
import { textLabel } from './useLeaflet'
import 'leaflet/dist/leaflet.css'
import type { LayerGroup, Map as LeafletMap } from 'leaflet'
import { useEffect, useRef, useState } from 'react'
import type { Replay } from '@/lib/engine/replay'
import { dateLocale, num, pick, type Lang } from '@/lib/i18n/text'

/** Point `km` away from a start point along a compass bearing (flat-earth, fine at this scale). */
function offset(lat: number, lng: number, bearing: number, km: number): [number, number] {
  const r = (bearing * Math.PI) / 180
  return [lat + (km / 111) * Math.cos(r), lng + (km / (111 * Math.cos((lat * Math.PI) / 180))) * Math.sin(r)]
}

export default function PlumeMap({ replay, label = 'Wind replay', lang = 'en' }: { replay: Replay; label?: string; lang?: Lang }) {
  const t = pick(lang)
  const box = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<{ L: typeof import('leaflet'); map: LeafletMap; layer: LayerGroup }>()
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const hour = replay.hours[index]

  useEffect(() => {
    let created: LeafletMap | undefined
    let cancelled = false
    import('leaflet').then((L) => { // loaded here because Leaflet needs a browser
      if (cancelled || !box.current) return
      created = L.map(box.current, { scrollWheelZoom: false })
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors', maxZoom: 18 }).addTo(created)
      const points: [number, number][] = [[replay.field.lat, replay.field.lng], ...replay.sources.map((s): [number, number] => [s.lat, s.lng])]
      created.fitBounds(L.latLngBounds(points).pad(0.3), { maxZoom: 14 })
      setMap({ L, map: created, layer: L.layerGroup().addTo(created) })
    })
    return () => { cancelled = true; created?.remove() }
  }, [replay])

  useEffect(() => {
    if (!map || !hour) return
    const { L, layer } = map
    layer.clearLayers()
    for (const s of replay.sources) {
      const reaches = hour.sourceIds.includes(s.id)
      const downwind = hour.fromDeg + 180
      const length = Math.max(2, Math.hypot((s.lat - replay.field.lat) * 111, (s.lng - replay.field.lng) * 102) * 1.3)
      const arc = [-0.5, -0.25, 0, 0.25, 0.5].map((f) => offset(s.lat, s.lng, downwind + f * s.coneDeg, length))
      L.polygon([[s.lat, s.lng], ...arc], { color: '#9a5009', weight: 1, fillOpacity: reaches ? 0.45 : 0.1 }).addTo(layer)
      L.circleMarker([s.lat, s.lng], { radius: 7, color: '#6b1a15', fillOpacity: 0.9 }).bindTooltip(textLabel(s.name)).addTo(layer)
    }
    L.circleMarker([replay.field.lat, replay.field.lng], { radius: 10, color: '#1d3b29', fillColor: hour.sourceIds.length ? '#a62a22' : '#2f7d3f', fillOpacity: 1 })
      .bindTooltip(lang === 'bn' ? 'আপনার জমি' : 'Your plot').addTo(layer)
  }, [map, hour, replay, lang])

  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setIndex((i) => (i + 1) % replay.hours.length), 120)
    return () => clearInterval(timer)
  }, [playing, replay])

  if (!hour) return null
  const reached = replay.hours.filter((h) => h.sourceIds.length).length
  return (
    <section className="card grid gap-3" aria-label={label}>
      <h2 className="m-0 text-[1.15rem] font-semibold">{t('Wind replay, past 7 days · বাতাসের হিসাব', 'গত ৭ দিনের বাতাস')}</h2>
      <p className="m-0 text-[14px]">{lang === 'bn'
        ? <>{num(lang, replay.hours.length)} ঘণ্টার মধ্যে <b>{num(lang, reached)}</b> ঘণ্টা জমি কোনো উৎসের ভাটিতে ছিল।</>
        : <>The plot was downwind of a source for <b>{reached}</b> of {replay.hours.length} hours.</>}</p>
      <div ref={box} className="isolate h-80 rounded-lg bg-[var(--surface-2)]" />
      <div className="flex items-center gap-3">
        <button type="button" className="btn-ghost" onClick={() => setPlaying((p) => !p)}>{playing ? t('Pause', 'থামান') : t('Play', 'চালান')}</button>
        <input type="range" className="flex-1" min={0} max={replay.hours.length - 1} value={index} aria-label={t('Hour', 'ঘণ্টা')}
          onChange={(e) => { setPlaying(false); setIndex(Number(e.target.value)) }} />
      </div>
      <p className="m-0 mono text-[12px]">
        {new Date(hour.time).toLocaleString(dateLocale(lang), { timeZone: 'Asia/Dhaka', weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
        {' · '}{t(`wind from ${Math.round(hour.fromDeg)}° at ${Math.round(hour.speedKmh)} km/h`, `বাতাস ${num(lang, Math.round(hour.fromDeg))}° দিক থেকে, ঘণ্টায় ${num(lang, Math.round(hour.speedKmh))} কিমি`)}
      </p>
    </section>
  )
}
