'use client'
import { useState } from 'react'
import { pick, type Lang } from '@/lib/i18n/text'

/**
 * The same blind-labelling move an officer makes on /officer (pick a finding, then see what the
 * app said), but for a scripted example: nothing is saved, nothing is sent to the server, and it
 * never counts toward the app's measured accuracy. For officers and field workers to try the
 * mechanism, and for anyone to see what "blind" means, before trying it for real on /officer.
 */
const CAUSES = [
  ['biotic', 'Disease', 'রোগ'],
  ['abiotic', 'Smoke or chemical', 'ধোঁয়া বা রাসায়নিক'],
  ['heavy_metal', 'Heavy metal', 'ভারী ধাতু'],
  ['healthy', 'Healthy', 'সুস্থ'],
  ['unclear', "Can't tell", 'বলতে পারছি না'],
] as const

const APP: Record<string, [string, string]> = {
  biotic: ['disease signs', 'রোগের লক্ষণ'],
  abiotic: ['smoke or chemical signs', 'ধোঁয়া বা রাসায়নিকের লক্ষণ'],
  heavy_metal: ['heavy metal signs', 'ভারী ধাতুর লক্ষণ'],
  unknown: ['"not sure"', '"নিশ্চিত নই"'],
}

export default function PracticeLabel({ primaryCause, spraySuppressed, label, lang = 'en' }: { primaryCause: string; spraySuppressed: boolean; label?: string; lang?: Lang }) {
  const t = pick(lang)
  const [picked, setPicked] = useState<string>()

  if (picked) {
    const agree = picked === primaryCause
    const app = APP[primaryCause] ?? [primaryCause, primaryCause]
    return (
      <p role="status" aria-label={label} className="m-0 text-[14px]">
        {t('The app had said ', 'অ্যাপ বলেছিল ')}{t<string>(app[0], app[1])}{spraySuppressed ? t(' and advised against spraying', ', স্প্রে না করার পরামর্শ দিয়েছিল') : ''}.{' '}
        {['healthy', 'unclear'].includes(picked) ? '' : agree ? t('You agree.', 'আপনি একমত।') : t('You disagree; on a real scan, your finding is what counts.', 'আপনি দ্বিমত; আসল স্ক্যানে আপনার সিদ্ধান্তই গণ্য হয়।')}
      </p>
    )
  }
  return (
    <div className="grid gap-2">
      <p className="m-0 text-[13px] text-[var(--ink-3)]">{t('Try it like an officer would: pick your own finding first, then see what the app said. Practice only \u2014 nothing is saved.', 'একজন কৃষি কর্মকর্তার মতো করে দেখুন: আগে নিজে সিদ্ধান্ত দিন, তারপর অ্যাপ কী বলেছিল দেখুন। শুধু অনুশীলন — কিছু রাখা হয় না।')}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label ?? t('Your finding', 'আপনার সিদ্ধান্ত')}>
        {CAUSES.map(([value, en, bn]) => (
          <button key={value} type="button" className="btn-ghost" onClick={() => setPicked(value)}>{t<string>(en, bn)}</button>
        ))}
      </div>
    </div>
  )
}
