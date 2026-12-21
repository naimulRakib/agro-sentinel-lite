/** An officer may also find the crop healthy, or be unable to tell. */
export const CAUSES = ['biotic', 'abiotic', 'heavy_metal', 'healthy', 'unclear'] as const
export type Cause = (typeof CAUSES)[number]
export const METHODS = ['field_visual', 'officer_visit', 'lab_test'] as const
export type Method = (typeof METHODS)[number]
