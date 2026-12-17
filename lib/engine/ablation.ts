/**
 * Evidence ablation: the same cases judged with parts of the evidence taken away, to show what each
 * part changes. Pure; the run itself is scripts/ablation.ts.
 */
import type { Evidence } from './pipeline'

const noFarmEvidence: Partial<Evidence> = {
  canalContaminated: false, soilPh: null, arsenicRisk: null, neighbourSameProblem: false, smokeSeen: false,
  waterColorChange: false, neighbourDrift: false, confirmedChemical30d: 0, confirmedMetal90d: 0, waterTest: null,
  smokeFrequency: null, smokeNear: false, waterOdour: false, fishKill: false, arsenicReportedUnsafe: false,
  yellowing: null, suddenOnset: null, spreading: null, confirmedDiseaseNearby: 0,
}
/** Wind kept, humidity and rain removed, so the disease score gets no weather support. */
const windOnly = (e: Evidence) => e.weather.map((h) => ({ ...h, humidity: 0, precipitationMm: 0 }))
/** Sources kept (the metal score uses their type and distance) but emitting nothing. */
const silent = (e: Evidence) => e.sources.map((s) => ({ ...s, baseLoad: 0 }))

export const VARIANTS: { id: string; label: string; apply: (e: Evidence) => Evidence }[] = [
  { id: 'photo', label: 'Photo only', apply: (e) => ({ ...e, ...noFarmEvidence, sources: [], weather: [] }) },
  { id: 'photo_plume', label: 'Photo + mapped sources and wind', apply: (e) => ({ ...e, ...noFarmEvidence, weather: windOnly(e) }) },
  { id: 'photo_weather', label: 'Photo + weather', apply: (e) => ({ ...e, ...noFarmEvidence, sources: [] }) },
  { id: 'full', label: 'Everything', apply: (e) => e },
  { id: 'full_minus_plume', label: 'Everything except the plume', apply: (e) => ({ ...e, sources: silent(e) }) },
  {
    id: 'full_minus_metal', label: 'Everything except metal evidence',
    apply: (e) => ({ ...e, arsenicRisk: null, waterTest: null, confirmedMetal90d: 0, arsenicReportedUnsafe: false, soilPh: null, yellowing: e.yellowing === 'between_veins' ? null : e.yellowing }),
  },
]
