import { NextResponse } from 'next/server'
import { authed, fail } from '@/lib/auth/api'
import { db } from '@/lib/db'
import { allow } from '@/lib/rateLimit'
import { MAX_IMAGE_BYTES, sniffImage } from '@/lib/services/images'
import { runScan } from '@/lib/services/scan'

const yesNo = (v: FormDataEntryValue | null | undefined) => (v === 'yes' ? true : v === 'no' ? false : null)

export const POST = authed(async (session, request) => {
  // Refuse oversized bodies before reading them; the margin covers the form envelope.
  const length = Number(request.headers.get('content-length'))
  if (!length || length > MAX_IMAGE_BYTES + 10_000) return fail('too_large', 413)
  if (!allow(`scan:${session.userId}`, 10, 10 * 60_000)) return fail('rate', 429)

  const form = await request.formData().catch(() => null)
  const file = form?.get('image')
  const farmId = form?.get('farmId')
  if (!(file instanceof File) || typeof farmId !== 'string') return fail('invalid', 400)
  if (file.size > MAX_IMAGE_BYTES) return fail('too_large', 413)

  const farm = await db.farm.findFirst({ where: { id: farmId, userId: session.userId } })
  if (!farm) return fail('not_found', 404)

  const bytes = Buffer.from(await file.arrayBuffer())
  const type = sniffImage(bytes)
  if (!type) return fail('not_image', 415)

  const scan = await runScan(session.userId, farm, { bytes, ...type }, form?.get('consentShare') === 'on', {
    suddenOnset: yesNo(form?.get('sudden')),
    spreading: yesNo(form?.get('spreading')),
  })
  return NextResponse.json({ id: scan.id }, { status: 201 })
})
