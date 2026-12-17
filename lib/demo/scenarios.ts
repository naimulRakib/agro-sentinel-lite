/**
 * Scripted scenarios for /demo. Photo findings, weather and survey answers are
 * written by hand (no AI, no network); the engine that judges them is the real one.
 */
import type { Evidence, Photo, WeatherHour } from '../engine/pipeline'

export const NOW = new Date('2026-12-14T06:00:00Z')
export const field = { lat: 23.858, lng: 90.266 }
export const kiln = { id: 'demo-kiln', name: 'Illustrative brick kiln, south', type: 'brick_kiln', lat: 23.85, lng: 90.266, baseLoad: 1.2, coneDeg: 45 }

export const week = (fromDeg: number, speedKmh: number, humidity: number, rainMm: number): WeatherHour[] =>
  Array.from({ length: 168 }, (_, i) => ({
    time: new Date(NOW.getTime() - (i + 1) * 3_600_000).toISOString(), // the 168 hours before the scan
    fromDeg, speedKmh, humidity, temperatureC: 24, precipitationMm: i % 24 === 0 ? rainMm : 0,
  }))

export const base = {
  field, now: NOW, canalContaminated: false, soilPh: null, arsenicRisk: 'low', neighbourSameProblem: false,
  smokeSeen: false, waterColorChange: false, neighbourDrift: false, confirmedChemical30d: 0, confirmedMetal90d: 0,
} satisfies Partial<Evidence>

export const photo = (p: Partial<Photo>): Photo => ({ isRiceLeaf: true, usable: true, burnPattern: 0, disease: null, ...p })

export const SCENARIOS: { id: string; title: string; story: string; evidence: Evidence }[] = [
  { id: 'kiln', title: 'Burnt leaf tips beside a brick kiln', story: 'South wind all week carried smoke from the kiln to the field.',
    evidence: { ...base, sources: [kiln], weather: week(180, 6, 70, 0), smokeSeen: true, neighbourSameProblem: true, photo: photo({ burnPattern: 0.9, features: { signs_present: false, lesion_margin: 'sharp_bleached', tip_or_margin_burn: true, multi_species_damage_visible: true } }) } },
  { id: 'blast', title: 'Eye-shaped spots in a humid week', story: 'Humid, rainy week. The wind blew the smoke away from the field.',
    evidence: { ...base, sources: [kiln], weather: week(0, 8, 90, 4),
      photo: photo({ features: { signs_present: true, lesion_margin: 'defined_with_halo', tip_or_margin_burn: false }, disease: { nameBn: 'ব্লাস্ট রোগ', remedyBn: 'ইউরিয়া একবারে বেশি না দিয়ে কয়েক ভাগে দিন, জমিতে পানি ধরে রাখুন। ওষুধ দেওয়ার আগে উপজেলা কৃষি কর্মকর্তার পরামর্শ নিন।', canMimicPollution: false, confidence: 0.86 } }) } },
  { id: 'unclear', title: 'Yellowing with mixed evidence', story: 'A weak disease match and weak pollution signs. The honest answer is "not sure".',
    evidence: { ...base, sources: [], weather: week(0, 8, 70, 0), canalContaminated: true, smokeSeen: true,
      photo: photo({ burnPattern: 0.6, features: { signs_present: false, lesion_margin: 'defined_no_halo', tip_or_margin_burn: true }, disease: { nameBn: 'বাদামি দাগ রোগ', remedyBn: '', canMimicPollution: true, confidence: 0.55 } }) } },
]
