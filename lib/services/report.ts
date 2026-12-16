import 'server-only'
import { createHash } from 'node:crypto'
import type { Farm, Scan } from '@prisma/client'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import QRCode from 'qrcode'
import { db } from '../db'
import { readImage, sniffImage } from './images'
import type { StoredTrace } from './trace'

const sha256 = (data: Buffer | string) => createHash('sha256').update(data).digest('hex')

/** The facts a report vouches for. Any later change to them changes the hash. */
export async function reportHash(scan: Scan & { farm: Farm }) {
  const image = scan.imagePath ? await readImage(scan.imagePath).catch(() => null) : null
  const record = [
    scan.id, scan.createdAt.toISOString(), scan.farm.lat, scan.farm.lng, scan.primaryCause,
    scan.bioticScore, scan.abioticScore, scan.metalScore, scan.spraySuppressed,
    image ? sha256(image) : null, sha256(JSON.stringify(scan.trace)),
  ]
  return { hash: sha256(JSON.stringify(record)), image }
}

const CAUSE: Record<string, string> = { biotic: 'Crop disease', abiotic: 'Smoke or chemical injury', heavy_metal: 'Heavy-metal stress', unknown: 'Not determined' }

/** Stores the record's hash and returns the public address that checks it. */
export async function publishReport(scan: Scan & { farm: Farm }, requestHeaders: Headers) {
  const { hash, image } = await reportHash(scan)
  await db.report.upsert({ where: { sha256: hash }, update: {}, create: { scanId: scan.id, sha256: hash } })
  // APP_URL for deployments; otherwise the address the visitor used, so a phone on the same network works.
  const base = process.env.APP_URL || `${requestHeaders.get('x-forwarded-proto') ?? 'http'}://${requestHeaders.get('host')}`
  return { hash, image, verifyUrl: `${base}/verify/${hash}` }
}

/** English only: the PDF library cannot shape Bangla script correctly. */
export async function buildReport(scan: Scan & { farm: Farm }, hash: string, image: Buffer | null, verifyUrl: string) {
  const trace = scan.trace as unknown as StoredTrace
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([595, 842])
  const regular = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  let y = 792
  const line = (text: string, size = 10, font = regular) => {
    page.drawText(text.replace(/[^\x20-\x7e]/g, '?'), { x: 48, y, size, font, color: rgb(0.09, 0.14, 0.11) })
    y -= size + 6
  }

  line('AgroSentinel field evidence report', 18, bold)
  line(`Scan ${scan.id}`)
  line(`Recorded ${scan.createdAt.toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' })} (Bangladesh time)`)
  line(`Plot location ${scan.farm.lat.toFixed(4)}, ${scan.farm.lng.toFixed(4)}, ${scan.farm.district}`)
  y -= 8
  line(`Assessment: ${CAUSE[scan.primaryCause]}`, 13, bold)
  line(`Evidence scores (0-100, not probabilities): disease ${Math.round(scan.bioticScore * 100)}, smoke/chemical ${Math.round(scan.abioticScore * 100)}, heavy metal ${Math.round(scan.metalScore * 100)}`)
  y -= 8
  line('Sources upwind in the previous 7 days', 12, bold)
  if (!trace.weatherAt) line('Weather data was not available for this scan.')
  else if (!trace.sources.length) line('None.')
  for (const s of trace.sources) line(`${s.name}: ${s.distanceKm.toFixed(1)} km away, ${s.hoursDownwind} hours downwind`)

  const type = image && sniffImage(image)
  if (image && type && type.ext !== 'webp') {
    const embedded = type.ext === 'png' ? await pdf.embedPng(image) : await pdf.embedJpg(image)
    const { width, height } = embedded.scaleToFit(260, 220)
    y -= height + 8
    page.drawImage(embedded, { x: 48, y, width, height })
    y -= 16
  }

  const qr = await pdf.embedPng(await QRCode.toBuffer(verifyUrl, { margin: 1, width: 300 }))
  page.drawImage(qr, { x: 432, y: 130, width: 115, height: 115 })
  y = 110
  line('Scan the code to check that this record has not changed since the report was made.', 9)
  line(`SHA-256 ${hash}`, 8)
  line('This is a screening record from a prototype, not a laboratory result. It does not prove', 9, bold)
  line('that any named source caused damage. Source locations: OpenStreetMap contributors.', 9, bold)
  return pdf.save()
}
