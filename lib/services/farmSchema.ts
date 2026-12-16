import { z } from 'zod'

export const DISTRICTS = ['Dhaka', 'Gazipur', 'Narayanganj', 'Other'] as const
export const WATER = ['tubewell', 'canal', 'river', 'rain'] as const

/** Empty form fields arrive as '' and must not turn into 0. */
const optionalNumber = z.preprocess((v) => (v === '' || v == null ? undefined : v), z.coerce.number().min(3).max(10).optional())
const checkbox = z.preprocess((v) => v === true || v === 'on', z.boolean())
/** A select left on its blank option sends ''. */
const choice = <const T extends readonly [string, ...string[]]>(values: T) => z.preprocess((v) => (v === '' || v == null ? null : v), z.enum(values).nullable()).default(null)
const required = (min: number, max: number) => z.preprocess((v) => (v === '' ? undefined : v), z.coerce.number().min(min).max(max))

/** The drawn corners, sent as JSON text in a hidden field. Blank means none drawn. */
const boundary = z.preprocess(
  (v) => { if (v === '' || v == null) return undefined; if (typeof v !== 'string') return v; try { return JSON.parse(v) } catch { return v } },
  z.array(z.tuple([z.number().min(20.5).max(26.7), z.number().min(88).max(92.7)])).min(3).max(60).optional(),
)

export const farmSchema = z.object({
  boundary,
  name: z.string().trim().min(2).max(60),
  district: z.enum(DISTRICTS),
  lat: required(20.5, 26.7), // Bangladesh
  lng: required(88, 92.7),
  areaDecimal: required(1, 100000),
  irrigationSource: z.enum(WATER),
  canalContaminated: checkbox,
  neighbourSameProblem: checkbox,
  soilPh: optionalNumber,
})

const reading = z.preprocess((v) => (v === '' || v == null ? undefined : v), z.coerce.number().min(0).max(1000).optional())

/** Lab values in mg/L; at least one metal is needed. */
export const labResultSchema = z.object({
  farmId: z.string().min(1).max(40),
  // The upper bound is checked on each request below: a bound built here would freeze at server start.
  takenOn: z.coerce.date().min(new Date('2000-01-01')),
  lab: z.string().trim().max(80).optional(),
  arsenic: reading, cadmium: reading, chromium: reading, lead: reading,
}).refine((r) => [r.arsenic, r.cadmium, r.chromium, r.lead].some((v) => v !== undefined))
  .refine((r) => r.takenOn.getTime() <= Date.now() + 86_400_000) // a day of slack for time zones

export const surveySchema = z.object({
  farmId: z.string().min(1).max(40),
  smokeSeen: checkbox,
  waterColorChange: checkbox,
  neighbourSprayed: checkbox,
  smokeFrequency: choice(['once', 'several', 'daily']),
  smokeNear: checkbox,
  waterOdour: checkbox,
  fishKill: checkbox,
  arsenicTest: choice(['not_tested', 'safe', 'unsafe']),
  neighbourSame: checkbox,
  yellowing: choice(['none', 'tips', 'between_veins']),
})

/** Optional money figure: blank means not given. */
const money = (max: number) => z.preprocess((v) => (v === '' || v == null ? null : v), z.coerce.number().positive().max(max).nullable()).default(null)

/** Location and district are fixed once registered: saved scans and reports depend on them. */
export const farmUpdateSchema = farmSchema.pick({
  name: true, irrigationSource: true, canalContaminated: true, neighbourSameProblem: true, soilPh: true,
}).extend({ pricePerMaund: money(100_000), expectedMaund: money(1_000_000), sprayCostBdt: money(1_000_000) })
