import 'server-only'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024
const ROOT = path.join(/* turbopackIgnore: true */ process.cwd(), process.env.UPLOAD_DIR || 'uploads')

/** Type from the file's own first bytes; the browser's claimed type is not trusted. */
export function sniffImage(bytes: Buffer): { mime: string; ext: string } | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' }
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: 'image/png', ext: 'png' }
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return { mime: 'image/webp', ext: 'webp' }
  return null
}

/** The only place that touches image files, so moving to object storage changes this file alone. */
export async function saveImage(bytes: Buffer, ext: string): Promise<string> {
  await mkdir(ROOT, { recursive: true })
  const name = `${randomUUID()}.${ext}` // never the client's file name
  await writeFile(path.join(/* turbopackIgnore: true */ ROOT, name), bytes)
  return name
}

export const readImage = (name: string) => readFile(path.join(/* turbopackIgnore: true */ ROOT, path.basename(name)))

/** Best effort: a file that is already gone is not an error. */
export const deleteImage = (name: string) => rm(path.join(/* turbopackIgnore: true */ ROOT, path.basename(name)), { force: true })
