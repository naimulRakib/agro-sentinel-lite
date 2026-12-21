import { ShieldAlert, ShieldCheck, CircleHelp, TriangleAlert } from 'lucide-react'
import { num, pick, type Lang } from '@/lib/i18n/text'

/**
 * The first thing a person sees after a scan: what is most likely, whether to
 * spray, how the three causes compare, why, and how to confirm.
 *
 * Honesty rules baked in:
 *  - The photo model's self-reported confidence is not shown: in testing it was
 *    just as high when the disease name was wrong.
 *  - The three bars are evidence scores, not probabilities, and are labelled so.
 *  - "Spray blocked" mirrors the server's safety rules; this component never
 *    decides it.
 */

type Cause = 'biotic' | 'abiotic' | 'heavy_metal' | 'unknown'

export interface VerdictInput {
  final_diagnosis?: string
  disease_type?: string
  primary_cause?: Cause
  secondary_cause?: string | null
  confidence?: number
  spray_suppressed?: boolean
  reasoning_bn?: string
  remedy_bn?: string
  detection_scores?: {
    biotic?: { percentage: number; disease_name_bn?: string }
    abiotic?: { percentage: number }
    heavy_metal?: { percentage: number; severity?: 'low' | 'moderate' | 'high' | 'critical' }
  }
  compound_stress?: { detected: boolean; compound_warning_bn?: string } | null
}

const CAUSE = {
  biotic:      { key: 'biotic', name: 'Crop disease',   short: 'Disease',  color: 'var(--biotic)', soft: 'var(--biotic-soft)', edge: '#b9d9bf' },
  abiotic:     { key: 'chem',   name: 'Chemical injury', short: 'Chemical', color: 'var(--chem)',   soft: 'var(--chem-soft)',   edge: '#e6c79b' },
  heavy_metal: { key: 'metal',  name: 'Heavy-metal stress', short: 'Metal', color: 'var(--metal)',  soft: 'var(--metal-soft)',  edge: '#cbc4e6' },
  unknown:     { key: 'none',   name: 'Not sure yet',    short: 'Unclear',  color: 'var(--ink-2)',  soft: 'var(--surface-2)',   edge: 'var(--line-strong)' },
} as const

const SEVERITY = {
  low:      { en: 'Low',      bn: 'স্বল্প' },
  moderate: { en: 'Moderate', bn: 'মাঝারি' },
  high:     { en: 'High',     bn: 'বেশি' },
  critical: { en: 'Critical', bn: 'অত্যন্ত বেশি' },
} as const

const CONFIRM: Record<Cause, string> = {
  biotic: 'Look for spores or ooze with a hand lens, and confirm with your Upazila agriculture officer before spraying.',
  abiotic: 'Look for the same burn on weeds and other crops on the factory side, and note the dates of any smoke.',
  heavy_metal: 'Test the soil and irrigation water (XRF or ICP-MS through a lab) before the next planting.',
  unknown: 'Retake a clear photo in daylight, answer this week’s survey, and scan again in 7 days.',
}

const CAUSE_BN: Record<Cause, { name: string; short: string; confirm: string }> = {
  biotic: { name: 'ফসলের রোগ', short: 'রোগ', confirm: 'আতশ কাচ দিয়ে স্পোর বা রস আছে কিনা দেখুন, স্প্রে করার আগে উপজেলা কৃষি কর্মকর্তার কাছে নিশ্চিত হন।' },
  abiotic: { name: 'রাসায়নিক বা ধোঁয়ার ক্ষতি', short: 'রাসায়নিক', confirm: 'কারখানার দিকের আগাছা ও অন্য ফসলে একই পোড়া আছে কিনা দেখুন, ধোঁয়ার তারিখ লিখে রাখুন।' },
  heavy_metal: { name: 'ভারী ধাতুর চাপ', short: 'ধাতু', confirm: 'পরের চাষের আগে পরীক্ষাগারে মাটি ও সেচের পানি পরীক্ষা করান।' },
  unknown: { name: 'এখনো নিশ্চিত নই', short: 'অস্পষ্ট', confirm: 'দিনের আলোতে পরিষ্কার ছবি আবার তুলুন, এ সপ্তাহের জরিপ পূরণ করুন, ৭ দিন পরে আবার পরীক্ষা করুন।' },
}

function resolveCause(v: VerdictInput): Cause {
  if (v.primary_cause) return v.primary_cause
  if (v.disease_type === 'Abiotic') return 'abiotic'
  if (v.disease_type === 'Biotic') return 'biotic'
  return 'unknown'
}

export default function ScanVerdict({ result, label = 'Scan result', lang = 'en' }: { result: VerdictInput; label?: string; lang?: Lang }) {
  const t = pick(lang)
  const nameOf = (k: Cause) => t<string>(CAUSE[k].name, CAUSE_BN[k].name)
  const cause = resolveCause(result)
  const c = CAUSE[cause]
  const scores = [
    { cause: 'biotic' as const,      pct: result.detection_scores?.biotic?.percentage },
    { cause: 'abiotic' as const,     pct: result.detection_scores?.abiotic?.percentage },
    { cause: 'heavy_metal' as const, pct: result.detection_scores?.heavy_metal?.percentage },
  ]
  // Shown on every scan, whatever the primary cause: a photo cannot show heavy metals, so this is
  // always reported as its own status, never folded only into the comparison bars below.
  const metalSeverity = result.detection_scores?.heavy_metal?.severity
  const suppressed = result.spray_suppressed === true

  // Mirrors the server's decision; only the wording depends on the cause.
  const banner = suppressed
    ? { Icon: ShieldAlert, title: t('Do not spray fungicide or pesticide', 'ছত্রাকনাশক বা কীটনাশক দেবেন না'),
        text: t('Pollution or metal evidence is strong. A chemical spray will not cure it and can add more damage.', 'দূষণ বা ধাতুর প্রমাণ জোরালো। রাসায়নিক স্প্রে এটি সারাবে না, আরও ক্ষতি করতে পারে।'),
        style: { background: 'var(--danger-soft)', borderColor: '#efb4ae', color: '#6b1a15' } }
    : cause === 'unknown'
      ? { Icon: CircleHelp, title: t('No clear problem found', 'স্পষ্ট কোনো সমস্যা পাওয়া যায়নি'),
          text: t('The evidence is weak or conflicting. Re-scan in 7 days before taking action.', 'প্রমাণ দুর্বল বা পরস্পরবিরোধী। কিছু করার আগে ৭ দিন পরে আবার পরীক্ষা করুন।'),
          style: { background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--ink)' } }
      : cause === 'biotic'
        ? { Icon: ShieldCheck, title: t('Pollution evidence does not block treatment', 'দূষণের প্রমাণ চিকিৎসায় বাধা দিচ্ছে না'),
            text: t('Still confirm the disease first (see below) before you buy or apply anything.', 'তবু কিছু কেনা বা দেওয়ার আগে রোগটি নিশ্চিত করুন (নিচে দেখুন)।'),
            style: { background: 'var(--safe-soft)', borderColor: '#b3d6bd', color: '#124626' } }
        : { Icon: TriangleAlert, title: t('Check before you spray', 'স্প্রে করার আগে যাচাই করুন'),
            text: t('The main cause looks non-biological, so a fungicide may not help. Follow the advice below and confirm first.', 'মূল কারণ জীবাণু নয় বলে মনে হচ্ছে, তাই ছত্রাকনাশকে কাজ নাও হতে পারে। নিচের পরামর্শ মানুন ও আগে নিশ্চিত হন।'),
            style: { background: 'var(--warn-soft)', borderColor: '#ecc98a', color: '#5c3300' } }

  return (
    <section aria-label={label} className="overflow-hidden rounded-[14px] border bg-white" style={{ borderColor: c.edge }}>
      {/* Verdict header */}
      <div className="grid gap-4 p-5 sm:p-6 md:grid-cols-[1fr_auto] md:items-start" style={{ background: c.soft }}>
        <div className="grid gap-2">
          <p className="mono text-[11px] font-medium uppercase tracking-[.08em]" style={{ color: c.color }}>
            {cause === 'unknown' ? t('Result', 'ফলাফল') : cause === 'biotic' ? t('Possible, not confirmed', 'সম্ভাব্য, নিশ্চিত নয়') : t('Most likely', 'সবচেয়ে সম্ভাব্য')}
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-[1.7rem] font-bold leading-tight sm:text-[2rem]" style={{ color: 'var(--ink)' }}>
            {nameOf(cause)}
          </h2>
          {result.final_diagnosis && (
            <p lang="bn" className="text-[16px] font-medium text-[var(--ink-2)]">{result.final_diagnosis}</p>
          )}
          {cause === 'biotic' && (
            <p className="text-[13px] font-medium">{t('We do not name the disease: photos alone proved unreliable. Get it identified before treating. · রোগটি চিহ্নিত করিয়ে নিন', 'আমরা রোগের নাম বলি না: শুধু ছবি থেকে তা নির্ভরযোগ্য নয়। চিকিৎসার আগে রোগটি চিহ্নিত করিয়ে নিন।')}</p>
          )}
          {result.secondary_cause && cause !== 'unknown' && (
            <p className="text-[13px] text-[var(--ink-2)]">{t('Also possible:', 'আরও হতে পারে:')} <b className="font-semibold">{CAUSE_BN[result.secondary_cause as Cause] ? t(({ biotic: 'crop disease', abiotic: 'smoke or chemical injury', heavy_metal: 'heavy metal' } as Record<string, string>)[result.secondary_cause], CAUSE_BN[result.secondary_cause as Cause].name) : result.secondary_cause}</b></p>
          )}
        </div>
      </div>

      {/* Spray decision */}
      <div
        className="flex items-start gap-3 border-y px-5 py-4 sm:px-6"
        style={banner.style}
      >
        <banner.Icon size={26} className="mt-0.5 shrink-0" aria-hidden />
        <div className="grid gap-0.5">
          <p className="m-0 font-[family-name:var(--font-display)] text-[1.1rem] font-bold leading-snug">{banner.title}</p>
          <p className="m-0 text-[14px] leading-snug">{banner.text}</p>
        </div>
      </div>

      {/* Evidence comparison */}
      <div className="grid gap-3 px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h3 className="font-[family-name:var(--font-body)] text-[13px] font-semibold text-[var(--ink-2)]">{t('Evidence for each cause', 'প্রতিটি কারণের প্রমাণ')}</h3>
          <p className="m-0 text-[12px] text-[var(--ink-3)]">{t('Evidence scores, not probabilities. They do not add up to 100%.', 'এগুলো প্রমাণের স্কোর, সম্ভাবনা নয়। যোগফল ১০০% হয় না।')}</p>
        </div>
        {metalSeverity && (
          <p className="m-0 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px]" style={{ color: 'var(--ink-2)' }}>
            <span className="cause cause-metal" style={{ padding: '3px 9px', fontSize: 12 }}>{t('Heavy-metal status', 'ভারী ধাতুর অবস্থা')}</span>
            <b style={{ color: 'var(--metal)' }}>{t(SEVERITY[metalSeverity].en, SEVERITY[metalSeverity].bn)}</b>
            <span className="text-[12px] text-[var(--ink-3)]">{t('— a count of warning signs on every scan, not a soil test.', '— প্রতিটি স্ক্যানে সতর্ক-সংকেতের গণনা, মাটির পরীক্ষা নয়।')}</span>
          </p>
        )}
        <ul className="grid gap-3">
          {scores.map(({ cause: k, pct }) => {
            const s = CAUSE[k]
            const known = typeof pct === 'number'
            return (
              <li key={k} className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-3 text-[14px] sm:grid-cols-[8rem_1fr_3rem]">
                <span className={`cause cause-${s.key} justify-self-start`} style={{ padding: '3px 9px', fontSize: 12 }}>{t<string>(s.short, CAUSE_BN[k].short)}</span>
                <div className="h-3 overflow-hidden rounded-full bg-[var(--surface-2)]" role="img" aria-label={`${nameOf(k)}: ${known ? t(`${pct} percent`, `${num(lang, pct!)} শতাংশ`) : t('not reported', 'জানা নেই')}`}>
                  <div className="h-full rounded-full" style={{ width: `${known ? Math.max(2, Math.min(100, pct as number)) : 0}%`, background: s.color }} />
                </div>
                <span className="mono text-right text-[13px] tabular-nums text-[var(--ink-2)]">{known ? `${num(lang, pct!)}%` : '–'}</span>
              </li>
            )
          })}
        </ul>
      </div>

      {result.compound_stress?.detected && (
        <div className="mx-5 mb-5 flex items-start gap-3 rounded-lg border border-[#ecc98a] bg-[var(--warn-soft)] p-3.5 text-[14px] text-[#5c3300] sm:mx-6">
          <TriangleAlert size={20} className="mt-0.5 shrink-0" aria-hidden />
          <div>
            <p className="m-0 font-semibold">{t('More than one cause may be acting together', 'একাধিক কারণ একসাথে কাজ করতে পারে')}</p>
            {result.compound_stress.compound_warning_bn && <p lang="bn" className="m-0 mt-0.5">{result.compound_stress.compound_warning_bn}</p>}
          </div>
        </div>
      )}

      {/* Why / what to do / how to confirm */}
      <div className="grid gap-px border-t border-[var(--line)] bg-[var(--line)] md:auto-cols-fr md:grid-flow-col">
        {result.reasoning_bn && <Block lang={lang} title="Why" titleBn="কেন">{result.reasoning_bn}</Block>}
        <Block lang={lang} title="What to do" titleBn="করণীয়">{result.remedy_bn || t('No specific treatment advice for this result.', 'এই ফলাফলের জন্য নির্দিষ্ট চিকিৎসা পরামর্শ নেই।')}</Block>
        <Block lang={lang} title="How to confirm" titleBn="নিশ্চিত হবেন যেভাবে" english={lang === 'en'}>{t<string>(CONFIRM[cause], CAUSE_BN[cause].confirm)}</Block>
      </div>
    </section>
  )
}

function Block({ lang, title, titleBn, english, children }: { lang: Lang; title: string; titleBn: string; english?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid content-start gap-2 bg-white p-5">
      <h3 className="font-[family-name:var(--font-body)] text-[13px] font-semibold text-[var(--ink-2)]">
        {lang === 'bn' ? titleBn : <>{title} <span lang="bn" className="font-normal text-[var(--ink-3)]">· {titleBn}</span></>}
      </h3>
      <p lang={english ? 'en' : 'bn'} className="m-0 text-[15px] leading-relaxed text-[var(--ink)]">{children}</p>
    </div>
  )
}
