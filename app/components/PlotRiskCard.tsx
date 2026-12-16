import type { plotRisk, RiskFactor } from '@/lib/engine/plotRisk'
import { num, pick, type Lang } from '@/lib/i18n/text'

const FACTOR: Record<RiskFactor, [en: string, bn: string]> = {
  smoke: ['Smoke reaching the plot, last 7 days', 'গত ৭ দিনে জমিতে আসা ধোঁয়া'],
  water: ['Irrigation and nearby water', 'সেচ ও আশপাশের পানি'],
  sources: ['Kilns and industry close by', 'কাছের ভাটা ও কারখানা'],
  soil: ['Soil (area arsenic, acidity)', 'মাটি (এলাকার আর্সেনিক, অম্লতা)'],
  weather: ['Weather that suits disease', 'রোগের অনুকূল আবহাওয়া'],
  reports: ['Approved field reports nearby', 'আশপাশের অনুমোদিত মাঠ প্রতিবেদন'],
}
const LEVEL = { low: ['Low', 'কম', 'var(--safe)'], moderate: ['Moderate', 'মাঝারি', '#b26b12'], high: ['High', 'বেশি', '#a62a22'] } as const

export default function PlotRiskCard({ risk, lang = 'en' }: { risk: ReturnType<typeof plotRisk>; lang?: Lang }) {
  const t = pick(lang)
  const at = lang === 'bn' ? 1 : 0
  const [en, bn, colour] = LEVEL[risk.level]
  return (
    <section className="card grid gap-2" aria-labelledby="plot-risk">
      <h2 id="plot-risk" className="m-0 text-[1.1rem] font-semibold">{t('Risk indicator for this plot', 'এই জমির ঝুঁকি সূচক')}</h2>
      <p className="m-0 flex items-baseline gap-2">
        <strong className="text-[2rem] leading-none" style={{ color: colour }}>{num(lang, risk.score)}</strong>
        <span className="text-[14px]">{t('of 100', '১০০-র মধ্যে')} · <b style={{ color: colour }}>{[en, bn][at]}</b></span>
      </p>
      <ul className="m-0 grid list-none gap-1.5 p-0">
        {risk.factors.map((f) => (
          <li key={f.id} className="grid gap-0.5 text-[13px]">
            <span className="flex justify-between gap-3">
              <span>{FACTOR[f.id][at]}</span>
              <span className="shrink-0 tabular-nums">{f.points === null ? t('not known', 'জানা নেই') : `${num(lang, f.points)} / ${num(lang, f.max)}`}</span>
            </span>
            <span className="h-1.5 rounded-full bg-[var(--line)]" aria-hidden>
              <span className="block h-full rounded-full" style={{ width: `${((f.points ?? 0) / f.max) * 100}%`, background: colour }} />
            </span>
          </li>
        ))}
      </ul>
      {risk.unchecked > 0 && <p className="m-0 text-[13px] font-medium">{t(`${risk.unchecked} of the 100 points could not be checked, so the real risk may be higher.`, `১০০-র মধ্যে ${num(lang, risk.unchecked)} পয়েন্ট যাচাই করা যায়নি, তাই আসল ঝুঁকি বেশি হতে পারে।`)}</p>}
      <p className="m-0 text-[12px] text-[var(--ink-3)]">{t('An indicator for what to check first, with weights we set by hand. It is not a measurement or a chance of crop loss.', 'আগে কী দেখবেন তার সূচক, ওজনগুলো আমাদের ঠিক করা। এটি কোনো মাপ বা ফসলহানির সম্ভাবনা নয়।')}</p>
    </section>
  )
}
