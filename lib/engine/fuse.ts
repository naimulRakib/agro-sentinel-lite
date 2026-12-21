import { FUSE, type Contribution } from './thresholds'
import type { Severity } from './metal'

export type Cause = 'biotic' | 'abiotic' | 'heavy_metal'

export interface FuseInput {
  image: { isRiceLeaf: boolean | null; usable: boolean }
  biotic: { score: number; contributions: Contribution[] }
  abiotic: { score: number; contributions: Contribution[] }
  metal: { score: number; severity: Severity; contributions: Contribution[] }
  plumeLevel: number
  visionConfidence: number
}

// No disease is ever named: photo naming scored 6 of 70 on field photos (data/evaluation.json).
const NAME_BN = { biotic: 'রোগের লক্ষণ (নাম নিশ্চিত নয়)', abiotic: 'ধোঁয়া বা রাসায়নিকের ক্ষতি (সম্ভাব্য)', heavy_metal: 'ভারী ধাতুর চাপ (সম্ভাব্য)' }
const REMEDY_BN = {
  biotic: 'রোগের মতো লক্ষণ আছে। কোন রোগ তা নিশ্চিত না হয়ে ওষুধ দেবেন না। আক্রান্ত পাতা উপজেলা কৃষি কর্মকর্তাকে দেখান।',
  abiotic: 'ছত্রাকনাশক বা কীটনাশক দেবেন না। পরিষ্কার পানিতে সেচ দিন, ধোঁয়ার তারিখ লিখে রাখুন এবং কৃষি কর্মকর্তাকে জানান।',
  heavy_metal: 'পরের চাষের আগে মাটি ও সেচের পানি পরীক্ষা করান। ততদিন সন্দেহজনক নালার পানি ব্যবহার কমান।',
  unknown: 'দিনের আলোতে একটি পাতার পরিষ্কার ছবি আবার তুলুন। সমস্যা বাড়লে উপজেলা কৃষি কর্মকর্তার কাছে যান।',
}

/**
 * The final decision. Fixed rules applied to the three evidence scores: the
 * photo model supplies one input and cannot override anything below.
 */
export function fuse(i: FuseInput) {
  const overrides: string[] = []
  const scores: Record<Cause, number> = { biotic: i.biotic.score, abiotic: i.abiotic.score, heavy_metal: i.metal.score }

  // Spray blocking is decided first and holds even when the diagnosis is "not sure".
  if (i.abiotic.score >= FUSE.abioticOverride) overrides.push('Strong smoke or chemical evidence: spraying blocked')
  if (i.metal.severity === 'high' || i.metal.severity === 'critical') overrides.push(`Heavy-metal risk ${i.metal.severity}: spraying blocked`)
  if (i.plumeLevel >= FUSE.plumeSuppressLevel) overrides.push('Field was downwind of a pollution source: spraying blocked')
  const spraySuppressed = overrides.length > 0

  const ranked = (Object.keys(scores) as Cause[]).sort((a, b) => scores[b] - scores[a])
  const [top, second] = ranked

  let primary: Cause | 'unknown' = top
  let abstainReason: string | null = null
  if (i.image.isRiceLeaf === null) abstainReason = 'The photo could not be analysed'
  else if (!i.image.isRiceLeaf) abstainReason = 'This does not look like a rice leaf'
  else if (!i.image.usable) abstainReason = 'The photo is too unclear'
  else if (i.abiotic.score >= FUSE.abioticOverride) primary = 'abiotic'
  else if (scores[top] < FUSE.minTopScore) abstainReason = 'No cause has enough evidence'
  else if (scores[top] - scores[second] < FUSE.minMargin) abstainReason = 'Two causes are too close to separate'
  if (abstainReason) primary = 'unknown'

  // A visible disease is never relabelled as metal damage: with high metal risk both are reported (spec R2).
  const metalHigh = i.metal.severity === 'high' || i.metal.severity === 'critical'
  const compound = primary === 'biotic' && metalHigh
  if (compound) overrides.push('Disease signs and high metal risk: reported together')
  const secondary = primary === 'unknown' ? null
    : compound ? 'heavy_metal'
    : (ranked.find((c) => c !== primary && scores[c] >= FUSE.compoundSecond) ?? null)
  const pct = (n: number) => Math.round(n * 100)

  return {
    primary_cause: primary,
    secondary_cause: secondary,
    abstain_reason: abstainReason,
    final_diagnosis: primary === 'unknown' ? 'নিশ্চিত নই' : NAME_BN[primary],
    // Only the photo model reports a confidence, so it is shown only for disease.
    confidence: primary === 'biotic' ? i.visionConfidence : undefined,
    spray_suppressed: spraySuppressed,
    remedy_bn: REMEDY_BN[primary],
    detection_scores: {
      biotic: { percentage: pct(scores.biotic) },
      abiotic: { percentage: pct(scores.abiotic) },
      // Always reported, whichever cause is primary: a photo cannot show heavy metals, so this is a
      // standing warning-sign count, never a soil measurement (lib/engine/metal.ts).
      heavy_metal: { percentage: pct(scores.heavy_metal), severity: i.metal.severity },
    },
    trace: { biotic: i.biotic.contributions, abiotic: i.abiotic.contributions, heavy_metal: i.metal.contributions, overrides },
  }
}

export type Verdict = ReturnType<typeof fuse>
