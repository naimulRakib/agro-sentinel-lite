import { NextResponse } from 'next/server'
import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { csvCell } from '@/lib/engine/feed'
import { isOfficer } from '@/lib/services/officer'
import { districtScope } from '@/lib/services/field'
import { canReport, describeMeasures, fieldReportSchema, parseMeasures } from '@/lib/services/fieldSchema'
import { deleteImage, MAX_IMAGE_BYTES, saveImage, sniffImage } from '@/lib/services/images'
import { allow } from '@/lib/rateLimit'

export const POST = authed(async (session, request) => {
  if (!canReport(session.role)) return fail('forbidden', 403)
  const length = Number(request.headers.get('content-length'))
  if (!length || length > MAX_IMAGE_BYTES + 10_000) return fail('too_large', 413)
  if (!allow(`field:${session.userId}`, 30, 10 * 60_000)) return fail('rate', 429)

  const form = await request.formData().catch(() => null)
  const fields = Object.fromEntries([...(form?.entries() ?? [])].filter(([, v]) => typeof v === 'string'))
  const parsed = fieldReportSchema.safeParse(fields)
  if (!parsed.success) return fail('invalid', 400)
  const measures = parseMeasures(parsed.data.category, fields)
  if (!measures) return fail('measure', 400)
  // A position placed on the map has no GPS accuracy to report.
  const accuracyM = parsed.data.locatedBy === 'gps' ? parsed.data.accuracyM : undefined

  // The same client id means the same observation sent twice over a bad connection.
  const existing = await db.fieldReport.findUnique({ where: { clientId: parsed.data.clientId } })
  if (existing) return existing.userId === session.userId ? NextResponse.json({ id: existing.id }) : fail('conflict', 409)

  const file = form?.get('image')
  let imagePath: string | null = null
  if (file instanceof File && file.size) {
    const bytes = Buffer.from(await file.arrayBuffer())
    const type = sniffImage(bytes)
    if (!type) return fail('not_image', 415)
    imagePath = await saveImage(bytes, type.ext)
  }
  const user = await db.user.findUnique({ where: { id: session.userId }, select: { district: true } })
  try {
    const report = await db.fieldReport.create({ data: { ...parsed.data, accuracyM, measures: Object.keys(measures).length ? measures : undefined, userId: session.userId, district: user?.district ?? 'Other', imagePath } })
    return NextResponse.json({ id: report.id }, { status: 201 })
  } catch (error) {
    if (imagePath) await deleteImage(imagePath)
    throw error
  }
})

/** CSV of the supervisor's district, without names. */
export const GET = authed(async (session) => {
  if (!isOfficer(session.role)) return fail('forbidden', 403)
  const reports = await db.fieldReport.findMany({ where: await districtScope(session), orderBy: { createdAt: 'desc' }, take: 5000 })
  const rows = reports.map((r) => [r.createdAt.toISOString(), r.district, r.category, r.severity, r.status, r.lat, r.lng, r.accuracyM, r.locatedBy, describeMeasures(r.measures), r.note].map(csvCell).join(','))
  return new Response(['time,district,category,severity,status,lat,lng,accuracy_m,located_by,measurements,note', ...rows].join('\n') + '\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="field-reports.csv"', 'Cache-Control': 'no-store' },
  })
})
