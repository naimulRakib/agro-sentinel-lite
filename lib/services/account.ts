import 'server-only'
import { db } from '@/lib/db'
import { deleteImage } from './images'

/** Everything we hold about one user, as plain data. Password hash and photo file names are left out. */
export async function exportAccount(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      email: true, name: true, role: true, phone: true, district: true, createdAt: true,
      fieldReports: { omit: { imagePath: true, userId: true, reviewedById: true } },
      farms: {
        include: {
          surveys: true,
          sprayEvents: true,
          labResults: true,
          waterReports: true,
          scans: { omit: { imagePath: true, userId: true, farmId: true }, orderBy: { createdAt: 'asc' } },
        },
        orderBy: { name: 'asc' },
      },
    },
  })
  return user && { exportedAt: new Date().toISOString(), note: 'Photos are not included. Download a scan\'s PDF report from its page.', ...user }
}

/** Removes the user, their plots, scans and reports, then their photo files. */
export async function deleteAccount(userId: string) {
  const scans = await db.scan.findMany({ where: { userId }, select: { imagePath: true } })
  const reports = await db.fieldReport.findMany({ where: { userId }, select: { imagePath: true } })
  await db.dataBuyer.deleteMany({ where: { ownerId: userId } }) // keys this user issued stop working
  await db.user.delete({ where: { id: userId } }) // cascades to farms, scans, surveys, sprays, water reports, lab results, reports
  await Promise.all([...scans, ...reports].map((s) => s.imagePath && deleteImage(s.imagePath)))
}
