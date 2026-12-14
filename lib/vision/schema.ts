import { z } from 'zod'

const unit = z.number().min(0).max(1)

/** The only thing the photo model is allowed to tell us. */
export const visionSchema = z.object({
  is_rice_leaf: z.boolean(),
  usable: z.boolean(),
  burn_pattern: unit,
  candidates: z.array(z.object({ disease_id: z.string(), confidence: unit })).max(5),
})

export type VisionResult = z.infer<typeof visionSchema>
