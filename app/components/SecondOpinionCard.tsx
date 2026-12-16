import type { SecondOpinion } from '@/lib/engine/secondOpinion'

const NAME = { disease: 'Disease', chemical: 'Smoke or chemical', metal: 'Heavy metal' } as const
const BAR = { disease: 'var(--biotic)', chemical: 'var(--chem)', metal: 'var(--metal)' } as const

/** The evidence-odds second opinion. It never changes the verdict above it. */
export default function SecondOpinionCard({ opinion, label = 'Second opinion by evidence odds' }: { opinion: SecondOpinion; label?: string }) {
  const lean = opinion.decision === 'uncertain' ? 'Uncertain' : `Leans to ${NAME[opinion.decision].toLowerCase()}`
  return (
    <section className="card grid gap-2" aria-label={label}>
      <h2 className="m-0 text-[1.1rem] font-semibold">Second opinion: {lean}</h2>
      <p className="m-0 text-[13px] text-[var(--ink-3)]">A separate check that weighs each clue by hand-set odds ({opinion.channels} clues used). It does not change the result above. It will only be trusted once it is checked against officers&apos; blind labels.</p>
      <div className="grid gap-1.5">
        {(Object.keys(NAME) as (keyof typeof NAME)[]).map((c) => {
          const pct = Math.round(opinion.posterior[c] * 100)
          return (
            <div key={c} className="grid grid-cols-[9rem_1fr_3rem] items-center gap-2 text-[13px]">
              <span>{NAME[c]}</span>
              <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]" role="img" aria-label={`${NAME[c]}: ${pct} percent`}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: BAR[c] }} />
              </div>
              <span className="mono text-right">{pct}%</span>
            </div>
          )
        })}
      </div>
      {opinion.drivers.length > 0 && (
        <ul className="m-0 list-disc pl-5 text-[13px]">
          {opinion.drivers.map((d) => <li key={d.label}>{d.label} → {NAME[d.favours].toLowerCase()}</li>)}
        </ul>
      )}
      <p className="m-0 text-[14px]"><strong>To check:</strong> {opinion.confirm}</p>
    </section>
  )
}
