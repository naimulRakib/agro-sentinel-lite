import { NextResponse } from 'next/server'
import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { deleteImage } from '@/lib/services/images'

/** Removes the record, its photo and (by cascade) its reports. */
export const DELETE = authed<{ params: Promise<{ id: string }> }>(async (session, _request, { params }) => {
  const scan = await db.scan.findFirst({ where: { id: (await params).id, userId: session.userId } })
  if (!scan) return fail('not_found', 404)
  await db.scan.delete({ where: { id: scan.id } })
  if (scan.imagePath) await deleteImage(scan.imagePath)
  return NextResponse.json({ ok: true })
})
