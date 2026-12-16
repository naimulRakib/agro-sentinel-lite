import 'server-only'
import { db } from '../db'
import type { Session } from '../auth/token'

/** An officer may also find the crop healthy, or be unable to tell. */
export const CAUSES = ['biotic', 'abiotic', 'heavy_metal', 'healthy', 'unclear'] as const
export type Cause = (typeof CAUSES)[number]
export const METHODS = ['field_visual', 'officer_visit', 'lab_test'] as const
export type Method = (typeof METHODS)[number]

export const isOfficer = (role: string) => role === 'officer' || role === 'admin'

/** An officer sees only scans whose owner agreed to share, from their own district. Admin sees every district. */
export async function officerScope(session: Session) {
  const user = await db.user.findUnique({ where: { id: session.userId }, select: { district: true } })
  return {
    consentShare: true,
    isDemoData: false,
    ...(session.role === 'admin' ? {} : { farm: { district: user?.district ?? '\0none' } }),
  }
}

export async function reviewQueue(session: Session) {
  const scope = await officerScope(session)
  const [waiting, done] = await Promise.all([
    db.scan.findMany({
      where: { ...scope, verifiedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 50,
      // Blind: nothing the app concluded is sent before the officer's own finding is stored.
      select: { id: true, createdAt: true, farm: { select: { district: true } } },
    }),
    db.scan.count({ where: { ...scope, verifiedById: session.userId } }),
  ])
  return { waiting, done }
}

/**
 * Stores the officer's finding, then reveals what the app said. Returns null when the scan is outside the
 * officer's scope. A finding already stored by another officer is not overwritten.
 */
export async function verifyScan(session: Session, scanId: string, cause: Cause, method: Method) {
  const scope = await officerScope(session)
  const { count } = await db.scan.updateMany({
    where: { id: scanId, ...scope, verifiedAt: null },
    data: { officerCause: cause, officerMethod: method, verifiedById: session.userId, verifiedAt: new Date() },
  })
  if (!count) return null
  return db.scan.findUnique({ where: { id: scanId }, select: { primaryCause: true, spraySuppressed: true } })
}
