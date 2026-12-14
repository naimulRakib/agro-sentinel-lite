import ConditionTiles from '../components/ConditionTiles'
import ScanVerdict, { type VerdictInput } from '../components/ScanVerdict'
import { requireSession } from '@/lib/auth/session'

export const metadata = { title: 'Dashboard (sample data)' }

// Sample results that show how each cause is presented. Not real scans.
const SAMPLES: { title: string; result: VerdictInput }[] = [
  { title: 'Burn after brick-kiln smoke', result: {
    primary_cause: 'abiotic', final_diagnosis: 'রাসায়নিক পোড়া (ধোঁয়া)', spray_suppressed: true,
    reasoning_bn: 'পাতার আগা সাদা হয়ে পুড়েছে, কোনো ছত্রাকের দাগ নেই, এবং গত সপ্তাহে বাতাস ইটভাটার দিক থেকে এসেছে।',
    remedy_bn: 'ছত্রাকনাশক দেবেন না। সেচ দিন এবং ধোঁয়ার তারিখ লিখে রাখুন।',
    detection_scores: { biotic: { percentage: 12 }, abiotic: { percentage: 81 }, heavy_metal: { percentage: 20 } } } },
  { title: 'Rice blast in a humid week', result: {
    primary_cause: 'biotic', final_diagnosis: 'ধানের ব্লাস্ট রোগ',
    reasoning_bn: 'চোখের মতো দাগ, ধূসর কেন্দ্র ও বাদামি কিনারা; আর্দ্রতা ৯০% এর বেশি।',
    remedy_bn: 'কৃষি কর্মকর্তার সাথে নিশ্চিত হয়ে অনুমোদিত ছত্রাকনাশক দিন।',
    detection_scores: { biotic: { percentage: 78 }, abiotic: { percentage: 15 }, heavy_metal: { percentage: 8 } } } },
  { title: 'Chlorosis near an effluent canal', result: {
    primary_cause: 'heavy_metal', final_diagnosis: 'ভারী ধাতুর চাপ (সম্ভাব্য)', spray_suppressed: true,
    reasoning_bn: 'শিরার মাঝে হলুদ ভাব, গাছ খাটো, এবং সেচের পানি কারখানার নালা থেকে আসে।',
    remedy_bn: 'পরের চাষের আগে মাটি ও পানি পরীক্ষা করান।',
    detection_scores: { biotic: { percentage: 6 }, abiotic: { percentage: 30 }, heavy_metal: { percentage: 72 } } } },
]

export default async function Dashboard() {
  await requireSession()
  return (
    <main className="container-x grid gap-8 py-8">
      <header className="grid gap-1">
        <p className="eyebrow">Sample data</p>
        <h1 className="section-title">Farm dashboard</h1>
        <p className="text-[var(--ink-2)]">These conditions and scans are examples, built to show how results are presented.</p>
      </header>
      <ConditionTiles temperature={26} humidity={88} precipitationMm={4} windSpeedKmh={9} windFromDeg={135} maxTemperature={31} plumesActive={1} sourcesMonitored={6} />
      {SAMPLES.map((s) => (
        <section key={s.title} className="grid gap-3">
          <h2 className="text-[1.15rem] font-semibold">{s.title}</h2>
          <ScanVerdict result={s.result} />
        </section>
      ))}
    </main>
  )
}
