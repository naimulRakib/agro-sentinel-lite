/** Keyword routing for spoken or typed questions. Deterministic: no model guesses what the farmer meant. */
const INTENTS = [
  // Order matters: "which medicine for this spot?" is a spraying question, so spray comes before scan.
  { id: 'spray', href: '/dashboard#spray', words: ['স্প্রে', 'ওষুধ', 'ঔষধ', 'কীটনাশক', 'ছত্রাকনাশক', 'spray', 'medicine'] },
  { id: 'weather', href: '/dashboard', words: ['আবহাওয়া', 'বৃষ্টি', 'বাতাস', 'তাপমাত্রা', 'weather', 'rain', 'wind'] },
  { id: 'survey', href: '/survey', words: ['ধোঁয়া', 'ধোয়া', 'প্রশ্ন', 'জরিপ', 'smoke', 'survey'] },
  { id: 'farm', href: '/farm/setup', words: ['জমি যোগ', 'নতুন জমি', 'add plot', 'add farm'] },
  { id: 'scan', href: '/scan', words: ['ছবি', 'পাতা', 'রোগ', 'দাগ', 'হলুদ', 'পোড়া', 'পরীক্ষা', 'leaf', 'disease', 'scan', 'photo'] },
] as const

export function routeQuestion(text: string): (typeof INTENTS)[number] | null {
  // NFC so that the two ways of typing য় and ড় compare equal.
  const t = text.normalize('NFC').toLowerCase()
  return INTENTS.find((i) => i.words.some((w) => t.includes(w.normalize('NFC')))) ?? null
}
