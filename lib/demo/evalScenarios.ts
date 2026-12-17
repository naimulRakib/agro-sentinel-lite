/**
 * Labelled scenarios for the ablation run (npm run ablation). Synthetic: the team wrote every photo
 * finding, weather week and survey answer by hand, and chose the true cause. They were written once,
 * before the first ablation run, and are not to be tuned afterwards to improve the numbers.
 *
 * What they can show: how each kind of evidence changes the app's answers. What they cannot show:
 * how accurate the app is in real fields. That needs officer-labelled scans (see /evaluate).
 */
import type { Evidence } from '../engine/pipeline'
import { base, field, kiln, photo, week } from './scenarios'

export type Cause = 'biotic' | 'abiotic' | 'heavy_metal'
export interface LabelledScenario { id: string; truth: Cause; synthetic: boolean; labelSource: string; evidence: Evidence }

const tannery = { id: 'eval-tannery', name: 'Illustrative tannery', type: 'tannery', lat: field.lat + 0.018, lng: field.lng, baseLoad: 1, coneDeg: 40 }
const dyeing = { id: 'eval-dyeing', name: 'Illustrative dyeing mill', type: 'dyeing', lat: field.lat, lng: field.lng + 0.03, baseLoad: 1, coneDeg: 40 }
const disease = (nameBn: string, confidence: number, canMimicPollution = false) => ({ nameBn, remedyBn: '', canMimicPollution, confidence })
const fungal = { signs_present: true, lesion_margin: 'defined_with_halo' as const, tip_or_margin_burn: false }
const burn = { signs_present: false, lesion_margin: 'sharp_bleached' as const, tip_or_margin_burn: true }

const humid = week(0, 8, 90, 4) // wind from the north, away from the kiln; humid and wet
const mild = week(0, 8, 75, 0)
const towardsField = week(180, 6, 70, 0) // south wind carries the kiln's smoke over the field
const S = (id: string, truth: Cause, evidence: Partial<Evidence>): LabelledScenario => ({
  id, truth, synthetic: true, labelSource: 'written by the team',
  evidence: { ...base, sources: [], weather: mild, photo: photo({}), ...evidence } as Evidence,
})

export const EVAL_SCENARIOS: LabelledScenario[] = [
  // Disease
  S('blast-humid', 'biotic', { sources: [kiln], weather: humid, photo: photo({ features: fungal, disease: disease('ব্লাস্ট রোগ', 0.86) }) }),
  S('brown-spot-humid', 'biotic', { weather: humid, photo: photo({ features: fungal, disease: disease('বাদামি দাগ রোগ', 0.7, true) }) }),
  S('blight-kiln-upwind', 'biotic', { sources: [kiln], weather: humid, photo: photo({ features: fungal, disease: disease('ব্যাকটেরিয়াজনিত পাতা পোড়া', 0.75) }) }),
  S('sheath-blight-nearby', 'biotic', { photo: photo({ features: fungal, disease: disease('খোল পোড়া রোগ', 0.65) }), confirmedDiseaseNearby: 2 }),
  S('mimic-humid-wind-away', 'biotic', { sources: [kiln], weather: humid, photo: photo({ burnPattern: 0.3, features: fungal, disease: disease('বাদামি দাগ রোগ', 0.6, true) }) }),
  S('weak-match-dry', 'biotic', { weather: week(0, 10, 55, 0), photo: photo({ disease: disease('ব্লাস্ট রোগ', 0.5) }) }),
  // Smoke or chemical
  S('kiln-burn', 'abiotic', { sources: [kiln], weather: towardsField, smokeSeen: true, neighbourSameProblem: true, photo: photo({ burnPattern: 0.9, features: burn }) }),
  S('drift-weak-match', 'abiotic', { neighbourDrift: true, photo: photo({ burnPattern: 0.6, features: burn, disease: disease('বাদামি দাগ রোগ', 0.5, true) }) }),
  S('canal-fish-kill', 'abiotic', { canalContaminated: true, waterColorChange: true, waterOdour: true, fishKill: true, photo: photo({ burnPattern: 0.3 }) }),
  S('kiln-mimic-disease', 'abiotic', { sources: [kiln], weather: towardsField, smokeFrequency: 'daily', photo: photo({ burnPattern: 0.4, features: burn, disease: disease('বাদামি দাগ রোগ', 0.6, true) }) }),
  S('smoke-tips', 'abiotic', { smokeSeen: true, smokeFrequency: 'several', smokeNear: true, yellowing: 'tips', photo: photo({ burnPattern: 0.5, features: burn }) }),
  S('confirmed-before-drift', 'abiotic', { confirmedChemical30d: 1, neighbourDrift: true, photo: photo({ burnPattern: 0.4 }) }),
  // Heavy metal
  S('tannery-lab-over', 'heavy_metal', { sources: [tannery], arsenicRisk: 'high', waterTest: 'over' }),
  S('arsenic-canal-acid', 'heavy_metal', { arsenicRisk: 'high', canalContaminated: true, soilPh: 5, yellowing: 'between_veins' }),
  S('confirmed-watch-told', 'heavy_metal', { confirmedMetal90d: 2, waterTest: 'watch', arsenicReportedUnsafe: true }),
  S('mills-weak-match', 'heavy_metal', { sources: [tannery, dyeing], canalContaminated: true, waterColorChange: true, photo: photo({ disease: disease('বাদামি দাগ রোগ', 0.45, true) }) }),
  S('lab-over-medium-zone', 'heavy_metal', { arsenicRisk: 'medium', waterTest: 'over' }),
  S('arsenic-told-veins-fish', 'heavy_metal', { arsenicRisk: 'high', arsenicReportedUnsafe: true, yellowing: 'between_veins', fishKill: true }),
]
