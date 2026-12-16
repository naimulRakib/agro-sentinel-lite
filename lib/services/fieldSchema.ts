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
})
