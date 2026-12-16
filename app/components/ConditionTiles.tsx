import { Thermometer, Droplets, Wind, Factory } from 'lucide-react'
import { EXPOSURE, FUSE } from '@/lib/engine/thresholds'
import { num, pick, type Lang } from '@/lib/i18n/text'

/**
 * Current-conditions panel for the dashboard overview.
 * Each reading is drawn against the range that matters, so a farmer can see
 * at a glance whether conditions favour fungal disease or carry factory air:
 *   temperature 17–28 °C and humidity ≥ 85 % are the rice-blast-favourable
 *   ranges already used by the dashboard's blast-risk alert.
 */

const CARDINALS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
const CARDINALS_BN = ['উত্তর', 'উত্তর-উত্তরপূর্ব', 'উত্তরপূর্ব', 'পূর্ব-উত্তরপূর্ব', 'পূর্ব', 'পূর্ব-দক্ষিণপূর্ব', 'দক্ষিণপূর্ব', 'দক্ষিণ-দক্ষিণপূর্ব', 'দক্ষিণ', 'দক্ষিণ-দক্ষিণপশ্চিম', 'দক্ষিণপশ্চিম', 'পশ্চিম-দক্ষিণপশ্চিম', 'পশ্চিম', 'পশ্চিম-উত্তরপশ্চিম', 'উত্তরপশ্চিম', 'উত্তর-উত্তরপশ্চিম']
const cardinal = (deg: number, lang: Lang = 'en') => (lang === 'bn' ? CARDINALS_BN : CARDINALS)[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16]

interface Props {
  temperature: number
  humidity: number
  precipitationMm: number
  windSpeedKmh: number
  /** Direction the wind blows FROM, degrees (meteorological). */
  windFromDeg: number
  maxTemperature?: number | null
  plumesActive: number
  /** 0..1 relative to the region. */
  exposureLevel: number
  sourcesMonitored: number
  lang?: Lang
}

export default function ConditionTiles(p: Props) {
  const lang = p.lang ?? 'en'
  const t = pick(lang)
  const n = (v: number) => num(lang, v)
  const tempFavours = p.temperature >= 17 && p.temperature <= 28
  const humFavours = p.humidity >= 85
  const blastWatch = tempFavours && humFavours

  return (
    <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
      {/* Temperature */}
      <Tile icon={<Thermometer size={16} aria-hidden />} label={t('Temperature', 'তাপমাত্রা')}>
        <Big value={n(p.temperature)} unit="°C" />
        <Range value={p.temperature} min={5} max={45} zoneFrom={17} zoneTo={28} lang={lang} label={t('Rice-blast range 17–28 °C', 'ব্লাস্টের অনুকূল ১৭–২৮ °C')} />
        <Sub>{p.maxTemperature != null ? t(`Today's high ${p.maxTemperature} °C`, `আজ সর্বোচ্চ ${n(p.maxTemperature)} °C`) : ' '}</Sub>
      </Tile>

      {/* Humidity */}
      <Tile icon={<Droplets size={16} aria-hidden />} label={t('Humidity', 'আর্দ্রতা')}>
        <Big value={n(p.humidity)} unit="%" />
        <Range value={p.humidity} min={0} max={100} zoneFrom={85} zoneTo={100} lang={lang} label={t('Fungus-favouring above 85 %', '৮৫%-এর উপরে ছত্রাকের অনুকূল')} />
        <Sub>{t(`Rain ${p.precipitationMm} mm`, `বৃষ্টি ${num(lang, p.precipitationMm, p.precipitationMm % 1 ? 1 : 0)} মিমি`)}{blastWatch ? t(' · blast watch', ' · ব্লাস্টে নজর রাখুন') : ''}</Sub>
      </Tile>

      {/* Wind */}
      <Tile icon={<Wind size={16} aria-hidden />} label={t('Wind', 'বাতাস')}>
        <div className="flex items-center gap-4">
          <Compass fromDeg={p.windFromDeg} lang={lang} />
          <div>
            <Big value={n(p.windSpeedKmh)} unit={t('km/h', 'কিমি/ঘণ্টা')} />
            <Sub>{t(`From ${cardinal(p.windFromDeg)} (${p.windFromDeg}°)`, `${cardinal(p.windFromDeg, 'bn')} দিক থেকে`)}</Sub>
          </div>
        </div>
        <p className="text-[12px] leading-snug text-[var(--ink-3)]">{t('Arrow shows where the air is heading.', 'তীর দেখায় বাতাস কোন দিকে যাচ্ছে।')}</p>
      </Tile>

      {/* Plumes */}
      <Tile icon={<Factory size={16} aria-hidden />} label={t('Smoke exposure, past 7 days', 'গত ৭ দিনের ধোঁয়া')}>
        <Big
          value={p.exposureLevel >= FUSE.plumeSuppressLevel ? t('High', 'বেশি') : p.plumesActive ? t('Some', 'কিছু') : t('None', 'নেই')}
          tone={p.exposureLevel >= FUSE.plumeSuppressLevel ? 'danger' : p.plumesActive ? undefined : 'safe'}
        />
        <div className="h-2.5 rounded-full bg-[var(--line)]" role="img" aria-label={t(`Smoke exposure index ${Math.round(p.exposureLevel * 100)} of 100, from a Gaussian plume model`, `ধোঁয়ার মাত্রা ১০০-তে ${n(Math.round(p.exposureLevel * 100))}`)}>
          <div className="h-full rounded-full" style={{ width: `${Math.round(p.exposureLevel * 100)}%`, background: p.exposureLevel >= FUSE.plumeSuppressLevel ? 'var(--danger)' : 'var(--ink-3)' }} />
        </div>
        <Sub>{t(`Wind came from ${p.plumesActive} of ${p.sourcesMonitored} mapped sites within ${EXPOSURE.maxDistanceKm} km`, `${n(EXPOSURE.maxDistanceKm)} কিমির মধ্যে ${n(p.sourcesMonitored)}টি উৎসের ${n(p.plumesActive)}টির দিক থেকে বাতাস এসেছে`)}</Sub>
      </Tile>
    </div>
  )
}

function Tile({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <section className="grid content-start gap-3 rounded-[var(--radius)] border border-[var(--line)] bg-white p-4" aria-label={label}>
      <h2 className="flex items-center gap-2 font-[family-name:var(--nf-body)] text-[13px] font-semibold text-[var(--ink-3)]">
        <span className="grid h-7 w-7 place-items-center rounded-md bg-[var(--surface-2)] text-[var(--ink-2)]">{icon}</span>
        {label}
      </h2>
      {children}
    </section>
  )
}

function Big({ value, unit, tone }: { value: string; unit?: string; tone?: 'safe' | 'danger' }) {
  const color = tone === 'safe' ? 'var(--safe)' : tone === 'danger' ? 'var(--danger)' : 'var(--ink)'
  return (
    <p className="m-0 font-[family-name:var(--font-display)] text-[2rem] font-bold leading-none tabular-nums" style={{ color }}>
      {value}{unit && <span className="ml-1 text-[0.95rem] font-medium text-[var(--ink-3)]">{unit}</span>}
    </p>
  )
}

function Sub({ children }: { children: React.ReactNode }) {
  return <p className="m-0 text-[13px] text-[var(--ink-2)]">{children}</p>
}

/** Horizontal scale with the disease-favouring zone shaded and a marker for the reading. */
function Range({ value, min, max, zoneFrom, zoneTo, label, lang }: {
  value: number; min: number; max: number; zoneFrom: number; zoneTo: number; label: string; lang: Lang
}) {
  const pct = (v: number) => Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100))
  const inZone = value >= zoneFrom && value <= zoneTo
  return (
    <div role="img" aria-label={lang === 'bn' ? `${label}। এখন ${num(lang, value)}, ${inZone ? 'এই সীমার ভেতরে' : 'এই সীমার বাইরে'}` : `${label}. Current reading ${value}${inZone ? ', inside this range' : ', outside this range'}`}>
      <div className="relative h-2.5 rounded-full bg-[var(--surface-2)]">
        <div className="absolute inset-y-0 rounded-full bg-[var(--warn-soft)] ring-1 ring-inset ring-[#e6c79b]"
          style={{ left: `${pct(zoneFrom)}%`, width: `${pct(zoneTo) - pct(zoneFrom)}%` }} />
        <div className="absolute top-1/2 h-4 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-sm"
          style={{ left: `${pct(value)}%`, background: inZone ? 'var(--warn)' : 'var(--ink)' }} />
      </div>
      <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-[var(--ink-3)]">
        <span className="inline-block h-2 w-3 rounded-sm bg-[var(--warn-soft)] ring-1 ring-inset ring-[#e6c79b]" aria-hidden />
        {label}
      </p>
    </div>
  )
}

/** Compass: arrow points to where the wind is going (opposite of the "from" direction). */
function Compass({ fromDeg, lang }: { fromDeg: number; lang: Lang }) {
  const heading = (fromDeg + 180) % 360
  return (
    <svg width="76" height="76" viewBox="0 0 76 76" role="img" aria-label={lang === 'bn' ? `বাতাস ${cardinal(heading, 'bn')} দিকে যাচ্ছে` : `Wind blowing toward ${cardinal(heading)}`} className="shrink-0">
      <circle cx="38" cy="38" r="35" fill="var(--surface-2)" stroke="var(--line-strong)" />
      {[0, 90, 180, 270].map((a) => (
        <line key={a} x1="38" y1="5" x2="38" y2="10" stroke="var(--ink-3)" strokeWidth="1.5" transform={`rotate(${a} 38 38)`} />
      ))}
      <text x="38" y="19" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--ink-2)" fontFamily="var(--nf-mono), monospace">N</text>
      <g transform={`rotate(${heading} 38 38)`}>
        <path d="M38 14 L45 38 L38 33 L31 38 Z" fill="var(--brand)" />
        <path d="M38 62 L38 33" stroke="var(--brand)" strokeWidth="2" strokeLinecap="round" />
      </g>
      <circle cx="38" cy="38" r="2.5" fill="#fff" stroke="var(--brand)" />
    </svg>
  )
}
