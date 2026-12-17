import { z } from 'zod'

export const CATEGORIES = ['crop_health', 'pest_disease', 'water', 'soil', 'smoke_air', 'flood_drought', 'other'] as const
export type Category = (typeof CATEGORIES)[number]
export const CATEGORY_NAME: Record<Category, [en: string, bn: string]> = {
  crop_health: ['Crop health', 'ফসলের অবস্থা'],
  pest_disease: ['Pest or disease', 'পোকা বা রোগ'],
  water: ['Water', 'পানি'],
  soil: ['Soil', 'মাটি'],
  smoke_air: ['Smoke or air', 'ধোঁয়া বা বাতাস'],
  flood_drought: ['Flood or drought', 'বন্যা বা খরা'],
  other: ['Other', 'অন্যান্য'],
}
export const SEVERITY_NAME: [en: string, bn: string][] = [['Low', 'কম'], ['Medium', 'মাঝারি'], ['High', 'বেশি']]

/** Who may file an observation, and who may approve one. */
export const canReport = (role: string) => role === 'field' || role === 'officer' || role === 'admin'

export const fieldReportSchema = z.object({
  clientId: z.string().min(8).max(64),
  category: z.enum(CATEGORIES),
  severity: z.coerce.number().int().min(1).max(3),
  note: z.string().trim().max(500).default(''),
  // Inside Bangladesh.
  lat: z.coerce.number().min(20.5).max(26.7),
  lng: z.coerce.number().min(88).max(92.7),
  accuracyM: z.preprocess((v) => (v === '' || v == null ? undefined : v), z.coerce.number().min(0).max(100_000).optional()),
  locatedBy: z.enum(['gps', 'map', 'typed']).default('typed'),
})

/** GPS worse than this, and the form offers the map to place the report by hand. */
export const GPS_GOOD_ENOUGH_M = 100

export const WATER_COLOURS = ['clear', 'green', 'brown', 'black', 'other'] as const
export const STAGES = ['seedling', 'tillering', 'panicle', 'flowering', 'ripening'] as const
export const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const

const blank = (v: unknown) => (v === '' || v == null ? undefined : v)
const yes = z.preprocess((v) => (v === undefined || v === '' ? undefined : v === 'yes' || v === 'on' || v === true), z.boolean().optional())
const between = (min: number, max: number) => z.preprocess(blank, z.coerce.number().min(min).max(max).optional())
const oneOf = <T extends readonly [string, ...string[]]>(values: T) => z.preprocess(blank, z.enum(values).optional())

/** Every measurement a report can carry, with the range a real reading can fall in. */
export const MEASURE_SCHEMA = {
  waterColour: oneOf(WATER_COLOURS),
  waterOdour: yes,
  fishKill: yes,
  soilPh: between(3, 10),
  soilEc: between(0, 20), // dS/m; rice yield falls from about 3, and 20 is far past any field reading
  smokeFrom: oneOf(COMPASS),
  plantsAffectedPct: between(0, 100),
  growthStage: oneOf(STAGES),
}
export type MeasureKey = keyof typeof MEASURE_SCHEMA

/** Which measurements belong to which category. Others sent with a report are refused. */
export const MEASURES: Record<Category, MeasureKey[]> = {
  crop_health: ['plantsAffectedPct', 'growthStage'],
  pest_disease: ['plantsAffectedPct', 'growthStage'],
  water: ['waterColour', 'waterOdour', 'fishKill'],
  soil: ['soilPh', 'soilEc'],
  smoke_air: ['smokeFrom', 'plantsAffectedPct'],
  flood_drought: ['plantsAffectedPct', 'growthStage'],
  other: [],
}

export const MEASURE_NAME: Record<MeasureKey, [en: string, bn: string]> = {
  waterColour: ['Water colour', 'পানির রং'],
  waterOdour: ['Water smells', 'পানিতে গন্ধ'],
  fishKill: ['Dead fish', 'মরা মাছ'],
  soilPh: ['Soil pH', 'মাটির pH'],
  soilEc: ['Soil EC (dS/m)', 'মাটির EC (dS/m)'],
  smokeFrom: ['Smoke comes from', 'ধোঁয়া আসে যেদিক থেকে'],
  plantsAffectedPct: ['Plants affected (%)', 'আক্রান্ত গাছ (%)'],
  growthStage: ['Growth stage', 'বৃদ্ধির পর্যায়'],
}

/**
 * Reads `m_<key>` form fields for the report's category. Returns the readings (blank ones dropped), or null
 * when a value is out of range or does not belong to this category.
 */
export function parseMeasures(category: Category, fields: Record<string, unknown>): Partial<Record<MeasureKey, string | number | boolean>> | null {
  const sent = Object.entries(fields).filter(([k, v]) => k.startsWith('m_') && blank(v) !== undefined).map(([k, v]) => [k.slice(2), v] as const)
  const allowed = MEASURES[category] as string[]
  if (sent.some(([k]) => !allowed.includes(k))) return null
  const out: Partial<Record<MeasureKey, string | number | boolean>> = {}
  for (const [k, v] of sent) {
    const parsed = MEASURE_SCHEMA[k as MeasureKey].safeParse(v)
    if (!parsed.success) return null
    if (parsed.data !== undefined) out[k as MeasureKey] = parsed.data
  }
  return out
}

/** One line for a card or a CSV cell, e.g. "Soil pH 5.2 · Soil EC (dS/m) 1.1". */
export function describeMeasures(measures: unknown, at: 0 | 1 = 0): string {
  if (!measures || typeof measures !== 'object') return ''
  return Object.entries(measures as Record<string, unknown>)
    .filter(([k]) => k in MEASURE_NAME)
    .map(([k, v]) => `${MEASURE_NAME[k as MeasureKey][at]} ${typeof v === 'boolean' ? (v ? (at ? 'হ্যাঁ' : 'yes') : (at ? 'না' : 'no')) : v}`)
    .join(' · ')
}
