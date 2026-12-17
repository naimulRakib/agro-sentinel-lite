/**
 * A complaint letter to the Department of Environment, built only from what a scan recorded.
 * Fixed Bangla text, no AI: it must never state more than the evidence does, and it accuses no one.
 */
import { decimalsToBigha } from './polygon'
export interface ComplaintInput {
  district: string
  lat: number
  lng: number
  areaDecimal: number
  farmerName: string
  scannedAt: Date
  today: Date
  primaryCause: string
  abstained: boolean
  /** Mapped sites the wind passed over before reaching the plot, strongest first. */
  sources: { name: string; distanceKm: number; hoursDownwind: number }[]
}

export interface Complaint {
  date: string
  to: string[]
  subject: string
  body: string[]
  sources: string[]
  sourcesNote: string | null
  requests: string[]
}

export const COMPLAINT_SOURCES = 3

export const bn = (n: number, digits = 0) => n.toLocaleString('bn-BD', { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false })
const bnDate = (d: Date) => d.toLocaleDateString('bn-BD', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'long', year: 'numeric' })

/** The kind of site in Bangla, read from the mapped name. */
export function siteKind(name: string): string {
  if (/brick|ইট/i.test(name)) return 'ইটভাটা'
  if (/tanner|leather/i.test(name)) return 'ট্যানারি'
  if (/dye|textile/i.test(name)) return 'ডাইং বা টেক্সটাইল কারখানা'
  return 'শিল্প স্থাপনা'
}

const DISTRICT_BN: Record<string, string> = { dhaka: 'ঢাকা', gazipur: 'গাজীপুর', narayanganj: 'নারায়ণগঞ্জ', narsingdi: 'নরসিংদী', manikganj: 'মানিকগঞ্জ', munshiganj: 'মুন্সিগঞ্জ', tangail: 'টাঙ্গাইল', mymensingh: 'ময়মনসিংহ', other: 'অন্যান্য' }
/** Farmers type the district, so an unknown spelling is kept as typed. */
export const districtBn = (name: string) => DISTRICT_BN[name.trim().toLowerCase()] ?? name

/** Generic mapped names carry only a map id; real names are kept. */
function siteLabel(name: string): string {
  const id = name.match(/^(?:Brick kiln|Industrial site|Chimney|Works|Factory) \(([a-z]+\/\d+)\)$/i)?.[1]
  return `${siteKind(name)} (${id ? `মানচিত্র আইডি ${id}` : name})`
}

/** A complaint only makes sense for a scan that pointed to pollution. */
export const canComplain = (s: { primaryCause: string; abstained: boolean }) => !s.abstained && (s.primaryCause === 'abiotic' || s.primaryCause === 'heavy_metal')

export function complaint(i: ComplaintInput): Complaint | null {
  if (!canComplain(i)) return null
  const metal = i.primaryCause === 'heavy_metal'
  const sources = i.sources.slice(0, COMPLAINT_SOURCES).map((s) => `${siteLabel(s.name)}: জমি থেকে প্রায় ${bn(s.distanceKm, 1)} কিমি; আগের ৭ দিনে ${bn(s.hoursDownwind)} ঘণ্টা বাতাস ঐ দিক থেকে জমিতে এসেছে।`)
  return {
    date: bnDate(i.today),
    to: ['বরাবর', 'উপপরিচালক / সহকারী পরিচালক', `পরিবেশ অধিদপ্তর, ${districtBn(i.district)} জেলার জন্য দায়িত্বপ্রাপ্ত কার্যালয়`],
    subject: metal ? 'ধানের জমিতে ভারী ধাতু দূষণের আশঙ্কা: পানি ও মাটি পরীক্ষার আবেদন' : 'ধোঁয়া বা রাসায়নিকে ধানের ক্ষতির আশঙ্কা: সরেজমিন পরিদর্শনের আবেদন',
    body: [
      'জনাব,',
      `আমি ${i.farmerName}, ${districtBn(i.district)} এলাকার একজন কৃষক। আমার ${bn(i.areaDecimal)} শতাংশ (প্রায় ${bn(decimalsToBigha(i.areaDecimal), 2)} বিঘা) ধানের জমির অবস্থান ${bn(i.lat, 4)}° উত্তর, ${bn(i.lng, 4)}° পূর্ব।`,
      metal
        ? `${bnDate(i.scannedAt)} তারিখে ফসল পরীক্ষা করলে AgroSentinel অ্যাপের প্রাথমিক যাচাইয়ে ভারী ধাতুজনিত চাপের আশঙ্কা পাওয়া যায়।`
        : `${bnDate(i.scannedAt)} তারিখে ধানের পাতায় ক্ষতি দেখে পরীক্ষা করলে AgroSentinel অ্যাপের প্রাথমিক যাচাইয়ে ধোঁয়া বা রাসায়নিকজনিত ক্ষতির আশঙ্কা পাওয়া যায়।`,
      'এটি কোনো পরীক্ষাগারের ফলাফল নয়। বিষয়টি যাচাই করার জন্য আপনার দপ্তরের সহায়তা প্রয়োজন।',
    ],
    sources,
    sourcesNote: sources.length ? 'মানচিত্রে চিহ্নিত এই স্থাপনাগুলো বাতাসের উজানে ছিল। এতে প্রমাণ হয় না যে এগুলোই ক্ষতির কারণ, বা এগুলো তখন চালু ছিল।' : null,
    requests: [
      metal ? 'সেচের পানি, মাটি ও ধানের নমুনা সংগ্রহ করে ভারী ধাতু পরীক্ষা করা।' : 'জমি ও আশপাশ সরেজমিনে পরিদর্শন করা এবং প্রয়োজন হলে নমুনা পরীক্ষা করা।',
      metal ? 'দূষিত বর্জ্য পানির উৎস পাওয়া গেলে আইন অনুযায়ী ব্যবস্থা নেওয়া।' : 'আশপাশের স্থাপনাগুলোর নির্গমন যাচাই করে আইন অনুযায়ী ব্যবস্থা নেওয়া।',
      'পরিদর্শন বা পরীক্ষার ফলাফল আমাকে লিখিতভাবে জানানো।',
    ],
  }
}
