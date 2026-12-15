/**
 * The photo model records what it sees before naming a disease. If the name contradicts its own
 * observation, the name is dropped and the engine abstains on the disease.
 */
export interface Observation {
  lesion_shape?: string
  lesions_start?: string
}

const REQUIRED: Record<string, (o: Observation) => boolean> = {
  blast: (o) => !o.lesion_shape || o.lesion_shape === 'pointed_spindle',
  brown_spot: (o) => !o.lesion_shape || o.lesion_shape === 'round_oval',
  bacterial_blight: (o) => !o.lesions_start || o.lesions_start === 'tip_or_edge' || o.lesions_start === 'both',
  bacterial_streak: (o) => !o.lesion_shape || o.lesion_shape === 'fine_streaks',
}

/** The most confident candidate, or undefined if it contradicts the observation. */
export function consistentCandidate<T extends { disease_id: string; confidence: number }>(candidates: T[], seen: Observation): T | undefined {
  const best = [...candidates].sort((a, b) => b.confidence - a.confidence)[0]
  if (!best) return undefined
  return (REQUIRED[best.disease_id]?.(seen) ?? true) ? best : undefined
}
