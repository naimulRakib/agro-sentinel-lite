/**
 * Reference and demo data.
 * - Pollution sources are not here: they come from OpenStreetMap (data/osm-sources.json).
 * - District arsenic categories are empty on purpose: the earlier values were placeholders with no source,
 *   and they changed scores and plans. Fill ZONES only from the DPHE/BGS 2001 survey (a CSV of 3,534
 *   boreholes in 61 districts is on the BGS website; BGS asks users to acknowledge it).
 * - Disease notes were checked on 2026-12-16 against the IRRI Rice Knowledge Bank fact sheets
 *   (knowledgebank.irri.org) and corrected where they went beyond them. They name no chemical
 *   or dose: the farmer is referred to the agriculture officer for that.
 */
const OFFICER = 'ওষুধ দেওয়ার আগে উপজেলা কৃষি কর্মকর্তার পরামর্শ নিন।'

export const DISEASES = [
  { id: 'blast', nameEn: 'Rice blast', nameBn: 'ব্লাস্ট রোগ', pathogenType: 'fungal', canMimicPollution: false,
    symptomsBn: 'পাতায় চোখের মতো দাগ, মাঝখানে ধূসর, কিনারা বাদামি।', differentiatorBn: 'দাগ চোখ বা মাকুর আকৃতির; আর্দ্র আবহাওয়ায় দ্রুত ছড়ায়।',
    remedyBn: `ইউরিয়া একবারে বেশি না দিয়ে কয়েক ভাগে দিন, জমিতে পানি ধরে রাখুন। ${OFFICER}` },
  { id: 'sheath_blight', nameEn: 'Sheath blight', nameBn: 'খোলপোড়া রোগ', pathogenType: 'fungal', canMimicPollution: false,
    symptomsBn: 'খোলে গোল বা লম্বাটে ধূসর-সবুজ দাগ।', differentiatorBn: 'পানির উপরের খোল থেকে শুরু হয়ে উপরে ওঠে।',
    remedyBn: `পরিমিত সার দিন, ঘন রোপণ এড়ান, আলের আগাছা পরিষ্কার রাখুন। ${OFFICER}` },
  { id: 'brown_spot', nameEn: 'Brown spot', nameBn: 'বাদামি দাগ রোগ', pathogenType: 'fungal', canMimicPollution: true,
    symptomsBn: 'পাতায় ছোট গোল বাদামি দাগ।', differentiatorBn: 'দাগ ছোট ও ছড়ানো, চারপাশে হলুদ বলয়; দুর্বল মাটিতে বেশি হয়।',
    remedyBn: `মাটি পরীক্ষা করে সুষম সার দিন। ${OFFICER}` },
  { id: 'bacterial_blight', nameEn: 'Bacterial leaf blight', nameBn: 'ব্যাকটেরিয়াজনিত পাতাপোড়া', pathogenType: 'bacterial', canMimicPollution: true,
    symptomsBn: 'পাতার আগা ও কিনারা থেকে ঢেউখেলানো হলুদ-সাদা পোড়া।', differentiatorBn: 'কাটা পাতা পরিষ্কার পানিতে ডুবালে ঘোলা ব্যাকটেরিয়া বের হয়।',
    remedyBn: `সুষম সার দিন, ইউরিয়া পরিমিত রাখুন, জমিতে পানি জমতে দেবেন না, আগাছা ও নাড়া পরিষ্কার করুন। ${OFFICER}` },
  { id: 'bacterial_streak', nameEn: 'Bacterial leaf streak', nameBn: 'ব্যাকটেরিয়াজনিত লালচে রেখা', pathogenType: 'bacterial', canMimicPollution: false,
    symptomsBn: 'শিরার মাঝে সরু স্বচ্ছ রেখা।', differentiatorBn: 'আলোর দিকে ধরলে রেখাগুলো স্বচ্ছ দেখায়।',
    remedyBn: `জমি ও আগাছা পরিষ্কার রাখুন, সুষম সার দিন, জমিতে পানি জমতে দেবেন না। ${OFFICER}` },
  { id: 'tungro', nameEn: 'Tungro', nameBn: 'টুংরো রোগ', pathogenType: 'viral', canMimicPollution: true,
    symptomsBn: 'পাতা বিবর্ণ, গাছ খাটো, কুশি কম।', differentiatorBn: 'সবুজ পাতা ফড়িংয়ের মাধ্যমে এক গাছ থেকে আরেক গাছে ছড়ায়।',
    remedyBn: `আক্রান্ত গাছ ভালো হয় না; আশপাশের জমির সাথে একসময়ে রোপণ করুন, ফসল কাটার পর নাড়া চাষ দিয়ে মাটিতে মিশিয়ে দিন, সবুজ পাতা ফড়িং লক্ষ্য করুন। ${OFFICER}` },
  { id: 'false_smut', nameEn: 'False smut', nameBn: 'লক্ষ্মীর গু (ভুয়া ঝুল)', pathogenType: 'fungal', canMimicPollution: false,
    symptomsBn: 'ধানের দানায় হলুদ থেকে কালচে গোল বল।', differentiatorBn: 'শুধু শীষের দানায় দেখা যায়, পাতায় নয়।',
    remedyBn: `আক্রান্ত শীষ সরান, পরের মৌসুমে পরিষ্কার বীজ নিন। ${OFFICER}` },
  { id: 'sheath_rot', nameEn: 'Sheath rot', nameBn: 'খোল পচা রোগ', pathogenType: 'fungal', canMimicPollution: false,
    symptomsBn: 'শীষ ঢেকে রাখা খোলে বাদামি পচা দাগ।', differentiatorBn: 'শীষ আংশিক বের হয় বা আটকে থাকে।',
    remedyBn: `ভালো বীজ নিন, সঠিক দূরত্বে রোপণ করুন, ফসল কাটার পর আক্রান্ত নাড়া সরান। ${OFFICER}` },
  { id: 'bakanae', nameEn: 'Bakanae', nameBn: 'বাকানি রোগ', pathogenType: 'fungal', canMimicPollution: false,
    symptomsBn: 'কিছু চারা অস্বাভাবিক লম্বা ও ফ্যাকাশে।', differentiatorBn: 'পাশের গাছের চেয়ে অনেক লম্বা ও সরু।',
    remedyBn: `পরিষ্কার বীজ নিন, লবণ-পানিতে ভিজিয়ে হালকা বীজ আলাদা করুন, বীজ শোধন করুন। ${OFFICER}` },
  { id: 'narrow_brown_spot', nameEn: 'Narrow brown leaf spot', nameBn: 'সরু বাদামি দাগ', pathogenType: 'fungal', canMimicPollution: false,
    symptomsBn: 'পাতার শিরা বরাবর সরু বাদামি দাগ।', differentiatorBn: 'দাগ খুব সরু ও লম্বা।',
    remedyBn: `পটাশ সার ঠিক রাখুন, জমি ও আশপাশের আগাছা পরিষ্কার রাখুন। ${OFFICER}` },
  { id: 'leaf_scald', nameEn: 'Leaf scald', nameBn: 'পাতা ঝলসানো রোগ', pathogenType: 'fungal', canMimicPollution: true,
    symptomsBn: 'পাতার আগায় ঢেউয়ের মতো পর্যায়ক্রমিক ঝলসানো দাগ।', differentiatorBn: 'ঝলসানো অংশে গাঢ়-হালকা ডোরা থাকে।',
    remedyBn: `অতিরিক্ত ইউরিয়া এড়ান। ${OFFICER}` },
  { id: 'stem_rot', nameEn: 'Stem rot', nameBn: 'কাণ্ড পচা রোগ', pathogenType: 'fungal', canMimicPollution: false,
    symptomsBn: 'পানির কাছে কাণ্ডে কালো দাগ, গাছ হেলে পড়ে।', differentiatorBn: 'কাণ্ড চিরলে ভেতরে ছোট কালো দানা দেখা যায়।',
    remedyBn: `জমির পানি মাঝে মাঝে নামিয়ে দিন, ফসল কাটার পর নাড়া সরান বা পচতে দিন। ${OFFICER}` },
]

export const ZONES: { district: string; arsenicRisk: 'low' | 'medium' | 'high'; knownMetals: string[] }[] = []

export const FARMS = [
  { name: 'Savar plot (demo)', district: 'Dhaka', lat: 23.858, lng: 90.266, areaDecimal: 33, irrigationSource: 'tubewell', canalContaminated: false },
  { name: 'Gazipur plot (demo)', district: 'Gazipur', lat: 23.999, lng: 90.42, areaDecimal: 50, irrigationSource: 'rain', canalContaminated: false },
  { name: 'Narayanganj plot (demo)', district: 'Narayanganj', lat: 23.66, lng: 90.52, areaDecimal: 40, irrigationSource: 'canal', canalContaminated: true },
]
