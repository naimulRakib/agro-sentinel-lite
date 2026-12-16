import type { Verdict } from '@/lib/engine/fuse'
import type { SourceDose } from '@/lib/engine/exposure'
import { siteKind } from '@/lib/engine/complaint'
import { engineText } from '@/lib/i18n/engine'
import { num, pick, type Lang } from '@/lib/i18n/text'

const GROUPS = [
  ['biotic', 'Crop disease', 'ফসলের রোগ', 'var(--biotic)'],
  ['abiotic', 'Smoke or chemical injury', 'ধোঁয়া বা রাসায়নিকের ক্ষতি', 'var(--chem)'],
  ['heavy_metal', 'Heavy metal', 'ভারী ধাতু', 'var(--metal)'],
] as const

/** Every piece of evidence behind the three scores, and the safety rules that applied. */
export default function WhyPanel({ verdict, sources, label = 'Why this result', lang = 'en' }: { verdict: Verdict; sources: SourceDose[]; label?: string; lang?: Lang }) {
  const t = pick(lang)
  const e = (english: string) => engineText(lang, english)
  return (
    <section className="card grid gap-5" aria-label={label}>
      <h2 className="m-0 text-[1.15rem] font-semibold">{t('Why? · কেন এই ফল', 'কেন এই ফল')}</h2>
      {verdict.abstain_reason && <p className="m-0 font-medium">{t('Not sure because:', 'নিশ্চিত না হওয়ার কারণ:')} {e(verdict.abstain_reason)}{t('.', '।')}</p>}
      {GROUPS.map(([key, name, nameBn, color]) => (
        <div key={key} className="grid gap-2">
          <h3 className="m-0 text-[14px] font-semibold" style={{ color }}>{t<string>(name, nameBn)}</h3>
          {verdict.trace[key].length === 0 && <p className="m-0 text-[13px] text-[var(--ink-3)]">{t('No evidence found.', 'কোনো প্রমাণ পাওয়া যায়নি।')}</p>}
          {verdict.trace[key].map((c) => (
            <div key={c.key} className="grid gap-1 text-[13px]">
              <div className="flex justify-between gap-3"><span>{e(c.label)}</span><span className="mono">+{num(lang, Math.round(c.points * 100))}</span></div>
              <div className="h-1.5 rounded-full bg-[var(--surface-2)]"><div className="h-full rounded-full" style={{ width: `${Math.min(100, c.points * 100)}%`, background: color }} /></div>
            </div>
          ))}
        </div>
      ))}
      {verdict.trace.overrides.length > 0 && (
        <div>
          <h3 className="m-0 text-[14px] font-semibold">{t('Safety rules applied', 'যে নিরাপত্তা নিয়ম খাটল')}</h3>
          <ul className="m-0 mt-1 list-disc pl-5 text-[13px]">{verdict.trace.overrides.map((o) => <li key={o}>{e(o)}</li>)}</ul>
        </div>
      )}
      {sources.length > 0 && (
        <div>
          <h3 className="m-0 text-[14px] font-semibold">{t('Sources upwind in the last 7 days', 'গত ৭ দিনে বাতাসের উজানের উৎস')}</h3>
          <ul className="m-0 mt-1 list-disc pl-5 text-[13px]">
            {sources.map((s) => <li key={s.id}>{t(s.name, siteKind(s.name))}: {num(lang, s.distanceKm, 1)} {t('km', 'কিমি')}, {num(lang, s.hoursDownwind)} {t('hours downwind', 'ঘণ্টা বাতাস ওদিক থেকে এসেছে')}</li>)}
          </ul>
          <p className="m-0 mt-1 text-[12px] text-[var(--ink-3)]">{t('Gaussian plume model with hourly air stability from sunshine, cloud and wind (Pasquill–Turner classes, Briggs spread). The result is a relative exposure, not a measured concentration.', 'রোদ, মেঘ ও বাতাস থেকে ঘণ্টায় ঘণ্টায় ধোঁয়া ছড়ানোর হিসাব। এটি তুলনামূলক মাত্রা, মাপা ঘনত্ব নয়।')}</p>
        </div>
      )}
      <p className="m-0 text-[12px] text-[var(--ink-3)]">{t('Scores come from fixed rules that are not yet validated against laboratory results.', 'স্কোর নির্দিষ্ট নিয়ম থেকে আসে, যা এখনো পরীক্ষাগারের ফলের সাথে যাচাই হয়নি।')}</p>
    </section>
  )
}
