/**
 * Rules the assistant's answer must pass. They are enforced here, in code, because a prompt
 * alone cannot be relied on: no product names, no doses, and a blocked spray is stated whenever spraying comes up.
 */
const CHEMICALS = [
  'tricyclazole', 'carbendazim', 'hexaconazole', 'propiconazole', 'azoxystrobin', 'tebuconazole', 'mancozeb', 'isoprothiolane',
  'validamycin', 'kasugamycin', 'streptomycin', 'copper oxychloride', 'imidacloprid', 'cypermethrin', 'chlorpyrifos', 'carbofuran',
  'trooper', 'nativo', 'amistar', 'tilt', 'contaf', 'bavistin', 'virtako',
  'ট্রাইসাইক্লাজল', 'কার্বেন্ডাজিম', 'হেক্সাকোনাজল', 'প্রোপিকোনাজল', 'ম্যানকোজেব', 'ট্রুপার', 'নাটিভো', 'এমিস্টার',
]

/** An amount followed by a unit of a chemical measure, in Latin or Bangla digits. */
const METAL_WORDS = /arsenic|cadmium|chromium|lead\b|আর্সেনিক|ক্যাডমিয়াম|ক্রোমিয়াম|সীসা/
/** A concentration limit for a metal in water ("0.10 mg/L arsenic") is a fact about water, not a dose. */
const WATER_CONCENTRATION = /[0-9০-৯]+(?:[.,][0-9০-৯]+)?\s*(?:mg\/l\b|(?:মিলিগ্রাম|মিগ্রা)\s*(?:\/|প্রতি)?\s*(?:লিটার|লি\b))/gi

const DOSE = /[0-9০-৯]+(?:[.,][0-9০-৯]+)?\s*(?:ml\b|mg\b|g\b|gm\b|gram|litre|liter|l\b|cc\b|মিলি|গ্রাম|লিটার|সিসি|চা\s*চামচ)/i

export const SPRAY_BLOCKED = 'এখন স্প্রে করবেন না: দূষণের প্রমাণ আছে।'
export const REFERRAL = 'ওষুধের নাম বা মাত্রা আমি বলি না। উপজেলা কৃষি কর্মকর্তার পরামর্শ নিন।'

const ABOUT_SPRAYING = /spray|pesticid|fungicid|medicine|স্প্রে|ওষুধ|ঔষধ|কীটনাশক|ছত্রাকনাশক|ছিটা/ // the warning is added only when the exchange is about this

export function guardAnswer(answer: string, sprayBlocked: boolean, question = ''): { text: string; violations: string[] } {
  const lower = answer.normalize('NFC').toLowerCase()
  const violations: string[] = []
  if (CHEMICALS.some((c) => new RegExp(`(?<![a-z])${c.normalize('NFC')}(?![a-z])`).test(lower))) violations.push('chemical_name')
  const checked = METAL_WORDS.test(lower) ? lower.replace(WATER_CONCENTRATION, '') : lower
  if (DOSE.test(checked)) violations.push('dose')
  // A violating answer is dropped whole rather than edited.
  const body = violations.length ? REFERRAL : answer.trim()
  const relevant = violations.length > 0 || ABOUT_SPRAYING.test(`${question} ${answer}`.normalize('NFC').toLowerCase())
  return { text: sprayBlocked && relevant ? `${SPRAY_BLOCKED}\n${body}` : body, violations }
}
