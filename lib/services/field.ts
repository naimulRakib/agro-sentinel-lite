import 'server-only'
import { db } from '../db'
import type { Session } from '../auth/token'

/** A supervisor sees their own district; admin sees every district. */
export async function districtScope(session: Session) {
  if (session.role === 'admin') return {}
  const user = await db.user.findUnique({ where: { id: session.userId }, select: { district: true } })
  return { district: user?.district ?? '\0none' }
}
