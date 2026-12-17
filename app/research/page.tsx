import Link from 'next/link'
import literature from '@/data/literature/heavy_metals_bd.json'
import { PLUME } from '@/lib/engine/plume'
import { LRS, PRIORS, UNCERTAIN } from '@/lib/engine/secondOpinion'
import { ABIOTIC, BIOTIC, FUSE, METAL, PLOT_RISK, SPRAY } from '@/lib/engine/thresholds'

export const metadata = { title: 'How it decides' }

const REPO = 'https://github.com/naimulRakib/agro-sentinel-lite/blob/main'
const code = (file: string) => `${REPO}/${file}`

const STEPS = [
  { title: '1. Photo', file: 'lib/vision/gemini.ts', text: 'Gemini looks at the leaf and returns only a fixed set of observations. The answer is checked against a schema; if it fails, the app continues with no photo evidence.' },
  { title: '2. Weather', file: 'lib/weather/openMeteo.ts', text: 'Hourly wind, rain, cloud and sunshine for the past 7 days, from Open-Meteo, for a location rounded to about 5 km.' },
  { title: '3. Smoke exposure', file: 'lib/engine/plume.ts', text: `A Gaussian plume for each mapped source, with hourly air stability. Only hours before the scan count. Index = 1 − exp(−dose ÷ ${PLUME.referenceHours} reference hours).` },
  { title: '4. Scores', file: 'lib/engine/pipeline.ts', text: 'Disease, smoke or chemical, and heavy metal are each scored by fixed rules from the photo, smoke, weather, water, soil, survey and history.' },
  { title: '5. Decision', file: 'lib/engine/fuse.ts', text: `Code, not the AI, decides. Smoke or chemical at ${FUSE.abioticOverride} or more blocks spraying. Below ${FUSE.minTopScore}, or within ${FUSE.minMargin} of another cause, the answer is "not sure".` },
  { title: '6. Second opinion', file: 'lib/engine/secondOpinion.ts', text: `Likelihood ratios shown beside the verdict, never changing it. "Uncertain" when the lead is under ${UNCERTAIN.minLead} or the top is not over ${UNCERTAIN.minTop}.` },
  { title: '7. Spray window', file: 'lib/engine/spraySafe.ts', text: `Wind under ${SPRAY.maxWindKmh} km/h, rain under ${SPRAY.maxRain24hMm} mm in 24 h, ${SPRAY.reentryHours} h since the last spray. Our own numbers, not a standard.` },
  { title: '8. Checking', file: 'lib/services/officer.ts', text: 'An agriculture officer labels shared scans without seeing the app’s answer first. The accuracy page counts the agreement.' },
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
  ['Smoke and metal scores', 'Not measured', 'No labelled data exists yet'],
  ['Likelihood ratios', 'Hand-set', 'To be checked against blind officer labels'],
  ['Soil or water metals', 'Only a lab test entered by the farmer', 'The app never claims a measurement'],
  ['Cost of one AI scan', 'Measured from API token counts', 'See the accuracy page'],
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
        <Table caption="Smoke or chemical (0 to 1)" rows={[
          ['Smoke exposure index ×', ABIOTIC.plume], ['Burn pattern in photo ×', ABIOTIC.burnPattern], ['Contaminated canal', ABIOTIC.contaminatedCanal],
          ['Smoke seen (once / several / daily)', `${ABIOTIC.smokeFrequency.once} / ${ABIOTIC.smokeFrequency.several} / ${ABIOTIC.smokeFrequency.daily}`],
          ['Neighbour sprayed', ABIOTIC.neighbourDrift], ['Water colour changed', ABIOTIC.waterColorChange], ['Water smells', ABIOTIC.waterOdour], ['Fish died', ABIOTIC.fishKill],
        ]} />
        <Table caption="Heavy metal (points of 100)" rows={[
          ['Water test above FAO limit', METAL.waterOverLimit], ['Contaminated canal', METAL.contaminatedCanal], ['Reported failed water test', METAL.arsenicReportedUnsafe],
          ['Officer or lab finding of metal here, each (max ' + METAL.confirmedMax + ')', METAL.confirmedPerFinding], ['Tannery or dyeing within ' + METAL.sourceRadiusKm + ' km', METAL.tanneryOrDyeing], ['Acidic soil', METAL.lowPh],
        ]} />
        <Table caption="Disease" rows={[['Photo model, at most ×', BIOTIC.visionWeight], ['Humid, wet week', BIOTIC.strongWeather.bonus], ['Milder week', BIOTIC.mildWeather.bonus], ['Cap when smoke could mimic it', BIOTIC.mimicCap]]} />
        <Table caption="Second opinion priors (disease / chemical / metal)" rows={[['Priors', PRIORS.join(' / ')], ['Spores visible', LRS.signs.yes.join(' / ')], ['Sharp bleached edge', LRS.margin.sharp_bleached.join(' / ')], ['Full smoke exposure', LRS.plume.join(' / ')], ['Appeared suddenly', LRS.sudden.yes.join(' / ')], ['Still spreading', LRS.spreading.yes.join(' / ')]]} />
        <Table caption="Plot risk indicator (most points of 100)" rows={[['Smoke exposure', PLOT_RISK.weights.smoke], ['Water', PLOT_RISK.weights.water], ['Kilns and industry', PLOT_RISK.weights.sources], ['Soil', PLOT_RISK.weights.soil], ['Disease weather', PLOT_RISK.weights.weather], ['Field reports', PLOT_RISK.weights.reports]]} />
      </section>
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
