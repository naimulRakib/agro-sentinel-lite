import { z } from 'zod'

const unit = z.number().min(0).max(1)

/** The only thing the photo model is allowed to tell us. */
export const visionSchema = z.object({
  is_rice_leaf: z.boolean(),
  usable: z.boolean(),
  lesion_shape: z.enum(['pointed_spindle', 'round_oval', 'long_band', 'fine_streaks', 'other', 'none']).optional().catch(undefined),
  lesions_start: z.enum(['tip_or_edge', 'inside_blade', 'both', 'none']).optional().catch(undefined),
  burn_pattern: unit,
  candidates: z.array(z.object({ disease_id: z.string(), confidence: unit })).max(5),
})

export type VisionResult = z.infer<typeof visionSchema>
