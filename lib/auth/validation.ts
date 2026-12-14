import { z } from 'zod'

const email = z.string().trim().toLowerCase().pipe(z.email())
// bcrypt ignores everything past 72 bytes, so longer passwords are rejected.
const password = z.string().min(8).refine((p) => new TextEncoder().encode(p).length <= 72)

export const loginSchema = z.object({ email, password: z.string().min(1).max(200) })
export const signupSchema = z.object({
  email,
  password,
  name: z.string().trim().min(2).max(80),
  district: z.string().trim().max(60).optional(),
})
