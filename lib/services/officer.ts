import 'server-only'
import { db } from '../db'
import type { Session } from '../auth/token'

/** An officer may also find the crop healthy, or be unable to tell. */
export const CAUSES = ['biotic', 'abiotic', 'heavy_metal', 'healthy', 'unclear'] as const
export type Cause = (typeof CAUSES)[number]
export const METHODS = ['field_visual', 'officer_visit', 'lab_test'] as const
export type Method = (typeof METHODS)[number]

export const isOfficer = (role: string) => role === 'officer' || role === 'admin'
/** Field workers label shared scans blind too. Their labels are scored on /evaluate but are not an officer's confirmation. */
export const canLabel = (role: string) => isOfficer(role) || role === 'field'

/** An officer or field worker sees only scans whose owner agreed to share, from their own district. Admin sees every district. */
export async function officerScope(session: Session) {
  const user = await db.user.findUnique({ where: { id: session.userId }, select: { district: true } })
  return {
    consentShare: true,
    isDemoData: false,
    ...(session.role === 'admin' ? {} : { farm: { district: user?.district ?? '\0none' } }),
  }
}

/** A field worker's label goes in its own columns, so an officer can still label the same scan blind. */
const labelled = (session: Session) => (session.role === 'field' ? { fieldAt: null } : { verifiedAt: null })

export async function reviewQueue(session: Session) {
  const scope = await officerScope(session)
  const [waiting, done] = await Promise.all([
    db.scan.findMany({
      where: { ...scope, ...labelled(session) },
      orderBy: { createdAt: 'desc' },
      take: 50,
      // Blind: nothing the app concluded is sent before the officer's own finding is stored.
      select: { id: true, createdAt: true, farm: { select: { district: true } } },
    }),
    db.scan.count({ where: { ...scope, ...(session.role === 'field' ? { fieldById: session.userId } : { verifiedById: session.userId }) } }),
  ])
  return { waiting, done }
}

/**
 * Stores the finding, then reveals what the app said. Returns null when the scan is outside the labeller's
 * scope. A finding already stored is not overwritten.
 */
export async function verifyScan(session: Session, scanId: string, cause: Cause, method: Method) {
  const scope = await officerScope(session)
  const data = session.role === 'field'
    ? { fieldCause: cause, fieldMethod: method, fieldById: session.userId, fieldAt: new Date() }
    : { officerCause: cause, officerMethod: method, verifiedById: session.userId, verifiedAt: new Date() }
  const { count } = await db.scan.updateMany({ where: { id: scanId, ...scope, ...labelled(session) }, data })
  if (!count) return null
  return db.scan.findUnique({ where: { id: scanId }, select: { primaryCause: true, spraySuppressed: true } })
}
