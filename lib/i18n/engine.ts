/**
 * Bangla for the English phrases the engine stores with a scan. Translating on display keeps the stored
 * record (and its hash) unchanged, and lets older scans be read in either language.
 * An unknown phrase is shown in English; a test covers every phrase the engine can produce.
 */
import { num, type Lang } from './text'

const BN: Record<string, string> = {
  // smoke or chemical
  'Wind carried smoke from nearby sources': 'বাতাস আশপাশের উৎস থেকে ধোঁয়া এনেছে',
  'Burn pattern visible in the photo': 'ছবিতে পোড়া দাগ দেখা যাচ্ছে',
  'Irrigation canal marked contaminated': 'সেচের খাল দূষিত বলে চিহ্নিত',
  'Smoke seen this week': 'এ সপ্তাহে ধোঁয়া দেখা গেছে',
  'Smoke source within 500 m': '৫০০ মিটারের মধ্যে ধোঁয়ার উৎস',
  'Irrigation water smells of chemicals or sewage': 'সেচের পানিতে রাসায়নিক বা নর্দমার গন্ধ',
  'Fish died nearby': 'আশপাশে মাছ মারা গেছে',
  'Leaf tips yellowing or burning': 'পাতার আগা হলুদ হচ্ছে বা পুড়ছে',
  'Spraying within 500 m in the last 6 hours': 'গত ৬ ঘণ্টায় ৫০০ মিটারের মধ্যে স্প্রে হয়েছে',
  'Water colour changed': 'পানির রং বদলেছে',
  'Neighbours report the same damage': 'প্রতিবেশীরাও একই ক্ষতির কথা বলছেন',
  'Smoke or chemical damage confirmed here before': 'এই জমিতে আগে ধোঁয়া বা রাসায়নিকের ক্ষতি নিশ্চিত হয়েছে',
  // heavy metal
  'District arsenic category': 'জেলার আর্সেনিক শ্রেণি',
  'Acidic soil': 'মাটি অম্লীয়',
  'Lab test: irrigation water above the FAO limit': 'পরীক্ষাগারের ফল: সেচের পানি FAO-র সীমার উপরে',
  'Lab test: irrigation water near the arsenic level that can harm rice': 'পরীক্ষাগারের ফল: পানির আর্সেনিক ধানের ক্ষতির মাত্রার কাছাকাছি',
  'Metal damage confirmed here before': 'এই জমিতে আগে ভারী ধাতুর ক্ষতি নিশ্চিত হয়েছে',
  'You reported a water test with arsenic': 'আপনি জানিয়েছেন পানির পরীক্ষায় আর্সেনিক পাওয়া গেছে',
  'Yellowing between the veins': 'শিরার মাঝে হলুদ ভাব',
  'Metal-using industry nearby': 'আশপাশে ধাতু ব্যবহারকারী শিল্প',
  // disease
  'Symptoms in the photo match a disease': 'ছবির লক্ষণ রোগের সাথে মেলে',
  'Humid, wet week favours disease': 'আর্দ্র, ভেজা সপ্তাহ রোগের অনুকূল',
  'An officer confirmed disease nearby this month': 'এই মাসে কাছাকাছি জমিতে কৃষি কর্মকর্তা রোগ নিশ্চিত করেছেন',
  // safety rules and reasons for "not sure"
  'Strong smoke or chemical evidence: spraying blocked': 'ধোঁয়া বা রাসায়নিকের জোরালো প্রমাণ: স্প্রে বন্ধ',
  'Heavy-metal risk high: spraying blocked': 'ভারী ধাতুর ঝুঁকি বেশি: স্প্রে বন্ধ',
  'Heavy-metal risk critical: spraying blocked': 'ভারী ধাতুর ঝুঁকি অত্যন্ত বেশি: স্প্রে বন্ধ',
  'Field was downwind of a pollution source: spraying blocked': 'জমি দূষণ উৎসের ভাটিতে ছিল: স্প্রে বন্ধ',
  'The photo could not be analysed': 'ছবিটি বিশ্লেষণ করা যায়নি',
  'This does not look like a rice leaf': 'এটি ধানের পাতা বলে মনে হচ্ছে না',
  'The photo is too unclear': 'ছবিটি অস্পষ্ট',
  'No cause has enough evidence': 'কোনো কারণের পক্ষে যথেষ্ট প্রমাণ নেই',
  'Two causes are too close to separate': 'দুটি কারণ এত কাছাকাছি যে আলাদা করা যাচ্ছে না',
  'Disease signs and high metal risk: reported together': 'রোগের লক্ষণ ও ভারী ধাতুর উচ্চ ঝুঁকি: দুটোই জানানো হলো',
  // spray weather
  'Pollution evidence: do not spray': 'দূষণের প্রমাণ আছে: স্প্রে করবেন না',
  'Sprayed less than 72 hours ago': '৭২ ঘণ্টার কম আগে স্প্রে করা হয়েছে',
  'Too windy': 'বাতাস বেশি',
  'Rain within 24 hours': '২৪ ঘণ্টার মধ্যে বৃষ্টি',
  'no daylight hours in the forecast': 'পূর্বাভাসে দিনের আলোর কোনো সময় নেই',
  // second opinion
  'Spores, ooze or insects visible': 'স্পোর, রস বা পোকা দেখা যাচ্ছে',
  'No spores, ooze or insects visible': 'স্পোর, রস বা পোকা দেখা যাচ্ছে না',
  'Lesion edge: defined with halo': 'দাগের কিনারা স্পষ্ট, চারপাশে বলয়',
  'Lesion edge: defined no halo': 'দাগের কিনারা স্পষ্ট, বলয় নেই',
  'Lesion edge: sharp bleached': 'দাগের কিনারা ধারালো ও ফ্যাকাশে সাদা',
  'Lesion edge: diffuse': 'দাগের কিনারা ছড়ানো',
  'Tips or edges burnt': 'আগা বা কিনারা পোড়া',
  'Tips and edges not burnt': 'আগা ও কিনারা পোড়া নয়',
  'No yellowing between the veins': 'শিরার মাঝে হলুদ ভাব নেই',
  'Other plants damaged too': 'অন্য গাছেরও ক্ষতি হয়েছে',
  'Only the rice is damaged': 'শুধু ধানের ক্ষতি হয়েছে',
  'Humid, wet week': 'আর্দ্র, ভেজা সপ্তাহ',
  'Water test above the limit': 'পানির পরীক্ষা সীমার উপরে',
  'Water test near the limit': 'পানির পরীক্ষা সীমার কাছাকাছি',
  'Area arsenic risk high': 'এলাকায় আর্সেনিক ঝুঁকি বেশি',
  'Area arsenic risk medium': 'এলাকায় আর্সেনিক ঝুঁকি মাঝারি',
  'Irrigates from a contaminated canal': 'দূষিত খাল থেকে সেচ',
  'Appeared within a day or two': 'এক-দুই দিনের মধ্যে দেখা দিয়েছে',
  'Came on slowly': 'ধীরে ধীরে হয়েছে',
  'Still spreading': 'এখনও ছড়াচ্ছে',
  'Not spreading': 'ছড়াচ্ছে না',
  'Look at the lesions with a hand lens for spores or bacterial ooze before any treatment.': 'চিকিৎসার আগে আতশ কাচ দিয়ে দাগে স্পোর বা ব্যাকটেরিয়ার রস আছে কিনা দেখুন।',
  'Check weeds and other plants on the side facing the smoke source: if they are scorched too, it is smoke or chemical damage.': 'ধোঁয়ার উৎসের দিকের আগাছা ও অন্য গাছ দেখুন: সেগুলোও ঝলসে থাকলে এটি ধোঁয়া বা রাসায়নিকের ক্ষতি।',
  'Have the irrigation water and soil tested by a laboratory.': 'সেচের পানি ও মাটি পরীক্ষাগারে পরীক্ষা করান।',
  'Do not spray. Photograph the same leaves again in 3 days and see whether the damage spreads.': 'স্প্রে করবেন না। ৩ দিন পরে একই পাতার ছবি আবার তুলে দেখুন ক্ষতি বাড়ছে কিনা।',
  // timing steps
  'Photo analysis': 'ছবি বিশ্লেষণ',
  'Weather, last 7 days': 'গত ৭ দিনের আবহাওয়া',
  'Smoke, metal and disease scoring': 'ধোঁয়া, ধাতু ও রোগের হিসাব',
}

export function engineText(lang: Lang, english: string): string {
  if (lang !== 'bn') return english
  const index = english.match(/^Smoke exposure index (\d+) of 100$/)
  if (index) return `ধোঁয়ার মাত্রা ১০০-তে ${num('bn', Number(index[1]))}`
  return BN[english] ?? english
}
