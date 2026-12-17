import 'server-only'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { db } from '../db'
import { DISTRICTS } from './farmSchema'

/** The accounts an admin manages here. Farmers and dealers sign up themselves; admins are not switched off here. */
export const STAFF_ROLES = ['field', 'officer'] as const

export const staffSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  name: z.string().trim().min(2).max(80),
  role: z.enum(STAFF_ROLES),
  district: z.enum(DISTRICTS),
  password: z.string().min(8).max(200),
})

export const listStaff = () =>
  db.user.findMany({
    where: { role: { in: [...STAFF_ROLES] } },
    orderBy: [{ disabledAt: 'asc' }, { createdAt: 'desc' }],
    select: { id: true, email: true, name: true, role: true, district: true, disabledAt: true, createdAt: true },
  })

export async function createStaff(input: z.infer<typeof staffSchema>) {
  if (await db.user.count({ where: { email: input.email } })) return null
  const { password, ...rest } = input
  return db.user.create({ data: { ...rest, passwordHash: await bcrypt.hash(password, 10) }, select: { id: true } })
}

/** Switches a field or officer account off or back on. Switching off also ends its sessions (see getSession). */
export async function setActive(id: string, active: boolean) {
  const { count } = await db.user.updateMany({
    where: { id, role: { in: [...STAFF_ROLES] } },
    data: { disabledAt: active ? null : new Date() },
  })
  return count > 0
}
