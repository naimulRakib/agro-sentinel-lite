import type { SecondOpinion } from '@/lib/engine/secondOpinion'
import { engineText } from '@/lib/i18n/engine'
import { num, pick, type Lang } from '@/lib/i18n/text'

const NAME = { disease: 'Disease', chemical: 'Smoke or chemical', metal: 'Heavy metal' } as const
const NAME_BN = { disease: 'রোগ', chemical: 'ধোঁয়া বা রাসায়নিক', metal: 'ভারী ধাতু' } as const
const BAR = { disease: 'var(--biotic)', chemical: 'var(--chem)', metal: 'var(--metal)' } as const

/** The evidence-odds second opinion. It never changes the verdict above it. */
export default function SecondOpinionCard({ opinion, label = 'Second opinion by evidence odds', lang = 'en' }: { opinion: SecondOpinion; label?: string; lang?: Lang }) {
  const t = pick(lang)
  const lean = opinion.decision === 'uncertain' ? t('Uncertain', 'অনিশ্চিত') : t(`Leans to ${NAME[opinion.decision].toLowerCase()}`, `${NAME_BN[opinion.decision]} হওয়ার দিকে ঝোঁক`)
  return (
    <section className="card grid gap-2" aria-label={label}>
      <h2 className="m-0 text-[1.1rem] font-semibold">{t('Second opinion:', 'দ্বিতীয় মত:')} {lean}</h2>
      <p className="m-0 text-[13px] text-[var(--ink-3)]">{t(`A separate check that weighs each clue by hand-set odds (${opinion.channels} clues used). It does not change the result above. It will only be trusted once it is checked against officers' blind labels.`, `প্রতিটি সূত্র আমাদের ঠিক করা ওজনে মিলিয়ে আলাদা একটি যাচাই (${num(lang, opinion.channels)}টি সূত্র)। এটি উপরের ফলাফল বদলায় না। কৃষি কর্মকর্তাদের যাচাইয়ের সাথে মিলিয়ে দেখার পরই এর উপর ভরসা করা যাবে।`)}</p>
      <div className="grid gap-1.5">
        {(Object.keys(NAME) as (keyof typeof NAME)[]).map((c) => {
          const pct = Math.round(opinion.posterior[c] * 100)
          return (
            <div key={c} className="grid grid-cols-[9rem_1fr_3rem] items-center gap-2 text-[13px]">
              <span>{t<string>(NAME[c], NAME_BN[c])}</span>
              <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]" role="img" aria-label={t(`${NAME[c]}: ${pct} percent`, `${NAME_BN[c]}: ${num(lang, pct)} শতাংশ`)}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: BAR[c] }} />
              </div>
              <span className="mono text-right">{num(lang, pct)}%</span>
            </div>
          )
        })}
      </div>
      {opinion.drivers.length > 0 && (
        <ul className="m-0 list-disc pl-5 text-[13px]">
          {opinion.drivers.map((d) => <li key={d.label}>{engineText(lang, d.label)} → {t(NAME[d.favours].toLowerCase(), NAME_BN[d.favours])}</li>)}
        </ul>
      )}
      <p className="m-0 text-[14px]"><strong>{t('To check:', 'যাচাই করুন:')}</strong> {engineText(lang, opinion.confirm)}</p>
    </section>
  )
}
