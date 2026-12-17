/**
 * The weights shown on /research. Each row says which input switches it on, and
 * lib/engine/__tests__/research-drift.test.ts runs the engine with exactly that input: if the page and
 * the engine ever disagree, or the engine gains a factor the page does not list, the test fails.
 */
import { scoreBiotic, type BioticInput } from '../engine/biotic'
import { scoreMetal, type MetalInput } from '../engine/metal'
import { scoreAbiotic, type AbioticInput } from '../engine/signals'
import { ABIOTIC, BIOTIC, METAL } from '../engine/thresholds'

export interface WeightRow<I> { key: string; label: string; shown: number; input: Partial<I> }

export const ABIOTIC_BASE: AbioticInput = { plumeLevel: 0, burnPattern: 0, canalContaminated: false, smokeSeen: false, neighbourDrift: false, waterColorChange: false, neighbourSameProblem: false, confirmedChemical30d: 0 }
export const METAL_BASE: MetalInput = { arsenicRisk: null, canalContaminated: false, soilPh: null, confirmedMetal90d: 0, waterColorChange: false, nearbySources: [] }
export const BIOTIC_BASE: BioticInput = { visionConfidence: 0, canMimicPollution: false, meanHumidity: null, wetDays: null, abioticScore: 0 }

/** Smoke or chemical, 0 to 1. */
export const ABIOTIC_ROWS: WeightRow<AbioticInput>[] = [
  { key: 'plume', label: 'Smoke exposure index 1 (scaled down for less)', shown: ABIOTIC.plume, input: { plumeLevel: 1 } },
  { key: 'burn', label: 'Full burn pattern in the photo (scaled)', shown: ABIOTIC.burnPattern, input: { burnPattern: 1 } },
  { key: 'canal', label: 'Contaminated canal', shown: ABIOTIC.contaminatedCanal, input: { canalContaminated: true } },
  { key: 'smoke', label: 'Smoke seen daily (once: ' + ABIOTIC.smokeFrequency.once + ')', shown: ABIOTIC.smokeFrequency.daily, input: { smokeSeen: true, smokeFrequency: 'daily' } },
  { key: 'smokeNear', label: 'Smoke source within 500 m', shown: ABIOTIC.smokeNear, input: { smokeSeen: true, smokeNear: true } },
  { key: 'drift', label: 'Neighbour sprayed within 500 m, 6 h', shown: ABIOTIC.neighbourDrift, input: { neighbourDrift: true } },
  { key: 'water', label: 'Water colour changed', shown: ABIOTIC.waterColorChange, input: { waterColorChange: true } },
  { key: 'odour', label: 'Water smells', shown: ABIOTIC.waterOdour, input: { waterOdour: true } },
  { key: 'fish', label: 'Fish died', shown: ABIOTIC.fishKill, input: { fishKill: true } },
  { key: 'tips', label: 'Leaf tips yellowing', shown: ABIOTIC.tipYellowing, input: { tipYellowing: true } },
  { key: 'neighbour', label: 'Neighbours have the same damage', shown: ABIOTIC.neighbourSameProblem, input: { neighbourSameProblem: true } },
  { key: 'confirmed', label: 'Officer or lab found it here in 30 days', shown: ABIOTIC.confirmedBefore, input: { confirmedChemical30d: 1 } },
]

/** Heavy metal, points of 100. */
export const METAL_ROWS: WeightRow<MetalInput>[] = [
  { key: 'lab', label: 'Lab: water above the FAO limit (near it: ' + METAL.waterNearLimit + ')', shown: METAL.waterOverLimit, input: { waterTest: 'over' } },
  { key: 'zone', label: 'District arsenic high (medium ' + METAL.arsenic.medium + ', low ' + METAL.arsenic.low + ')', shown: METAL.arsenic.high, input: { arsenicRisk: 'high' } },
  { key: 'canal', label: 'Contaminated canal', shown: METAL.contaminatedCanal, input: { canalContaminated: true } },
  { key: 'told', label: 'Farmer reports a failed arsenic test', shown: METAL.arsenicReportedUnsafe, input: { arsenicReportedUnsafe: true } },
  { key: 'industry', label: 'Tannery or dyeing within ' + METAL.sourceRadiusKm + ' km (other industry ' + METAL.otherSource + ')', shown: METAL.tanneryOrDyeing, input: { nearbySources: [{ type: 'tannery', distanceKm: 3 }] } },
  { key: 'confirmed', label: 'Officer or lab finding here, each (max ' + METAL.confirmedMax + ')', shown: METAL.confirmedPerFinding, input: { confirmedMetal90d: 1 } },
  { key: 'water', label: 'Water colour changed', shown: METAL.waterColorChange, input: { waterColorChange: true } },
  { key: 'ph', label: 'Acidic soil, pH under ' + METAL.lowPhBelow, shown: METAL.lowPh, input: { soilPh: METAL.lowPhBelow - 0.5 } },
  { key: 'veins', label: 'Yellowing between the veins', shown: METAL.interveinalYellowing, input: { interveinalYellowing: true } },
  { key: 'fish', label: 'Fish died nearby', shown: METAL.fishKill, input: { fishKill: true } },
]

/** Disease, 0 to 1. The photo row is the most it can give; the others only add to a photo reading. */
export const BIOTIC_ROWS: WeightRow<BioticInput>[] = [
  { key: 'vision', label: 'Photo model, at most', shown: BIOTIC.visionWeight, input: { visionConfidence: 1 } },
  { key: 'weather', label: 'Humid, wet week (milder week ' + BIOTIC.mildWeather.bonus + ')', shown: BIOTIC.strongWeather.bonus, input: { visionConfidence: 1, meanHumidity: 90, wetDays: 6 } },
  { key: 'nearby', label: 'Officer-confirmed disease within ' + BIOTIC.confirmedNearby.km + ' km, each (max ' + BIOTIC.confirmedNearby.max + ')', shown: BIOTIC.confirmedNearby.perCase, input: { visionConfidence: 1, confirmedNearby: 1 } },
]

/** What one row adds when the engine runs: the change against the same input without it. */
export const engineAdds = {
  abiotic: (row: WeightRow<AbioticInput>) => scoreAbiotic({ ...ABIOTIC_BASE, ...row.input }).contributions.find((c) => c.key === row.key)?.points ?? 0,
  metal: (row: WeightRow<MetalInput>) => Math.round((scoreMetal({ ...METAL_BASE, ...row.input }).contributions.find((c) => c.key === row.key)?.points ?? 0) * 100),
  biotic: (row: WeightRow<BioticInput>) => scoreBiotic({ ...BIOTIC_BASE, ...row.input }).contributions.find((c) => c.key === row.key)?.points ?? 0,
}
