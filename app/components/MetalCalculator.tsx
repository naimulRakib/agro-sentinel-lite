'use client'
import { useState } from 'react'
import { scoreMetal, type MetalInput } from '@/lib/engine/metal'
import { METAL } from '@/lib/engine/thresholds'

const CHECKS = [
  ['canalContaminated', 'Irrigation canal is contaminated'],
  ['arsenicReportedUnsafe', 'Farmer reports a failed arsenic test'],
  ['waterColorChange', 'Water colour has changed'],
  ['fishKill', 'Fish died nearby'],
  ['interveinalYellowing', 'Yellowing between the veins'],
] as const

/** Runs the app's own heavy-metal function, so it cannot disagree with a real scan. */
export default function MetalCalculator() {
  const [input, setInput] = useState<MetalInput>({ arsenicRisk: null, canalContaminated: false, soilPh: null, confirmedMetal90d: 0, waterColorChange: false, nearbySources: [], waterTest: null })
  const set = (patch: Partial<MetalInput>) => setInput((i) => ({ ...i, ...patch }))
  const result = scoreMetal(input)
  const points = Math.round(result.score * 100)
  const select = 'form-input'
  const label = 'grid gap-1 text-[13px] font-medium'

  return (
    <section className="card grid gap-4" aria-labelledby="calc">
      <div className="grid gap-1">
        <h2 id="calc" className="m-0 text-[1.1rem] font-semibold">Heavy-metal score calculator</h2>
        <p className="m-0 text-[13px] text-[var(--ink-3)]">Runs the same function a real scan uses (<span className="mono">lib/engine/metal.ts</span>). It is a risk score that counts warning signs, not a soil measurement.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>District arsenic category
          <select className={select} value={input.arsenicRisk ?? ''} onChange={(e) => set({ arsenicRisk: (e.target.value || null) as MetalInput['arsenicRisk'] })}>
            <option value="">No record</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
          </select>
        </label>
        <label className={label}>Lab test of the irrigation water
          <select className={select} value={input.waterTest ?? ''} onChange={(e) => set({ waterTest: (e.target.value || null) as MetalInput['waterTest'] })}>
            <option value="">None on file</option><option value="ok">Within limits</option><option value="watch">Near the limit</option><option value="over">Above the FAO limit</option>
          </select>
        </label>
        <label className={label}>Industry within {METAL.sourceRadiusKm} km
          <select className={select} value={input.nearbySources[0]?.type ?? ''} onChange={(e) => set({ nearbySources: e.target.value ? [{ type: e.target.value, distanceKm: 3 }] : [] })}>
            <option value="">None mapped</option><option value="tannery">Tannery or dyeing</option><option value="brick_kiln">Other (e.g. brick kiln)</option>
          </select>
        </label>
        <label className={label}>Officer or lab findings of metal here, 90 days
          <select className={select} value={input.confirmedMetal90d} onChange={(e) => set({ confirmedMetal90d: Number(e.target.value) })}>
            {[0, 1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label className={label}>Soil pH, if tested
          <input className={select} type="number" min={3} max={10} step="0.1" value={input.soilPh ?? ''} onChange={(e) => set({ soilPh: e.target.value === '' ? null : Number(e.target.value) })} />
        </label>
      </div>
      <fieldset className="m-0 grid gap-1.5 border-0 p-0 sm:grid-cols-2">
        <legend className="mb-1 text-[13px] font-medium">Survey answers</legend>
        {CHECKS.map(([key, text]) => (
          <label key={key} className="flex items-center gap-2 text-[14px]" style={{ minHeight: 32 }}>
            <input type="checkbox" checked={Boolean(input[key])} onChange={(e) => set({ [key]: e.target.checked })} /> {text}
          </label>
        ))}
      </fieldset>
      <div role="status" aria-live="polite" className="grid gap-1.5 rounded-lg bg-[var(--surface-2)] p-3">
        <p className="m-0 text-[15px]"><strong className="text-[1.5rem]">{points}</strong> of 100 · <b>{result.severity}</b> <span className="text-[13px] text-[var(--ink-3)]">(moderate from {METAL.severity.moderate}, high {METAL.severity.high}, critical {METAL.severity.critical}; high or critical blocks spray advice)</span></p>
        {result.contributions.length > 0 && (
          <ul className="m-0 grid list-disc gap-0.5 pl-5 text-[13px]">
            {result.contributions.map((c) => <li key={c.key}>{c.label}: +{Math.round(c.points * 100)}</li>)}
          </ul>
        )}
      </div>
    </section>
  )
}
