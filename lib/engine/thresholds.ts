/**
 * Every tunable number in the engine lives here, with the reason for it.
 * These are engineering heuristics for a prototype: none is calibrated against
 * measured pollutant concentrations, and the UI must not present them as such.
 */
export const EXPOSURE = {
  /** Only the past 7 days of wind count. Forecasts never add to exposure. */
  windowHours: 168,
  /** Beyond this a single stack is assumed to have no noticeable effect on a field. */
  maxDistanceKm: 15,
  /** Cone half-width used when a source does not define its own. */
  defaultConeDeg: 45,
  /** Wind below this is treated as this speed, so calm hours cannot divide towards infinity. */
  minWindKmh: 2,
  /** Wind speed at which the dilution factor equals 1. Faster wind dilutes more. */
  referenceWindKmh: 10,
  /** Upper limit for the dilution factor in light wind. */
  maxDilutionFactor: 2,
  /** Alignment weight at the cone edge (1.0 on the centre line). */
  edgeAlignment: 0.5,
  /** Dose treated as "fully exposed" when normalising to 0..1 (about 40 h on the centre line, 1 km away). */
  saturationDose: 20,
  /**
   * Same scale for the OpenStreetMap sources, which are far denser. About the 90th percentile of a
   * winter week's dose over a grid of points across Dhaka, Gazipur, Savar and Narayanganj, so
   * full exposure means "among the most exposed tenth of the region", not a measured level.
   */
  osmSaturationDose: 400,
  /** The map shows at most this many of the strongest contributing sources. */
  maxMapSources: 25,
} as const

/** A named piece of evidence and what it added. These rows drive the "Why?" panel. */
export interface Contribution {
  key: string
  label: string
  points: number
}

export const ABIOTIC = {
  plume: 0.5, // scaled by exposure level; wind from a source is the strongest signal
  burnPattern: 0.25, // scaled by what the photo shows
  contaminatedCanal: 0.15,
  smokeSeen: 0.08,
  /** Smoke seen several days or daily counts a little more than once. Our own judgement. */
  smokeFrequency: { once: 0.08, several: 0.1, daily: 0.12 },
  smokeNear: 0.03, // source within 500 m
  waterOdour: 0.05,
  fishKill: 0.07,
  tipYellowing: 0.05,
  neighbourDrift: 0.1,
  waterColorChange: 0.07,
  neighbourSameProblem: 0.05,
  /** An officer or lab found smoke or chemical damage on this plot in the past 30 days. A person's finding, never the app's own score. */
  confirmedBefore: 0.1,
} as const

/** Points out of 100. */
export const METAL = {
  arsenic: { low: 5, medium: 12, high: 20 },
  contaminatedCanal: 15,
  lowPh: 8, // acidic soil makes metals more available to the plant
  lowPhBelow: 5.5,
  /** Per officer or lab finding of metal damage on this plot in 90 days. Never the app's own scores. */
  confirmedPerFinding: 10,
  confirmedMax: 30,
  waterColorChange: 10,
  fishKill: 7,
  arsenicReportedUnsafe: 15, // a farmer's report of a failed tubewell test; a lab result on file counts instead
  interveinalYellowing: 8,
  sourceRadiusKm: 10,
  tanneryOrDyeing: 15,
  otherSource: 7,
  severity: { moderate: 25, high: 50, critical: 75 },
  /** A lab result for the plot's irrigation water above / near the FAO limit (see waterTest.ts). */
  waterOverLimit: 40,
  waterNearLimit: 10,
} as const

export const BIOTIC = {
  visionWeight: 0.7, // the model alone can never give more than this
  strongWeather: { humidity: 85, wetDays: 5, bonus: 0.15 },
  mildWeather: { humidity: 75, wetDays: 3, bonus: 0.08 },
  wetDayMm: 1,
  mimicAbioticAbove: 0.3,
  mimicCap: 0.65,
  /**
   * Disease cases an officer confirmed (blind label) within 5 km in 30 days support a disease reading in the
   * photo (spec 6.5). Officer labels only: the app's own verdicts never count. Support, never a reason alone.
   */
  confirmedNearby: { perCase: 0.05, max: 0.15, km: 5, days: 30 },
} as const

export const FUSE = {
  abioticOverride: 0.6,
  plumeSuppressLevel: 0.35,
  minTopScore: 0.4,
  minMargin: 0.1,
  compoundSecond: 0.45,
} as const

/**
 * Weather rules of thumb for choosing a spraying hour, in line with common label advice (avoid wind
 * and rain), but our own numbers, not taken from a standard. A product label always overrides them,
 * and `reentryHours` is a minimum gap between sprays on one plot that we chose, not a legal interval.
 */
export const SPRAY = {
  maxWindKmh: 15,
  maxRain24hMm: 5,
  reentryHours: 72,
  horizonHours: 48,
  firstHour: 6, // local time; no night spraying advice
  lastHour: 17,
  driftRadiusKm: 0.5,
  driftHours: 6,
} as const

/**
 * Weather that favours two fungal diseases. A rule of thumb (long humid spells in the usual
 * temperature range for each), not a forecasting model, and not validated in Bangladesh.
 * Sheath blight: IRRI Rice Knowledge Bank gives 28-32 C and 85-100% canopy humidity, so 28-32 C is
 * from there. Blast: IRRI says only "cool temperature in the daytime" and gives no range, so
 * 17-28 C is our own estimate.
 */
export const DISEASE_WEATHER = {
  humidPercent: 90,
  hoursForFavourableDay: 8,
  bands: { blast: [17, 28], sheath_blight: [28, 32] },
} as const

/** How far and how long a shared water report is shown to other farmers. Channels carry water a few km. */
export const NEIGHBOURS = { waterKm: 3, waterDays: 7, fieldKm: 5, fieldDays: 14, fieldShown: 3 } as const

/**
 * Plot risk indicator: the most each factor can add, out of 100. Hand-set, not fitted to losses, so the
 * number ranks what to look at first; it is not a probability of damage.
 */
export const PLOT_RISK = {
  weights: { smoke: 30, water: 20, sources: 15, soil: 15, weather: 10, reports: 10 },
  sourceFullKm: 1,
  sourceZeroKm: 10,
  lowPh: 5.5,
  moderateAt: 25,
  highAt: 50,
} as const

/** A reading is refreshed after 2 h; past 3 h the screen says it may be out of date (spec section 8). */
export const WEATHER = { staleAfterHours: 3 } as const
