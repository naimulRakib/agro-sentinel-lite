/**
 * What a farmer should test or watch on a plot, from what we know about it. Each item names
 * the knowledge passage behind it. Rules, not predictions: nothing here says a field IS polluted.
 */
export interface PlotFacts {
  irrigationSource: string
  canalContaminated: boolean
  arsenicRisk: 'low' | 'medium' | 'high' | null
  soilPh: number | null
  exposureLevel: number | null
  /** Latest lab result for irrigation water, if any. */
  waterTest?: 'ok' | 'watch' | 'over' | null
  /** Three or more smoke or metal scan results on this plot in 30 days. */
  repeatedPattern?: boolean
  /** Distance to the nearest mapped source of each type, km. */
  nearestKm: Partial<Record<'brick_kiln' | 'tannery' | 'dyeing' | 'textile' | 'other', number>>
}

export interface PlanItem {
  id: string
  priority: 'high' | 'medium' | 'low'
  en: string
  bn: string
  sources: string[]
}

const WET_INDUSTRY_KM = 3
const KILN_KM = 1

export function plotPlan(f: PlotFacts): PlanItem[] {
  const items: PlanItem[] = []
  const wetIndustry = Math.min(f.nearestKm.tannery ?? Infinity, f.nearestKm.dyeing ?? Infinity)

  if (f.waterTest === 'over' || f.waterTest === 'watch') {
    items.push({
      id: 'water-over', priority: f.waterTest === 'over' ? 'high' : 'medium',
      en: f.waterTest === 'over'
        ? 'Your water test is above the FAO limit for irrigation water. Show the result to the Upazila agriculture officer before the next irrigation, and have soil and grain tested.'
        : 'Your water test shows arsenic at a level FAO notes can harm rice. Show the result to the Upazila agriculture officer.',
      bn: f.waterTest === 'over'
        ? 'আপনার পানির পরীক্ষার ফল সেচের পানির জন্য FAO-র সীমার উপরে। পরের সেচের আগে ফলটি উপজেলা কৃষি কর্মকর্তাকে দেখান এবং মাটি ও চাল পরীক্ষা করান।'
        : 'আপনার পানিতে আর্সেনিক এমন মাত্রায় আছে যা ধানের ক্ষতি করতে পারে বলে FAO জানিয়েছে। ফলটি উপজেলা কৃষি কর্মকর্তাকে দেখান।',
      sources: ['fao-irrigation-limits', 'water-standards'],
    })
  }
  if (f.canalContaminated || wetIndustry <= WET_INDUSTRY_KM) {
    items.push({
      id: 'metal-test', priority: f.canalContaminated ? 'high' : 'medium',
      en: f.canalContaminated
        ? 'Waste reaches your irrigation water. Have soil and grain tested for chromium, cadmium and lead before selling or eating the rice.'
        : `A tannery or dyeing works is mapped within ${WET_INDUSTRY_KM} km. Ask for a soil test for chromium and cadmium.`,
      bn: f.canalContaminated
        ? 'সেচের পানিতে বর্জ্য আসে। চাল বিক্রি বা খাওয়ার আগে মাটি ও চালে ক্রোমিয়াম, ক্যাডমিয়াম ও সীসা পরীক্ষা করান।'
        : `${WET_INDUSTRY_KM} কিমির মধ্যে ট্যানারি বা রং কারখানা আছে। মাটিতে ক্রোমিয়াম ও ক্যাডমিয়াম পরীক্ষা করান।`,
      sources: ['tannery-soil', 'industrial-rice-metals'],
    })
  }
  if (f.irrigationSource === 'tubewell' && f.arsenicRisk && f.arsenicRisk !== 'low') {
    items.push({
      id: 'arsenic-water', priority: f.arsenicRisk === 'high' ? 'high' : 'medium',
      en: 'Your area has an arsenic risk and you irrigate from a tubewell. Get the tubewell tested. If it carries arsenic, ask the officer about alternate wetting and drying, which lowers arsenic in grain but can raise cadmium.',
      bn: 'আপনার এলাকায় আর্সেনিকের ঝুঁকি আছে, সেচ নলকূপ থেকে। নলকূপের পানি পরীক্ষা করান। আর্সেনিক থাকলে পালাক্রমে ভেজানো-শুকানো (AWD) নিয়ে কর্মকর্তার সাথে কথা বলুন; এতে আর্সেনিক কমে, কিন্তু ক্যাডমিয়াম বাড়তে পারে।',
      sources: ['water-standards', 'awd-arsenic', 'awd-severity'],
    })
  }
  if (f.irrigationSource === 'tubewell' && !f.arsenicRisk) {
    items.push({
      id: 'tubewell-test', priority: 'low',
      en: 'You irrigate from a tubewell. We have no arsenic record for your district, so we cannot say if it is a concern. A water test through DPHE\'s laboratories tells you; enter the result on the plot page.',
      bn: 'আপনি নলকূপ থেকে সেচ দেন। আপনার জেলার আর্সেনিকের তথ্য আমাদের কাছে নেই, তাই ঝুঁকি আছে কিনা বলতে পারছি না। জনস্বাস্থ্য প্রকৌশল অধিদপ্তরের ল্যাবে পানি পরীক্ষা করালে জানা যাবে; ফল জমির পাতায় লিখুন।',
      sources: ['water-standards'],
    })
  }
  if ((f.exposureLevel ?? 0) >= 0.5 || (f.nearestKm.brick_kiln ?? Infinity) <= KILN_KM) {
    items.push({
      id: 'kiln-record', priority: 'medium',
      en: 'Smoke from mapped kilns or industry often reaches this plot. Note the dates you see smoke and damage, and check weeds on that side for the same burn before buying any spray.',
      bn: 'ম্যাপে থাকা ইটভাটা বা কারখানার ধোঁয়া প্রায়ই এই জমিতে আসে। ধোঁয়া ও ক্ষতির তারিখ লিখে রাখুন, আর স্প্রে কেনার আগে ওই পাশের আগাছায় একই পোড়া আছে কিনা দেখুন।',
      sources: ['kiln-vegetation', 'smoke-vs-disease'],
    })
  }
  if (f.repeatedPattern) {
    items.push({
      id: 'repeat-record', priority: 'medium',
      en: 'Scans on this plot pointed to smoke, chemical or metal damage three or more times this month. Keep the dated PDF reports and show them to the Upazila agriculture officer.',
      bn: 'এই মাসে এই জমির স্ক্যানে তিনবার বা বেশি ধোঁয়া, রাসায়নিক বা ধাতুর ক্ষতির ইঙ্গিত এসেছে। তারিখসহ PDF রিপোর্টগুলো রেখে উপজেলা কৃষি কর্মকর্তাকে দেখান।',
      sources: ['smoke-vs-disease'],
    })
  }
  if (f.soilPh === null) {
    items.push({
      id: 'soil-test', priority: 'low',
      en: 'No soil test is recorded for this plot. A test gives pH and nutrients; record the pH here afterwards.',
      bn: 'এই জমির মাটি পরীক্ষার তথ্য নেই। পরীক্ষায় পিএইচ ও পুষ্টি জানা যায়; পরে পিএইচ এখানে লিখুন।',
      sources: ['soil-test'],
    })
  }
  const order = { high: 0, medium: 1, low: 2 }
  return items.sort((a, b) => order[a.priority] - order[b.priority])
}
