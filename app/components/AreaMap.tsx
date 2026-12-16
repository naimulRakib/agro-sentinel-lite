'use client'
import { useEffect, useState } from 'react'
import { textLabel, useLeaflet } from './useLeaflet'
import type { plumesNow } from '@/lib/engine/plumesNow'
import type { Point } from '@/lib/engine/polygon'
import { num, pick, type Lang } from '@/lib/i18n/text'

const CONES = 5

export interface MapPlot { id: string; name: string; at: Point; boundary: Point[] | null }

function offset([lat, lng]: Point, bearing: number, km: number): Point {
  const r = (bearing * Math.PI) / 180
  return [lat + (km / 111) * Math.cos(r), lng + (km / (111 * Math.cos((lat * Math.PI) / 180))) * Math.sin(r)]
}

/** The farmer's plots, the mapped sites around the selected one, and where this hour's wind carries smoke. */
export default function AreaMap({ plots, selected, sites, windFromDeg, lang = 'en' }: {
  plots: MapPlot[]
  selected: string
  sites: ReturnType<typeof plumesNow>
  windFromDeg: number
  lang?: Lang
}) {
  const t = pick(lang)
  const [satellite, setSatellite] = useState(false)
  const here = plots.find((p) => p.id === selected) ?? plots[0]
  const { box, ready } = useLeaflet(here.at, 13, satellite)
  const reaching = sites.filter((s) => s.reaches) // nearest first

  useEffect(() => {
    if (!ready) return
    const { L, map, layer } = ready
    layer.clearLayers()
    // Only the nearest few cones: around Dhaka dozens overlap and would paint the map solid.
    for (const s of sites.filter((x) => x.reaches).slice(0, CONES)) {
      const length = Math.max(0.6, s.km * 1.15)
      const arc = [-0.5, -0.25, 0, 0.25, 0.5].map((f) => offset([s.lat, s.lng], windFromDeg + 180 + f * s.coneDeg, length))
      L.polygon([[s.lat, s.lng], ...arc], { color: '#9a5009', weight: 1, fillColor: '#c98a3d', fillOpacity: 0.12 }).addTo(layer)
    }
    for (const s of sites) {
      L.circleMarker([s.lat, s.lng], { radius: s.reaches ? 7 : 5, color: '#6b1a15', fillOpacity: s.reaches ? 0.95 : 0.5 }).bindTooltip(textLabel(s.name)).addTo(layer)
    }
    for (const p of plots) {
      const style = { color: '#1d3b29', weight: p.id === selected ? 3 : 1, fillColor: '#2f7d3f', fillOpacity: p.id === selected ? 0.8 : 0.4 }
      if (p.boundary) L.polygon(p.boundary, style).bindTooltip(textLabel(p.name)).addTo(layer)
      L.circleMarker(p.at, { radius: p.id === selected ? 10 : 7, ...style }).bindTooltip(textLabel(p.name)).addTo(layer)
    }
    map.setView(here.at, map.getZoom())
  }, [ready, plots, selected, sites, windFromDeg, here])

  return (
    <section className="card grid gap-2" aria-label={t('Map around this plot', 'জমির আশপাশের মানচিত্র')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-[1.1rem] font-semibold">{t('Around this plot, right now', 'এখন জমির আশপাশে')}</h2>
        <button type="button" className="btn-ghost" onClick={() => setSatellite((s) => !s)}>{satellite ? t('Street map', 'রাস্তার মানচিত্র') : t('Satellite', 'স্যাটেলাইট')}</button>
      </div>
      <p className="m-0 text-[14px]">
        {reaching.length
          ? t(`This hour's wind points from ${reaching.length} mapped site${reaching.length === 1 ? '' : 's'} within 15 km towards this plot.`, `এই ঘণ্টায় ১৫ কিমির ভেতরের ${num(lang, reaching.length)}টি চিহ্নিত উৎসের দিক থেকে বাতাস জমির দিকে আসছে।`)
            + (reaching.length > CONES ? t(` Cones show the nearest ${CONES}.`, ` নিকটতম ${num(lang, CONES)}টির ধোঁয়ার পথ দেখানো হয়েছে।`) : '')
          : t('This hour, no mapped site is upwind of this plot.', 'এই ঘণ্টায় কোনো চিহ্নিত উৎস জমির উজানে নেই।')}
      </p>
      <div ref={box} className="isolate h-80 rounded-lg bg-[var(--surface-2)]" />
      <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-[12px] text-[var(--ink-2)]">
        {([['#2f7d3f', t('Your plots', 'আপনার জমি')], ['#6b1a15', t('Mapped kiln or industry', 'চিহ্নিত ভাটা বা শিল্প')], ['#c98a3d', t('Where the wind is carrying smoke', 'বাতাস যেদিকে ধোঁয়া নিচ্ছে')]] as const).map(([c, label]) => (
          <li key={label} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} aria-hidden />{label}</li>
        ))}
      </ul>
      <p className="m-0 text-[12px] text-[var(--ink-3)]">{t('A picture of wind direction for this hour. Scores use the 7-day plume model. A mapped site may not be operating.', 'এই ঘণ্টার বাতাসের দিকের ছবি। স্কোরে ৭ দিনের হিসাব ব্যবহার হয়। চিহ্নিত স্থাপনা চালু নাও থাকতে পারে।')}</p>
    </section>
  )
}
