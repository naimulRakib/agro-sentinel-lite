import 'server-only'
import type { Farm } from '@prisma/client'
import { db } from '../db'
import { consistentCandidate } from '../engine/consistency'
import { distanceKm } from '../engine/geo'
import type { MetalInput } from '../engine/metal'
import { diagnose, type Photo } from '../engine/pipeline'
import { buildReplay } from '../engine/replay'
import { BIOTIC, EXPOSURE, SPRAY } from '../engine/thresholds'
import { visionSchema } from '../vision/schema'
import { analyseWithGemini, visionCacheKey, visionModel, type VisionUsage } from '../vision/gemini'
import type { VisionResult } from '../vision/schema'
import { getWeather } from '../weather/openMeteo'
import { latestWaterTest } from './conditions'
import { deleteImage, saveImage } from './images'
import type { StoredTrace } from './trace'
import { isoWeek } from './week'

const daysAgo = (now: Date, days: number) => new Date(now.getTime() - days * 86_400_000)

/** Disease cases an officer confirmed by blind label near this plot. Never the app's own verdicts. */
async function confirmedDiseaseNearby(farm: Farm, now: Date) {
  const { km, days } = BIOTIC.confirmedNearby
  const cases = await db.scan.findMany({
    where: { officerCause: 'biotic', verifiedAt: { not: null }, isDemoData: false, createdAt: { gte: daysAgo(now, days), lt: now } },
    select: { farm: { select: { lat: true, lng: true } } },
  })
  return cases.filter((c) => distanceKm(farm, c.farm) <= km).length
}

async function neighbourDrift(farm: Farm, now: Date) {
  const events = await db.sprayEvent.findMany({
    where: { farmId: { not: farm.id }, at: { gte: new Date(now.getTime() - SPRAY.driftHours * 3_600_000), lte: now } },
    include: { farm: true },
  })
  return events.some((e) => distanceKm(farm, e.farm) <= SPRAY.driftRadiusKm)
}

/** Reuses the stored answer for an identical photo; otherwise asks the model and stores the answer. */
async function analysePhoto(image: Buffer, mime: string, diseases: Parameters<typeof analyseWithGemini>[2]): Promise<{ result: VisionResult | null; usage: VisionUsage | null; cached: boolean; model: string | null }> {
  const key = process.env.GEMINI_API_KEY ? visionCacheKey(image, diseases) : null
  if (key) {
    const hit = await db.visionCache.findUnique({ where: { key } }).catch(() => null)
    const parsed = hit && visionSchema.safeParse(hit.resultJson)
    if (parsed?.success) return { result: parsed.data, usage: null, cached: true, model: hit?.model ?? visionModel() }
  }
  const { result, usage, model } = await analyseWithGemini(image, mime, diseases)
  // A backup model's answer is not stored: the next scan of this photo should get the main model again.
  if (key && result && model === visionModel()) await db.visionCache.upsert({ where: { key }, update: {}, create: { key, model, resultJson: JSON.parse(JSON.stringify(result)) } }).catch(() => null)
  return { result, usage, cached: false, model }
}

/** Runs a step and records how long it took, for the "how this was made" card. */
function timed<T>(stages: { name: string; ms: number }[], name: string, work: Promise<T>): Promise<T> {
  const started = Date.now()
  return work.finally(() => stages.push({ name, ms: Date.now() - started }))
}

/** Gathers the evidence, asks the engine, stores the result. The caller has checked ownership. */
export async function runScan(userId: string, farm: Farm, image: { bytes: Buffer; mime: string; ext: string }, consentShare: boolean, answers: { suddenOnset: boolean | null; spreading: boolean | null }) {
  const now = new Date()
  const diseases = await db.disease.findMany()
  const stages: { name: string; ms: number }[] = []
  // Earlier findings on this plot count only when a person made them (an officer's label, or the officer or
  // lab result the farmer entered). The app's own past scores never count: that would let it confirm itself.
  const found = (cause: string, days: number) => db.scan.count({ where: { farmId: farm.id, isDemoData: false, officerCause: cause, createdAt: { gte: daysAgo(now, days) } } })

  const [{ result: vision, usage, cached, model: photoModel }, weather, sources, zone, survey, drift, confirmedChemical30d, confirmedMetal90d, waterTest, diseaseNearby] = await Promise.all([
    timed(stages, 'Photo analysis', analysePhoto(image.bytes, image.mime, diseases)),
    timed(stages, 'Weather, last 7 days', getWeather(farm.lat, farm.lng)),
    db.factory.findMany(),
    db.zoneRisk.findUnique({ where: { district: farm.district } }),
    db.survey.findUnique({ where: { farmId_weekIso: { farmId: farm.id, weekIso: isoWeek(now) } } }),
    neighbourDrift(farm, now),
    found('abiotic', 30),
    found('heavy_metal', 90),
    latestWaterTest(farm.id, now),
    confirmedDiseaseNearby(farm, now),
  ])

  const best = vision ? consistentCandidate(vision.candidates, vision) : undefined
  const disease = best && diseases.find((d) => d.id === best.disease_id) // unknown ids are dropped
  const photo: Photo = {
    isRiceLeaf: vision?.is_rice_leaf ?? null,
    usable: vision?.usable ?? false,
    burnPattern: vision?.burn_pattern ?? 0,
    features: vision && vision.usable && vision.is_rice_leaf ? {
      signs_present: vision.signs_present, lesion_margin: vision.lesion_margin, tip_or_margin_burn: vision.tip_or_margin_burn,
      interveinal_chlorosis: vision.interveinal_chlorosis, multi_species_damage_visible: vision.multi_species_damage_visible,
    } : null,
    disease: disease ? { ...disease, confidence: best!.confidence } : null,
  }

  const plumeSources = sources.map((s) => ({ ...s, activeMonths: s.activeMonths as number[] }))
  const engineStart = Date.now()
  const { verdict, exposure, second } = diagnose({
    field: farm,
    sources: plumeSources,
    weather: weather.hours,
    saturationDose: EXPOSURE.osmSaturationDose,
    now,
    photo,
    canalContaminated: farm.canalContaminated,
    soilPh: farm.soilPh,
    arsenicRisk: (zone?.arsenicRisk ?? null) as MetalInput['arsenicRisk'],
    neighbourSameProblem: farm.neighbourSameProblem || Boolean(survey?.neighbourSame),
    smokeSeen: survey?.smokeSeen ?? false,
    smokeFrequency: survey?.smokeFrequency as 'once' | 'several' | 'daily' | null | undefined,
    smokeNear: survey?.smokeNear,
    waterOdour: survey?.waterOdour,
    fishKill: survey?.fishKill,
    arsenicReportedUnsafe: survey?.arsenicTest === 'unsafe',
    yellowing: survey?.yellowing as 'none' | 'tips' | 'between_veins' | null | undefined,
    waterColorChange: survey?.waterColorChange ?? false,
    neighbourDrift: drift || Boolean(survey?.neighbourSprayed && now.getTime() - survey.createdAt.getTime() <= SPRAY.driftHours * 3_600_000),
    confirmedChemical30d,
    confirmedMetal90d,
    waterTest,
    ...answers,
    confirmedDiseaseNearby: diseaseNearby,
  })

  stages.push({ name: 'Smoke, metal and disease scoring', ms: Date.now() - engineStart })
  const imagePath = await saveImage(image.bytes, image.ext)
  try {
    return await db.scan.create({
      data: {
        userId,
        farmId: farm.id,
        consentShare,
        imagePath,
        visionJson: vision ?? undefined,
        tokensIn: usage?.tokensIn,
        tokensOut: usage?.tokensOut,
        visionMs: usage?.ms,
        bioticScore: verdict.detection_scores.biotic.percentage / 100,
        abioticScore: verdict.detection_scores.abiotic.percentage / 100,
        metalScore: verdict.detection_scores.heavy_metal.percentage / 100,
        primaryCause: verdict.primary_cause,
        secondaryCause: verdict.secondary_cause,
        confidence: verdict.confidence,
        abstained: verdict.primary_cause === 'unknown',
        spraySuppressed: verdict.spray_suppressed,
        overrides: verdict.trace.overrides,
        // Stored with its inputs' provenance so the result page can say what was and was not available.
        trace: JSON.parse(JSON.stringify({
          verdict,
          sources: exposure.sources.slice(0, 3),
          weatherAt: weather.fetchedAt,
          surveyed: Boolean(survey),
          photoAnalysed: vision !== null,
          photoCached: cached,
          photoModel,
          second,
          stages,
          replay: weather.fetchedAt ? buildReplay(farm, plumeSources, weather.hours, now) : undefined,
        } satisfies Omit<StoredTrace, 'weatherAt'> & { weatherAt: Date | null })),
        verdictBn: verdict.final_diagnosis,
        remedyBn: verdict.remedy_bn,
      },
    })
  } catch (error) {
    await deleteImage(imagePath) // no record points at this photo, so do not keep it
    throw error
  }
}
