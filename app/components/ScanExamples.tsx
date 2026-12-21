'use client'
import { useState } from 'react'
import Image from 'next/image'
import ScanVerdict from './ScanVerdict'
import SecondOpinionCard from './SecondOpinionCard'
import PracticeLabel from './PracticeLabel'
import { SCENARIOS } from '@/lib/demo/scenarios'
import { diagnose } from '@/lib/engine/pipeline'
import { pick, type Lang } from '@/lib/i18n/text'

/**
 * Three fixed example results a judge or a farmer can flip through on the scan page itself,
 * without uploading a photo: one that reads as disease, one as smoke or chemical injury, and
 * one where the evidence is too weak to decide. Every result also carries a heavy-metal status,
 * because a scan always scores all three causes (lib/engine/fuse.ts).
 *
 * Honest by construction: the photo findings and weather for these three are written by hand
 * (the same inputs /demo uses), not produced by AI or chosen after the fact to fit a story. The
 * engine that scores them is the real one a live scan runs. The photo shown with each is a
 * matching illustration, not what was fed to a vision model.
 */
const EXAMPLES = [
  { id: 'blast', image: '/demo_biotic_leaf.jpg', credit: 'AI-generated illustration', title: 'Disease signs', titleBn: 'রোগের লক্ষণ' },
  { id: 'kiln', image: '/demo_abiotic_leaf.jpg', credit: 'AI-generated illustration', title: 'Smoke or chemical burn', titleBn: 'ধোঁয়া বা রাসায়নিক পোড়া' },
  { id: 'unclear', image: '/demo_unclear_leaf.jpg', credit: 'Real photo: UCI Rice Leaf Diseases, CC BY 4.0', title: 'Not sure yet', titleBn: 'এখনো নিশ্চিত নই' },
] as const

export default function ScanExamples({ lang = 'en' }: { lang?: Lang }) {
  const t = pick(lang)
  const [pick_, setPick] = useState<(typeof EXAMPLES)[number]['id']>('blast')
  const example = EXAMPLES.find((x) => x.id === pick_)!
  const scenario = SCENARIOS.find((s) => s.id === pick_)!
  const { verdict, second } = diagnose(scenario.evidence)

  return (
    <section className="card grid gap-4" aria-label={t('Three sample results', 'তিনটি নমুনা ফলাফল')}>
      <div className="grid gap-1">
        <p className="eyebrow m-0">{t('Scripted inputs · real engine · no upload needed', 'লিখিত তথ্য · আসল ইঞ্জিন · ছবি আপলোডের দরকার নেই')}</p>
        <h2 className="m-0 text-[1.1rem] font-semibold">{t('Try three sample results', 'তিনটি নমুনা ফলাফল দেখুন')}</h2>
        <p className="m-0 text-[13px] text-[var(--ink-3)]">{t('Switch between a disease case, a chemical or smoke case, and a case the app cannot decide. Photo findings and weather are written by hand; the rules that score them are the ones a real scan uses, and every one reports a heavy-metal status too.', 'একটি রোগ, একটি ধোঁয়া বা রাসায়নিক, আর একটি অনিশ্চিত ঘটনা পাল্টে দেখুন। ছবির তথ্য ও আবহাওয়া লিখে দেওয়া, কিন্তু যে নিয়মে বিচার হয় তা আসল স্ক্যানের মতোই, এবং প্রতিটিতে ভারী ধাতুর অবস্থাও দেখায়।')}</p>
      </div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t('Choose a sample', 'একটি নমুনা বাছুন')}>
        {EXAMPLES.map((x, i) => (
          <button key={x.id} type="button" role="tab" aria-selected={pick_ === x.id}
            onClick={() => setPick(x.id)}
            className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] font-medium"
            style={pick_ === x.id ? { background: 'var(--ink)', color: 'white', borderColor: 'var(--ink)' } : { background: 'white', borderColor: 'var(--line)', color: 'var(--ink-2)' }}
          >
            <span className="mono text-[11px] opacity-70">{i + 1}</span>
            {t<string>(x.title, x.titleBn)}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-[9rem_1fr]">
        <figure className="m-0 grid gap-1">
          <Image src={example.image} alt={t<string>(example.title, example.titleBn)} width={200} height={200} className="aspect-square w-full rounded-lg border border-[var(--line)] object-cover" />
          <figcaption className="text-[11px] text-[var(--ink-3)]">{example.credit}</figcaption>
        </figure>
        <p className="m-0 self-center text-[14px] text-[var(--ink-2)]">{scenario.story}</p>
      </div>
      <ScanVerdict result={verdict} label={`${t('Sample result', 'নমুনা ফলাফল')}: ${example.title}`} lang={lang} />
      <PracticeLabel key={pick_} primaryCause={verdict.primary_cause} spraySuppressed={verdict.spray_suppressed} label={`${t('Practice label', 'অনুশীলন লেবেল')}: ${example.title}`} lang={lang} />
      <SecondOpinionCard opinion={second} label={`${t('Second opinion', 'দ্বিতীয় মতামত')}: ${example.title}`} lang={lang} />
      <p className="m-0 text-[13px] text-[var(--ink-3)]">{t('This is not this photo\u2019s real analysis. For a live result on your own plot, use the form below.', 'এটি এই ছবির আসল বিশ্লেষণ নয়। নিজের জমির আসল ফলাফলের জন্য নিচের ফর্মটি ব্যবহার করুন।')}</p>
    </section>
  )
}
