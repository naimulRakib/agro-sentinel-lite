import ScanVerdict from '../components/ScanVerdict'
import PlumeMap from '../components/PlumeMap'
import WhyPanel from '../components/WhyPanel'
import SecondOpinionCard from '../components/SecondOpinionCard'
import PracticeLabel from '../components/PracticeLabel'
import { SCENARIOS } from '@/lib/demo/scenarios'
import { diagnose } from '@/lib/engine/pipeline'
import { buildReplay } from '@/lib/engine/replay'

export const metadata = { title: 'Sample scenarios' }

export default function DemoPage() {
  return (
    <div className="container-x grid max-w-3xl gap-8 py-8">
      <header className="grid gap-1">
        <p className="eyebrow">Scripted inputs · real engine · works offline</p>
        <h1 className="section-title">Three sample scenarios</h1>
        <p className="text-[var(--ink-2)]">Photo findings and weather here are written by hand, not measured or produced by AI. The rules that judge them are the ones used for real scans.</p>
      </header>
      {SCENARIOS.map((s) => {
        const { verdict, exposure, second } = diagnose(s.evidence)
        return (
          <section key={s.id} className="grid gap-3">
            <h2 className="m-0 text-[1.2rem] font-semibold">{s.title}</h2>
            <p className="m-0 text-[14px] text-[var(--ink-2)]">{s.story}</p>
            <ScanVerdict result={verdict} label={`Scan result: ${s.title}`} />
            <PracticeLabel key={s.id} primaryCause={verdict.primary_cause} spraySuppressed={verdict.spray_suppressed} label={`Practice label: ${s.title}`} />
            <WhyPanel verdict={verdict} sources={exposure.sources} label={`Why this result: ${s.title}`} />
            <SecondOpinionCard opinion={second} label={`Second opinion: ${s.title}`} />
            {s.evidence.sources.length > 0 && <PlumeMap replay={buildReplay(s.evidence.field, s.evidence.sources, s.evidence.weather, s.evidence.now)} label={`Wind replay: ${s.title}`} />}
          </section>
        )
      })}
    </div>
  )
}
