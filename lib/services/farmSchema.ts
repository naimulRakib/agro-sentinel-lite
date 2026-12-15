import { z } from 'zod'

export const DISTRICTS = ['Dhaka', 'Gazipur', 'Narayanganj', 'Other'] as const
export const WATER = ['tubewell', 'canal', 'river', 'rain'] as const

/** Empty form fields arrive as '' and must not turn into 0. */
const optionalNumber = z.preprocess((v) => (v === '' || v == null ? undefined : v), z.coerce.number().min(3).max(10).optional())
const checkbox = z.preprocess((v) => v === true || v === 'on', z.boolean())
const required = (min: number, max: number) => z.preprocess((v) => (v === '' ? undefined : v), z.coerce.number().min(min).max(max))

export const farmSchema = z.object({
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

export const surveySchema = z.object({
  farmId: z.string().min(1).max(40),
  smokeSeen: checkbox,
  waterColorChange: checkbox,
  neighbourSprayed: checkbox,
})

/** Location and district are fixed once registered: saved scans and reports depend on them. */
export const farmUpdateSchema = farmSchema.pick({
  name: true, irrigationSource: true, canalContaminated: true, neighbourSameProblem: true, soilPh: true,
})
