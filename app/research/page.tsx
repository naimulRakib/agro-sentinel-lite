import Link from 'next/link'
import literature from '@/data/literature/heavy_metals_bd.json'
import { PLUME } from '@/lib/engine/plume'
import { VISION_BUDGET_MS } from '@/lib/vision/models'
import { LRS, PRIORS, UNCERTAIN } from '@/lib/engine/secondOpinion'
import { ABIOTIC_ROWS, BIOTIC_ROWS, METAL_ROWS } from '@/lib/research/weights'
import MetalCalculator from '../components/MetalCalculator'
import { BIOTIC, FUSE, PLOT_RISK, SPRAY } from '@/lib/engine/thresholds'

export const metadata = { title: 'How it decides' }

const REPO = 'https://github.com/naimulRakib/agro-sentinel-lite/blob/main'
const code = (file: string) => `${REPO}/${file}`

const STEPS = [
  { title: '1. Photo', file: 'lib/vision/gemini.ts', text: `Gemini looks at the leaf and returns only a fixed set of observations. The answer is checked against a schema; if it fails, the app continues with no photo evidence. If the main model fails twice, backup models are tried, all within ${VISION_BUDGET_MS / 1000} s, and the result names the model that answered.` },
  { title: '2. Weather', file: 'lib/weather/openMeteo.ts', text: 'Hourly wind, rain, cloud and sunshine for the past 7 days, from Open-Meteo, for a location rounded to about 5 km.' },
  { title: '3. Smoke exposure', file: 'lib/engine/plume.ts', text: `A Gaussian plume for each mapped source, with hourly air stability. Only hours before the scan count. Index = 1 − exp(−dose ÷ ${PLUME.referenceHours} reference hours).` },
  { title: '4. Scores', file: 'lib/engine/pipeline.ts', text: 'Disease, smoke or chemical, and heavy metal are each scored by fixed rules from the photo, smoke, weather, water, soil, survey and history.' },
  { title: '5. Decision', file: 'lib/engine/fuse.ts', text: `Code, not the AI, decides. Smoke or chemical at ${FUSE.abioticOverride} or more blocks spraying. Below ${FUSE.minTopScore}, or within ${FUSE.minMargin} of another cause, the answer is "not sure".` },
  { title: '6. Second opinion', file: 'lib/engine/secondOpinion.ts', text: `Likelihood ratios shown beside the verdict, never changing it. "Uncertain" when the lead is under ${UNCERTAIN.minLead} or the top is not over ${UNCERTAIN.minTop}.` },
  { title: '7. Spray window', file: 'lib/engine/spraySafe.ts', text: `Wind under ${SPRAY.maxWindKmh} km/h, rain under ${SPRAY.maxRain24hMm} mm in 24 h, ${SPRAY.reentryHours} h since the last spray. Our own numbers, not a standard.` },
  { title: '8. Checking', file: 'lib/services/officer.ts', text: `An agriculture officer labels shared scans without seeing the app’s answer first. The accuracy page counts the agreement. Disease an officer confirmed within ${BIOTIC.confirmedNearby.km} km in ${BIOTIC.confirmedNearby.days} days adds ${BIOTIC.confirmedNearby.perCase} a case to a nearby scan’s disease score (at most ${BIOTIC.confirmedNearby.max}), only on top of a photo finding. Field workers label blind too; their labels are scored but never used as evidence.` },
  { title: '9. Plot risk indicator', file: 'lib/engine/plotRisk.ts', text: `A 0–100 sum of smoke, water, nearby sources, soil, disease weather and approved field reports. Missing evidence is shown as not known. The app’s own verdicts are never counted.` },
] as const

const Table = ({ caption, rows }: { caption: string; rows: [string, string | number][] }) => (
  <table className="w-full border-collapse text-[13px]">
    <caption className="pb-1 text-left font-semibold">{caption}</caption>
    <tbody>{rows.map(([k, v]) => <tr key={k}><th scope="row" className="border-b border-[var(--line)] py-1 pr-2 text-left font-normal">{k}</th><td className="mono border-b border-[var(--line)] py-1 text-right">{v}</td></tr>)}</tbody>
  </table>
)

const MEASURED: [string, string, string][] = [
  ['Wind, rain, cloud, sunshine', 'Measured or modelled by Open-Meteo', 'Grid of about 5 km'],
  ['Pollution source locations', 'Real OpenStreetMap features', 'May not be operating; list is incomplete'],
  ['Disease from a photo', 'Measured: 6 of 70 field photos right', 'So the app names no disease'],
  ['Smoke and metal scores', 'Not measured in the field', 'Only on 18 scenarios we wrote, to show what each kind of evidence changes'],
  ['Likelihood ratios', 'Hand-set', 'To be checked against blind officer labels'],
  ['Soil or water metals', 'Only a lab test entered by the farmer', 'The app never claims a measurement'],
  ['Cost and time of one AI scan', 'Measured from API token counts and timings', 'See the accuracy page'],
]

const METALS = ['Cr', 'Pb', 'Cu', 'Zn', 'Ni', 'Cd'] as const
const cell = 'mono border-b border-[var(--line)] py-1 pr-2 text-right align-top'

export default function ResearchPage() {
  return (
    <div className="container-x grid max-w-3xl gap-6 py-8">
      <header className="grid gap-1">
        <h1 className="section-title">How it decides</h1>
        <p className="m-0 text-[15px]">Each step links to the code that does it. The numbers below are read from that code, so this page cannot drift from it.</p>
      </header>
      <ol className="m-0 grid list-none gap-3 p-0">
        {STEPS.map((s) => (
          <li key={s.title} className="card grid gap-1">
            <h2 className="m-0 text-[1.05rem] font-semibold">{s.title}</h2>
            <p className="m-0 text-[14px]">{s.text}</p>
            <a href={code(s.file)} rel="noreferrer" className="mono justify-self-start text-[12px]">{s.file}</a>
          </li>
        ))}
      </ol>
      <section className="card grid gap-4 sm:grid-cols-2" aria-label="Weights">
        <Table caption="Smoke or chemical (0 to 1)" rows={ABIOTIC_ROWS.map((r) => [r.label, r.shown])} />
        <Table caption="Heavy metal (points of 100)" rows={METAL_ROWS.map((r) => [r.label, r.shown])} />
        <Table caption="Disease (0 to 1)" rows={[...BIOTIC_ROWS.map((r): [string, number] => [r.label, r.shown]), ['Cap when smoke could mimic the disease', BIOTIC.mimicCap]]} />
        <Table caption="Second opinion priors (disease / chemical / metal)" rows={[['Priors', PRIORS.join(' / ')], ['Spores visible', LRS.signs.yes.join(' / ')], ['Sharp bleached edge', LRS.margin.sharp_bleached.join(' / ')], ['Full smoke exposure', LRS.plume.join(' / ')], ['Appeared suddenly', LRS.sudden.yes.join(' / ')], ['Still spreading', LRS.spreading.yes.join(' / ')]]} />
        <Table caption="Plot risk indicator (most points of 100)" rows={[['Smoke exposure', PLOT_RISK.weights.smoke], ['Water', PLOT_RISK.weights.water], ['Kilns and industry', PLOT_RISK.weights.sources], ['Soil', PLOT_RISK.weights.soil], ['Disease weather', PLOT_RISK.weights.weather], ['Field reports', PLOT_RISK.weights.reports]]} />
      </section>
      <p className="m-0 text-[13px] text-[var(--ink-3)]">A test (<a href={code('lib/engine/__tests__/research-drift.test.ts')} rel="noreferrer" className="mono">research-drift.test.ts</a>) runs the engine with each row above switched on alone and fails if the result differs from the number shown, or if the engine has a factor this page does not list.</p>
      <MetalCalculator />
      <section className="card overflow-x-auto" tabIndex={0} aria-label="Measured and not measured">
        <table className="w-full border-collapse text-[13px]">
          <caption className="pb-1 text-left font-semibold">Measured and not measured</caption>
          <thead><tr>{['Input or result', 'Status', 'Limit'].map((h) => <th key={h} scope="col" className="border-b border-[var(--line)] py-1 pr-2 text-left">{h}</th>)}</tr></thead>
          <tbody>{MEASURED.map((row) => <tr key={row[0]}>{row.map((c, i) => <td key={i} className="border-b border-[var(--line)] py-1 pr-2 align-top">{c}</td>)}</tr>)}</tbody>
        </table>
      </section>
      <section className="card overflow-x-auto" tabIndex={0} aria-label="Published soil measurements">
        <table className="w-full border-collapse text-[13px]">
          <caption className="pb-1 text-left">
            <span className="font-semibold">Metals others measured in soil near tanneries ({literature.unit})</span>
            <span className="block text-[12px]">Published averages, not our measurements, and no score uses them. An average can hide a very wide range between samples. They show why the app asks for a soil or water test there.</span>
          </caption>
          <thead><tr><th scope="col" className="border-b border-[var(--line)] py-1 pr-2 text-left">Site</th>{METALS.map((m) => <th key={m} scope="col" className="border-b border-[var(--line)] py-1 pr-2 text-right">{m}</th>)}</tr></thead>
          {literature.studies.map((study) => (
            <tbody key={study.id}>
              <tr><th scope="rowgroup" colSpan={METALS.length + 1} className="pt-2 text-left font-semibold"><a href={`https://doi.org/${study.doi}`} rel="noreferrer">{study.cite}</a></th></tr>
              {study.rows.map((row) => <tr key={row.site}><th scope="row" className="border-b border-[var(--line)] py-1 pr-2 text-left font-normal">{row.site}</th>{METALS.map((m) => <td key={m} className={cell}>{row[m] ?? '–'}</td>)}</tr>)}
            </tbody>
          ))}
          <tfoot><tr><th scope="row" className="py-1 pr-2 text-left font-semibold">{literature.limit.label}</th>{METALS.map((m) => <td key={m} className={cell}>{literature.limit[m]}</td>)}</tr></tfoot>
        </table>
      </section>
      <p className="m-0 text-[14px]"><Link href="/evaluate">See the accuracy we measured →</Link></p>
    </div>
  )
}
