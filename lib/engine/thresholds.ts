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
} as const
