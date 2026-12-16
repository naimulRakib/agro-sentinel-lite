/**
 * Steady-state Gaussian plume for a ground-level receptor, with full ground reflection:
 *
 *   C(x, y, 0) = Q / (π σy σz u) · exp(−y² / 2σy²) · exp(−H² / 2σz²)
 *
 * Stability class from the Pasquill–Turner scheme (wind, daytime sunshine, night cloud), dispersion
 * widths σy, σz from the Briggs (1973) open-country fits. Q is relative (1 per unit of baseLoad), so the
 * result is a relative exposure, not a concentration in µg/m³.
 * References: D. B. Turner, Workbook of Atmospheric Dispersion Estimates (EPA, 1970);
 * G. A. Briggs (1973) as tabulated in Seinfeld & Pandis, Atmospheric Chemistry and Physics.
 */
export type StabilityClass = 'A' | 'B' | 'C' | 'D' | 'E' | 'F'

export interface StabilityInput {
  windMs: number
  /** Global horizontal shortwave radiation, W/m². Missing → neutral class D is assumed. */
  shortwaveWm2?: number | null
  /** Total cloud cover, %. */
  cloudPct?: number | null
}

/** Rows: wind bands < 2, 2–3, 3–5, 5–6, > 6 m/s. Columns: day strong, moderate, slight, night cloudy (≥ 50 %), night clear. */
const TABLE: StabilityClass[][][] = [
  [['A'], ['A', 'B'], ['B'], ['E'], ['F']],
  [['A', 'B'], ['B'], ['C'], ['E'], ['F']],
  [['B'], ['B', 'C'], ['C'], ['D'], ['E']],
  [['C'], ['C', 'D'], ['D'], ['D'], ['D']],
  [['C'], ['D'], ['D'], ['D'], ['D']],
]

/** One class, or two to be averaged (e.g. A–B). `assumed` is true when sunshine data was missing. */
export function stabilityClass(i: StabilityInput): { classes: StabilityClass[]; assumed: boolean } {
  if (i.shortwaveWm2 == null) return { classes: ['D'], assumed: true }
  if (i.cloudPct != null && i.cloudPct >= 90) return { classes: ['D'], assumed: false } // overcast, day or night
  const row = i.windMs < 2 ? 0 : i.windMs < 3 ? 1 : i.windMs < 5 ? 2 : i.windMs < 6 ? 3 : 4
  const day = i.shortwaveWm2 > 10
  const col = day
    ? i.shortwaveWm2 > 600 ? 0 : i.shortwaveWm2 >= 300 ? 1 : 2
    : (i.cloudPct ?? 0) >= 50 ? 3 : 4
  return { classes: TABLE[row][col], assumed: false }
}

/** Briggs (1973) open-country σy, σz in metres for downwind distance x in metres. */
export function briggsSigma(cls: StabilityClass, x: number): { sy: number; sz: number } {
  const r = Math.sqrt(1 + 0.0001 * x)
  switch (cls) {
    case 'A': return { sy: (0.22 * x) / r, sz: 0.2 * x }
    case 'B': return { sy: (0.16 * x) / r, sz: 0.12 * x }
    case 'C': return { sy: (0.11 * x) / r, sz: (0.08 * x) / Math.sqrt(1 + 0.0002 * x) }
    case 'D': return { sy: (0.08 * x) / r, sz: (0.06 * x) / Math.sqrt(1 + 0.0015 * x) }
    case 'E': return { sy: (0.06 * x) / r, sz: (0.03 * x) / (1 + 0.0003 * x) }
    case 'F': return { sy: (0.04 * x) / r, sz: (0.016 * x) / (1 + 0.0003 * x) }
  }
}

export const PLUME = {
  /** Calm hours are treated as this wind speed (m/s), so they cannot divide towards infinity. */
  minWindMs: 1,
  /** σ is not evaluated closer than this; a plot right next to a stack is outside what the model describes. */
  minDistanceM: 100,
  /** Air from a source further than one hour's travel is from a different hour's wind, so it is not counted. */
  maxTravelSeconds: 3600,
  /** An hour counts as "exposed" at or above this share of the reference hour. */
  exposedShare: 0.01,
  /** Reference dose: 24 reference hours. Exposure index E = 1 − exp(−dose / referenceHours). */
  referenceHours: 24,
}

/** Ground-level relative concentration for one hour. x, y in metres (x downwind, y crosswind). */
export function gaussianConcentration(x: number, y: number, windMs: number, classes: StabilityClass[], stackHeightM = 0): number {
  if (x <= 0) return 0
  const u = Math.max(PLUME.minWindMs, windMs)
  const xm = Math.max(PLUME.minDistanceM, x)
  const sigmas = classes.map((c) => briggsSigma(c, xm))
  const sy = sigmas.reduce((a, s) => a + s.sy, 0) / sigmas.length
  const sz = sigmas.reduce((a, s) => a + s.sz, 0) / sigmas.length
  return (1 / (Math.PI * sy * sz * u)) * Math.exp(-(y * y) / (2 * sy * sy)) * Math.exp(-(stackHeightM * stackHeightM) / (2 * sz * sz))
}

/** C at 1 km straight downwind, 2 m/s, neutral (D), ground release. Hourly doses are expressed in these units. */
export const REFERENCE_HOURLY = gaussianConcentration(1000, 0, 2, ['D'])

/** Exposure index 0..1 from a dose in reference hours. */
export const exposureIndex = (dose: number) => 1 - Math.exp(-dose / PLUME.referenceHours)
