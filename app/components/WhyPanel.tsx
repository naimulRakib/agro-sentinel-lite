import type { Verdict } from '@/lib/engine/fuse'
import type { SourceDose } from '@/lib/engine/exposure'

const GROUPS = [
  ['biotic', 'Crop disease', 'var(--biotic)'],
  ['abiotic', 'Smoke or chemical injury', 'var(--chem)'],
  ['heavy_metal', 'Heavy metal', 'var(--metal)'],
] as const

/** Every piece of evidence behind the three scores, and the safety rules that applied. */
export default function WhyPanel({ verdict, sources, label = 'Why this result' }: { verdict: Verdict; sources: SourceDose[]; label?: string }) {
  return (
    <section className="card grid gap-5" aria-label={label}>
      <h2 className="m-0 text-[1.15rem] font-semibold">Why? · কেন এই ফল</h2>
      {verdict.abstain_reason && <p className="m-0 font-medium">Not sure because: {verdict.abstain_reason}.</p>}
      {GROUPS.map(([key, name, color]) => (
        <div key={key} className="grid gap-2">
          <h3 className="m-0 text-[14px] font-semibold" style={{ color }}>{name}</h3>
          {verdict.trace[key].length === 0 && <p className="m-0 text-[13px] text-[var(--ink-3)]">No evidence found.</p>}
          {verdict.trace[key].map((c) => (
            <div key={c.key} className="grid gap-1 text-[13px]">
              <div className="flex justify-between gap-3"><span>{c.label}</span><span className="mono">+{Math.round(c.points * 100)}</span></div>
              <div className="h-1.5 rounded-full bg-[var(--surface-2)]"><div className="h-full rounded-full" style={{ width: `${Math.min(100, c.points * 100)}%`, background: color }} /></div>
            </div>
          ))}
        </div>
      ))}
      {verdict.trace.overrides.length > 0 && (
        <div>
          <h3 className="m-0 text-[14px] font-semibold">Safety rules applied</h3>
          <ul className="m-0 mt-1 list-disc pl-5 text-[13px]">{verdict.trace.overrides.map((o) => <li key={o}>{o}</li>)}</ul>
        </div>
      )}
      {sources.length > 0 && (
        <div>
          <h3 className="m-0 text-[14px] font-semibold">Sources upwind in the last 7 days</h3>
          <ul className="m-0 mt-1 list-disc pl-5 text-[13px]">
            {sources.map((s) => <li key={s.id}>{s.name}: {s.distanceKm.toFixed(1)} km, {s.hoursDownwind} hours downwind</li>)}
          </ul>
          <p className="m-0 mt-1 text-[12px] text-[var(--ink-3)]">Gaussian plume model with hourly air stability from sunshine, cloud and wind (Pasquill–Turner classes, Briggs spread). The result is a relative exposure, not a measured concentration.</p>
        </div>
      )}
      <p className="m-0 text-[12px] text-[var(--ink-3)]">Scores come from fixed rules that are not yet validated against laboratory results.</p>
    </section>
  )
}
