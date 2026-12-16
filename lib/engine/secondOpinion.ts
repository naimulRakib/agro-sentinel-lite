/**
 * A second opinion by evidence odds (naive Bayes over likelihood ratios):
 *
 *   log P(c | e) ∝ log P(c) + Σ_k log LR_k(c),   c ∈ { disease, chemical, metal }
 *
 * The likelihood ratios are hand-set expert judgements, not fitted to data. So this is shown beside the
 * verdict and never changes it, until it has been checked against blind officer labels.
 * Missing evidence contributes nothing (LR = 1).
 */
export type OddsCause = 'disease' | 'chemical' | 'metal'
export const CAUSES: OddsCause[] = ['disease', 'chemical', 'metal']
type LR = [number, number, number] // disease, chemical, metal

export const PRIORS: LR = [0.5, 0.3, 0.2]

/** What the photo model reports seeing, before any diagnosis. All optional. */
export interface PhotoFeatures {
  signs_present?: boolean // spores, ooze, insects or mycelium visible
  lesion_margin?: 'defined_with_halo' | 'defined_no_halo' | 'sharp_bleached' | 'diffuse'
  tip_or_margin_burn?: boolean
  interveinal_chlorosis?: boolean
  multi_species_damage_visible?: boolean
}

export interface OddsInput {
  features: PhotoFeatures | null
  /** Smoke exposure index 0..1 from the plume model. */
  exposure: number
  meanHumidity: number | null
  wetDays: number | null
  /** Latest lab result for the plot's irrigation water. */
  waterTest: 'ok' | 'watch' | 'over' | null
  arsenicRisk: 'low' | 'medium' | 'high' | null
  canalContaminated: boolean
  /** The farmer's own answers, when given: did it appear within a day or two, and is it spreading? */
  suddenOnset?: boolean | null
  spreading?: boolean | null
}

export const LRS = {
  signs: { yes: [6, 0.3, 0.3], no: [0.6, 1.2, 1.2] } as Record<string, LR>,
  margin: { defined_with_halo: [3, 0.5, 0.6], defined_no_halo: [1.8, 0.8, 0.7], sharp_bleached: [0.5, 3, 0.8], diffuse: [0.7, 0.8, 2.5] } as Record<string, LR>,
  tipBurn: { yes: [0.7, 2.5, 1.1], no: [1.1, 0.8, 1] } as Record<string, LR>,
  interveinal: { yes: [0.7, 0.9, 2.5], no: [1, 1, 0.8] } as Record<string, LR>,
  multiSpecies: { yes: [0.3, 3, 1.8], no: [1.4, 0.7, 0.9] } as Record<string, LR>,
  /** Raised to the power of the exposure index, so no smoke means no effect. */
  plume: [0.6, 6, 1.3] as LR,
  humidWeek: [2, 0.9, 1] as LR, // humidity > 85 % and ≥ 3 wet days
  waterTest: { over: [0.8, 1, 5], watch: [0.9, 1, 2.5] } as Record<string, LR>,
  zone: { high: [1, 1, 2], medium: [1, 1, 1.4] } as Record<string, LR>,
  effluent: [0.9, 1.3, 2] as LR,
  sudden: { yes: [0.6, 2.5, 0.4], no: [1.2, 0.6, 1.4] } as Record<string, LR>,
  spreading: { yes: [3, 0.4, 0.8], no: [0.5, 1.6, 1.2] } as Record<string, LR>,
}

export const UNCERTAIN = { minLead: 0.2, minTop: 0.5 }

export interface Driver { label: string; favours: OddsCause; strength: number }
export interface SecondOpinion {
  posterior: Record<OddsCause, number>
  decision: OddsCause | 'uncertain'
  channels: number
  drivers: Driver[]
  confirm: string
}

const CONFIRM: Record<OddsCause | 'uncertain', string> = {
  disease: 'Look at the lesions with a hand lens for spores or bacterial ooze before any treatment.',
  chemical: 'Check weeds and other plants on the side facing the smoke source: if they are scorched too, it is smoke or chemical damage.',
  metal: 'Have the irrigation water and soil tested by a laboratory.',
  uncertain: 'Do not spray. Photograph the same leaves again in 3 days and see whether the damage spreads.',
}

export function secondOpinion(i: OddsInput): SecondOpinion {
  const logp = PRIORS.map(Math.log)
  const used: { label: string; lr: LR }[] = []
  const add = (label: string, lr: LR | undefined) => {
    if (!lr) return
    lr.forEach((v, k) => (logp[k] += Math.log(v)))
    used.push({ label, lr })
  }
  const yn = (v: boolean | undefined) => (v === undefined ? undefined : v ? 'yes' : 'no')

  const f = i.features
  if (f) {
    const s = yn(f.signs_present); if (s) add(s === 'yes' ? 'Spores, ooze or insects visible' : 'No spores, ooze or insects visible', LRS.signs[s])
    if (f.lesion_margin) add(`Lesion edge: ${f.lesion_margin.replaceAll('_', ' ')}`, LRS.margin[f.lesion_margin])
    const t = yn(f.tip_or_margin_burn); if (t) add(t === 'yes' ? 'Tips or edges burnt' : 'Tips and edges not burnt', LRS.tipBurn[t])
    const c = yn(f.interveinal_chlorosis); if (c) add(c === 'yes' ? 'Yellowing between the veins' : 'No yellowing between the veins', LRS.interveinal[c])
    const m = yn(f.multi_species_damage_visible); if (m) add(m === 'yes' ? 'Other plants damaged too' : 'Only the rice is damaged', LRS.multiSpecies[m])
  }
  if (i.exposure > 0) add(`Smoke exposure index ${Math.round(i.exposure * 100)} of 100`, LRS.plume.map((v) => v ** i.exposure) as LR)
  if (i.meanHumidity !== null && i.wetDays !== null && i.meanHumidity > 85 && i.wetDays >= 3) add('Humid, wet week', LRS.humidWeek)
  if (i.waterTest === 'over' || i.waterTest === 'watch') add(i.waterTest === 'over' ? 'Water test above the limit' : 'Water test near the limit', LRS.waterTest[i.waterTest])
  if (i.arsenicRisk === 'high' || i.arsenicRisk === 'medium') add(`Area arsenic risk ${i.arsenicRisk}`, LRS.zone[i.arsenicRisk])
  if (i.canalContaminated) add('Irrigates from a contaminated canal', LRS.effluent)
  const sudden = yn(i.suddenOnset ?? undefined); if (sudden) add(sudden === 'yes' ? 'Appeared within a day or two' : 'Came on slowly', LRS.sudden[sudden])
  const spread = yn(i.spreading ?? undefined); if (spread) add(spread === 'yes' ? 'Still spreading' : 'Not spreading', LRS.spreading[spread])

  const max = Math.max(...logp)
  const raw = logp.map((v) => Math.exp(v - max))
  const total = raw.reduce((a, b) => a + b, 0)
  const p = raw.map((v) => v / total)
  const order = [0, 1, 2].sort((a, b) => p[b] - p[a])
  const [top, second] = order
  const decision = used.length === 0 || p[top] - p[second] < UNCERTAIN.minLead || p[top] <= UNCERTAIN.minTop ? 'uncertain' : CAUSES[top]

  // A driver's strength: how much it moved the odds of the cause it favours most, against the other two.
  const drivers = used
    .map(({ label, lr }) => {
      const k = [0, 1, 2].sort((a, b) => lr[b] - lr[a])[0]
      const others = lr.filter((_, j) => j !== k)
      return { label, favours: CAUSES[k], strength: Math.log(lr[k]) - Math.log(Math.max(...others)) }
    })
    .filter((d) => d.strength > 0.05)
    .sort((a, b) => b.strength - a.strength)
    .slice(0, 4)

  return {
    posterior: { disease: p[0], chemical: p[1], metal: p[2] },
    decision,
    channels: used.length,
    drivers,
    confirm: CONFIRM[decision],
  }
}
