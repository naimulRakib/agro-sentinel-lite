import { ABIOTIC, type Contribution } from './thresholds'

export interface AbioticInput {
  plumeLevel: number
  burnPattern: number // 0..1 from the photo
  canalContaminated: boolean
  smokeSeen: boolean
  neighbourDrift: boolean
  waterColorChange: boolean
  neighbourSameProblem: boolean
  confirmedChemical30d: number
  smokeFrequency?: 'once' | 'several' | 'daily' | null
  smokeNear?: boolean
  waterOdour?: boolean
  fishKill?: boolean
  tipYellowing?: boolean
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/** Evidence for smoke or chemical injury, 0..1. No AI decides anything here. */
export function scoreAbiotic(i: AbioticInput) {
  const rows: Contribution[] = [
    { key: 'plume', label: 'Wind carried smoke from nearby sources', points: clamp01(i.plumeLevel) * ABIOTIC.plume },
    { key: 'burn', label: 'Burn pattern visible in the photo', points: clamp01(i.burnPattern) * ABIOTIC.burnPattern },
    { key: 'canal', label: 'Irrigation canal marked contaminated', points: i.canalContaminated ? ABIOTIC.contaminatedCanal : 0 },
    { key: 'smoke', label: 'Smoke seen this week', points: i.smokeSeen ? (i.smokeFrequency ? ABIOTIC.smokeFrequency[i.smokeFrequency] : ABIOTIC.smokeSeen) : 0 },
    { key: 'smokeNear', label: 'Smoke source within 500 m', points: i.smokeSeen && i.smokeNear ? ABIOTIC.smokeNear : 0 },
    { key: 'odour', label: 'Irrigation water smells of chemicals or sewage', points: i.waterOdour ? ABIOTIC.waterOdour : 0 },
    { key: 'fish', label: 'Fish died nearby', points: i.fishKill ? ABIOTIC.fishKill : 0 },
    { key: 'tips', label: 'Leaf tips yellowing or burning', points: i.tipYellowing ? ABIOTIC.tipYellowing : 0 },
    { key: 'drift', label: 'Spraying within 500 m in the last 6 hours', points: i.neighbourDrift ? ABIOTIC.neighbourDrift : 0 },
    { key: 'water', label: 'Water colour changed', points: i.waterColorChange ? ABIOTIC.waterColorChange : 0 },
    { key: 'neighbour', label: 'Neighbours report the same damage', points: i.neighbourSameProblem ? ABIOTIC.neighbourSameProblem : 0 },
    { key: 'confirmed', label: 'Smoke or chemical damage confirmed here before', points: i.confirmedChemical30d > 0 ? ABIOTIC.confirmedBefore : 0 },
  ]
  const contributions = rows.filter((r) => r.points > 0).sort((a, b) => b.points - a.points)
  return { score: clamp01(contributions.reduce((s, r) => s + r.points, 0)), contributions }
}
