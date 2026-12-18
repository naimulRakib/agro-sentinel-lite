/**
 * Measures what the photo model costs per scan, from the token counts Google reports, and saves it to
 * data/cost.json so /evaluate can show it on any machine, not only one that has real scans in its database.
 *
 *   npm run cost -- <folder-of-photos> "<where the photos come from>" [count]
 *
 * The photos go to the same call a scan makes (lib/vision/gemini.ts). Use photos no larger than 1280 px,
 * as the scan form resizes to that before upload. The main model only: a backup model is not counted.
 */
import { execSync } from 'node:child_process'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { sniffImage } from '../lib/services/images'
import { analyseWithGemini } from '../lib/vision/gemini'
import { visionModels } from '../lib/vision/models'
import { DISEASES } from '../prisma/seed-data'

const PAUSE_MS = Number(process.env.EVAL_PAUSE_MS || 6500) // stays under free-tier rate limits

async function photos(root: string): Promise<string[]> {
  const out: string[] = []
  for (const entry of (await readdir(root, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(root, entry.name)
    if (entry.isDirectory()) out.push(...(await photos(full)))
    else if (/\.(jpe?g|png|webp)$/i.test(entry.name)) out.push(full)
  }
  return out
}

async function main() {
  const [root, source, countArg] = process.argv.slice(2)
  if (!root || !source) throw new Error('usage: npm run cost -- <folder-of-photos> "<where the photos come from>" [count]')
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set in .env')
  const count = Number(countArg || 10)
  const all = await photos(root)
  // Spread over the folder (every k-th photo), so one sub-folder does not fill the sample.
  const step = Math.max(1, Math.floor(all.length / count))
  const chosen = all.filter((_, i) => i % step === 0).slice(0, count)
  const main = visionModels()[0]

  const calls: { photo: string; tokensIn: number; tokensOut: number; ms: number }[] = []
  let failed = 0
  for (const file of chosen) {
    const bytes = await readFile(file)
    const type = sniffImage(bytes)
    if (!type) continue
    const { usage, model } = await analyseWithGemini(bytes, type.mime, DISEASES)
    await new Promise((r) => setTimeout(r, PAUSE_MS))
    if (!usage || model !== main) { failed++; console.log(`${path.relative(root, file)}: not counted (${usage ? `answered by ${model}` : 'failed'})`); continue }
    calls.push({ photo: path.relative(root, file), tokensIn: usage.tokensIn, tokensOut: usage.tokensOut, ms: usage.ms })
    console.log(`${path.relative(root, file)}: ${usage.tokensIn} in, ${usage.tokensOut} out, ${usage.ms} ms`)
  }
  if (!calls.length) throw new Error(`no measured calls (${failed} not counted); nothing written`)
  const commit = (() => { try { return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim() } catch { return null } })()
  const report = { source, model: main, ranAt: new Date().toISOString(), commit, failed, calls }
  await writeFile('data/cost.json', JSON.stringify(report, null, 2) + '\n')
  console.log(`wrote data/cost.json: ${calls.length} measured calls, ${failed} not counted`)
}

main().catch((error) => { console.error(error.message); process.exit(1) })
