/**
 * Irrigation-water results against FAO's recommended maximum concentrations of trace elements
 * (FAO Irrigation and Drainage Paper 29, Table 21, mg/L). These are long-term limits that protect
 * soil and crops, stated by FAO as conservative. They are not drinking-water standards and say
 * nothing about soil or grain, for which this app has no verified limit.
 * https://www.fao.org/4/t0234e/T0234E06.htm
 */
export const WATER_LIMITS_MG_L = { arsenic: 0.1, cadmium: 0.01, chromium: 0.1, lead: 5 } as const

/** FAO's remark that arsenic toxicity to rice can occur below 0.05 mg/L, so rice gets an early warning. */
export const ARSENIC_RICE_WATCH_MG_L = 0.05

export type Metal = keyof typeof WATER_LIMITS_MG_L
export type Status = 'ok' | 'watch' | 'over'
export type WaterResult = Partial<Record<Metal, number | null>>

export const METALS = Object.keys(WATER_LIMITS_MG_L) as Metal[]

export function assessWater(r: WaterResult): { overall: Status | null; metals: { metal: Metal; value: number; limit: number; status: Status }[] } {
  const metals = METALS.flatMap((metal) => {
    const value = r[metal]
    if (value == null) return []
    const limit = WATER_LIMITS_MG_L[metal]
    const status: Status = value > limit ? 'over' : metal === 'arsenic' && value > ARSENIC_RICE_WATCH_MG_L ? 'watch' : 'ok'
    return [{ metal, value, limit, status }]
  })
  const overall = !metals.length ? null : metals.some((m) => m.status === 'over') ? 'over' : metals.some((m) => m.status === 'watch') ? 'watch' : 'ok'
  return { overall, metals }
}
