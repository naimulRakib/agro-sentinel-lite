/**
 * Runs labelled leaf photos through the same vision call and decision rules as a real scan.
 *
 *   npm run eval -- <dataset-folder> "<dataset name and licence>"
 *
 * The folder holds one sub-folder per disease id (see prisma/seed-data.ts), e.g. blast/, brown_spot/.
 * Only the disease path is measured: no weather or pollution evidence exists for these photos.
 */
import { execSync } from 'node:child_process'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { consistentCandidate } from '../lib/engine/consistency'
import { summarise } from '../lib/engine/evaluate'
import type { ScoredCase } from '../lib/engine/metrics'
import { diagnose } from '../lib/engine/pipeline'
import { sniffImage } from '../lib/services/images'
import { analyseWithGemini } from '../lib/vision/gemini'
import { DISEASES } from '../prisma/seed-data'

const PER_CLASS = Number(process.env.EVAL_PER_CLASS || 15)
const PAUSE_MS = Number(process.env.EVAL_PAUSE_MS || 6500) // stays under free-tier rate limits

async function main() {
  const [root, dataset] = process.argv.slice(2)
  if (!root || !dataset) throw new Error('usage: npm run eval -- <dataset-folder> "<dataset name and licence>"')
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set in .env')

  const cases: (ScoredCase & { file: string })[] = []
  let failed = 0
  for (const dir of await readdir(root, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue
    if (!DISEASES.some((d) => d.id === dir.name)) { console.log(`skipping ${dir.name}: not a known disease id`); continue }
    const files = (await readdir(path.join(root, dir.name))).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort().slice(0, PER_CLASS)
    for (const file of files) {
      const bytes = await readFile(path.join(root, dir.name, file))
      const type = sniffImage(bytes)
      if (!type) continue
      const { result: vision } = await analyseWithGemini(bytes, type.mime, DISEASES)
      await new Promise((r) => setTimeout(r, PAUSE_MS))
      // A failed call is an outage, not the model saying "not sure", so it is left out and counted.
      if (!vision) { failed++; continue }
      const best = consistentCandidate(vision.candidates, vision)
      const disease = DISEASES.find((d) => d.id === best?.disease_id)
      const { verdict } = diagnose({
        field: { lat: 0, lng: 0 }, sources: [], weather: [], now: new Date(),
        photo: {
          isRiceLeaf: vision.is_rice_leaf, usable: vision.usable, burnPattern: vision.burn_pattern,
          disease: disease ? { ...disease, confidence: best!.confidence } : null,
        },
        canalContaminated: false, soilPh: null, arsenicRisk: null, neighbourSameProblem: false, smokeSeen: false,
        waterColorChange: false, neighbourDrift: false, confirmedChemical30d: 0, confirmedMetal90d: 0,
      })
      const predicted = verdict.primary_cause === 'biotic' && disease ? disease.id : 'unsure'
      cases.push({ file: `${dir.name}/${file}`, truth: dir.name, predicted, confidence: predicted === 'unsure' ? null : best!.confidence })
      console.log(`${dir.name}/${file} -> ${predicted}`)
    }
  }
  if (!cases.length) throw new Error(`no results (${failed} failed calls); nothing written`)

  const commit = (() => { try { return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim() } catch { return null } })()
  // Each photo's answer and confidence is kept, so calibration and bootstrap ranges can be recomputed.
  const report = { dataset, model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite', ranAt: new Date().toISOString(), commit, caseCount: cases.length, failed, ...summarise(cases), cases }
  await writeFile('data/evaluation.json', JSON.stringify(report, null, 2) + '\n')
  console.log(`wrote data/evaluation.json: ${report.correct}/${report.total} correct, ${failed} failed calls`)
}

main().catch((error) => { console.error(error.message); process.exit(1) })
