import 'server-only'
import { db } from '../db'
import type { Session } from '../auth/token'

export const CAUSES = ['biotic', 'abiotic', 'heavy_metal'] as const
export type Cause = (typeof CAUSES)[number]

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
      select: { id: true, createdAt: true, primaryCause: true, spraySuppressed: true, verdictBn: true, farm: { select: { district: true } } },
    }),
    db.scan.count({ where: { ...scope, verifiedById: session.userId } }),
  ])
  return { waiting, done }
}

/** Returns false when the scan is outside the officer's scope. */
export async function verifyScan(session: Session, scanId: string, cause: Cause) {
  const scope = await officerScope(session)
  const { count } = await db.scan.updateMany({
    where: { id: scanId, ...scope },
    data: { officerCause: cause, verifiedById: session.userId, verifiedAt: new Date() },
  })
  return count > 0
}
