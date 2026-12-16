import { z } from 'zod'

const unit = z.number().min(0).max(1)

/** The only thing the photo model is allowed to tell us. */
export const visionSchema = z.object({
  is_rice_leaf: z.boolean(),
  usable: z.boolean(),
  lesion_shape: z.enum(['pointed_spindle', 'round_oval', 'long_band', 'fine_streaks', 'other', 'none']).optional().catch(undefined),
  lesions_start: z.enum(['tip_or_edge', 'inside_blade', 'both', 'none']).optional().catch(undefined),
  burn_pattern: unit,
  // Visible features for the second opinion. Optional: older stored results do not have them.
  signs_present: z.boolean().optional().catch(undefined),
  lesion_margin: z.enum(['defined_with_halo', 'defined_no_halo', 'sharp_bleached', 'diffuse']).optional().catch(undefined),
  tip_or_margin_burn: z.boolean().optional().catch(undefined),
  interveinal_chlorosis: z.boolean().optional().catch(undefined),
  multi_species_damage_visible: z.boolean().optional().catch(undefined),
  candidates: z.array(z.object({ disease_id: z.string(), confidence: unit })).max(5),
})

export type VisionResult = z.infer<typeof visionSchema>
