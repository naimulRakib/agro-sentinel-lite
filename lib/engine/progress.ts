/** How the evidence moved since the previous scan of the same plot. */
export const FOLLOW_UP = { windowDays: 14, noise: 0.1 } as const

export interface Scores {
  bioticScore: number
  abioticScore: number
  metalScore: number
}

const CAUSES = [['bioticScore', 'Disease'], ['abioticScore', 'Smoke or chemical'], ['metalScore', 'Heavy metal']] as const

/** Changes smaller than the noise level are reported as steady: two photos never score identically. */
export function compareScans(previous: Scores, current: Scores) {
  return CAUSES.map(([key, label]) => {
    const change = current[key] - previous[key]
    const trend: 'up' | 'down' | 'steady' = Math.abs(change) < FOLLOW_UP.noise ? 'steady' : change > 0 ? 'up' : 'down'
    return { label, from: Math.round(previous[key] * 100), to: Math.round(current[key] * 100), trend }
  })
}
