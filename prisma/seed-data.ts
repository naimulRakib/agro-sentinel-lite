/**
 * Reference and demo data.
 * - Factory names and positions are ILLUSTRATIVE, not real sites.
 * - District arsenic categories are placeholders until checked against the DPHE/BGS (2001) survey.
 * - Disease notes are drafts to be checked against BRRI extension material. They name no
 *   chemical or dose: the farmer is referred to the agriculture officer for that.
 */
const OFFICER = 'ওষুধ দেওয়ার আগে উপজেলা কৃষি কর্মকর্তার পরামর্শ নিন।'

export const DISEASES = [
  { id: 'blast', nameEn: 'Rice blast', nameBn: 'ব্লাস্ট রোগ', pathogenType: 'fungal', canMimicPollution: false,
    symptomsBn: 'পাতায় চোখের মতো দাগ, মাঝখানে ধূসর, কিনারা বাদামি।', differentiatorBn: 'দাগ চোখ বা মাকুর আকৃতির; আর্দ্র আবহাওয়ায় দ্রুত ছড়ায়।',
    remedyBn: `ইউরিয়া সার বন্ধ রাখুন, জমিতে পানি ধরে রাখুন। ${OFFICER}` },
  { id: 'sheath_blight', nameEn: 'Sheath blight', nameBn: 'খোলপোড়া রোগ', pathogenType: 'fungal', canMimicPollution: false,
    symptomsBn: 'খোলে গোল বা লম্বাটে ধূসর-সবুজ দাগ।', differentiatorBn: 'পানির উপরের খোল থেকে শুরু হয়ে উপরে ওঠে।',
    remedyBn: `ঘন রোপণ এড়ান, আক্রান্ত খড় সরান। ${OFFICER}` },
  { id: 'brown_spot', nameEn: 'Brown spot', nameBn: 'বাদামি দাগ রোগ', pathogenType: 'fungal', canMimicPollution: true,
    symptomsBn: 'পাতায় ছোট গোল বাদামি দাগ।', differentiatorBn: 'দাগ ছোট ও ছড়ানো, চারপাশে হলুদ বলয়; দুর্বল মাটিতে বেশি হয়।',
    remedyBn: `মাটি পরীক্ষা করে সুষম সার দিন। ${OFFICER}` },
  { id: 'bacterial_blight', nameEn: 'Bacterial leaf blight', nameBn: 'ব্যাকটেরিয়াজনিত পাতাপোড়া', pathogenType: 'bacterial', canMimicPollution: true,
    symptomsBn: 'পাতার আগা ও কিনারা থেকে ঢেউখেলানো হলুদ-সাদা পোড়া।', differentiatorBn: 'কাটা পাতা পরিষ্কার পানিতে ডুবালে ঘোলা ব্যাকটেরিয়া বের হয়।',
    remedyBn: `ঝড়ের পর ইউরিয়া দেবেন না, পানি নিষ্কাশন করুন। ${OFFICER}` },
  { id: 'bacterial_streak', nameEn: 'Bacterial leaf streak', nameBn: 'ব্যাকটেরিয়াজনিত লালচে রেখা', pathogenType: 'bacterial', canMimicPollution: false,
    symptomsBn: 'শিরার মাঝে সরু স্বচ্ছ রেখা।', differentiatorBn: 'আলোর দিকে ধরলে রেখাগুলো স্বচ্ছ দেখায়।',
    remedyBn: `ভেজা অবস্থায় জমিতে চলাফেরা কমান। ${OFFICER}` },
  { id: 'tungro', nameEn: 'Tungro', nameBn: 'টুংরো রোগ', pathogenType: 'viral', canMimicPollution: true,
    symptomsBn: 'পাতা হলুদ বা কমলা, গাছ খাটো।', differentiatorBn: 'গুচ্ছাকারে ছড়ায় এবং সবুজ পাতা ফড়িং দেখা যায়।',
    remedyBn: `আক্রান্ত গাছ তুলে ফেলুন, সবুজ পাতা ফড়িং পর্যবেক্ষণ করুন। ${OFFICER}` },
  { id: 'false_smut', nameEn: 'False smut', nameBn: 'লক্ষ্মীর গু (ভুয়া ঝুল)', pathogenType: 'fungal', canMimicPollution: false,
    symptomsBn: 'ধানের দানায় হলুদ থেকে কালচে গোল বল।', differentiatorBn: 'শুধু শীষের দানায় দেখা যায়, পাতায় নয়।',
    remedyBn: `আক্রান্ত শীষ সরান, পরের মৌসুমে পরিষ্কার বীজ নিন। ${OFFICER}` },
  { id: 'sheath_rot', nameEn: 'Sheath rot', nameBn: 'খোল পচা রোগ', pathogenType: 'fungal', canMimicPollution: false,
    symptomsBn: 'শীষ ঢেকে রাখা খোলে বাদামি পচা দাগ।', differentiatorBn: 'শীষ আংশিক বের হয় বা আটকে থাকে।',
    remedyBn: `সুষম সার দিন, সঠিক দূরত্বে রোপণ করুন। ${OFFICER}` },
  { id: 'bakanae', nameEn: 'Bakanae', nameBn: 'বাকানি রোগ', pathogenType: 'fungal', canMimicPollution: false,
    symptomsBn: 'কিছু চারা অস্বাভাবিক লম্বা ও ফ্যাকাশে।', differentiatorBn: 'পাশের গাছের চেয়ে অনেক লম্বা ও সরু।',
    remedyBn: `আক্রান্ত চারা তুলে ধ্বংস করুন, বীজ শোধন করুন। ${OFFICER}` },
  { id: 'narrow_brown_spot', nameEn: 'Narrow brown leaf spot', nameBn: 'সরু বাদামি দাগ', pathogenType: 'fungal', canMimicPollution: false,
    symptomsBn: 'পাতার শিরা বরাবর সরু বাদামি দাগ।', differentiatorBn: 'দাগ খুব সরু ও লম্বা।',
    remedyBn: `পটাশ সার ঠিক রাখুন। ${OFFICER}` },
  { id: 'leaf_scald', nameEn: 'Leaf scald', nameBn: 'পাতা ঝলসানো রোগ', pathogenType: 'fungal', canMimicPollution: true,
    symptomsBn: 'পাতার আগায় ঢেউয়ের মতো পর্যায়ক্রমিক ঝলসানো দাগ।', differentiatorBn: 'ঝলসানো অংশে গাঢ়-হালকা ডোরা থাকে।',
    remedyBn: `অতিরিক্ত ইউরিয়া এড়ান। ${OFFICER}` },
  { id: 'stem_rot', nameEn: 'Stem rot', nameBn: 'কাণ্ড পচা রোগ', pathogenType: 'fungal', canMimicPollution: false,
    symptomsBn: 'পানির কাছে কাণ্ডে কালো দাগ, গাছ হেলে পড়ে।', differentiatorBn: 'কাণ্ড চিরলে ভেতরে ছোট কালো দানা দেখা যায়।',
    remedyBn: `জমির পানি মাঝে মাঝে নামিয়ে দিন, নাড়া সরান। ${OFFICER}` },
]

export const ZONES = [
  { district: 'Dhaka', arsenicRisk: 'low', knownMetals: ['chromium', 'cadmium'] },
  { district: 'Gazipur', arsenicRisk: 'low', knownMetals: ['cadmium'] },
  { district: 'Narayanganj', arsenicRisk: 'medium', knownMetals: ['arsenic', 'chromium'] },
]

export const FARMS = [
  { name: 'Savar plot (demo)', district: 'Dhaka', lat: 23.858, lng: 90.266, areaDecimal: 33, irrigationSource: 'tubewell', canalContaminated: false },
  { name: 'Gazipur plot (demo)', district: 'Gazipur', lat: 23.999, lng: 90.42, areaDecimal: 50, irrigationSource: 'rain', canalContaminated: false },
  { name: 'Narayanganj plot (demo)', district: 'Narayanganj', lat: 23.66, lng: 90.52, areaDecimal: 40, irrigationSource: 'canal', canalContaminated: true },
]

const DRY_SEASON = [11, 12, 1, 2, 3, 4] // brick kilns fire in the dry season
const KINDS = {
  brick_kiln: { baseLoad: 1.2, activeMonths: DRY_SEASON },
  dyeing: { baseLoad: 0.9, activeMonths: [] as number[] },
  tannery: { baseLoad: 1.0, activeMonths: [] as number[] },
  textile: { baseLoad: 0.6, activeMonths: [] as number[] },
}

/**
 * [farm index, type, compass bearing from the farm, km]. Sources sit on particular
 * sides only, so exposure depends on the wind. Winter wind here is mostly northerly:
 * Savar has a kiln to the north, Gazipur only has sources to the south, and
 * Narayanganj has wet-processing industry close by.
 */
const LAYOUT: [number, keyof typeof KINDS, number, number][] = [
  [0, 'brick_kiln', 350, 2.5], [0, 'textile', 90, 5], [0, 'tannery', 180, 6],
  [1, 'textile', 180, 6], [1, 'dyeing', 210, 8],
  [2, 'dyeing', 20, 3], [2, 'brick_kiln', 120, 4], [2, 'textile', 270, 2],
]

export const FACTORIES = LAYOUT.map(([index, type, degrees, km]) => {
  const farm = FARMS[index]
  const bearing = (degrees * Math.PI) / 180
  return {
    name: `Illustrative ${type.replace('_', ' ')}, ${farm.district}`,
    type,
    lat: farm.lat + (km / 111) * Math.cos(bearing),
    lng: farm.lng + (km / (111 * Math.cos((farm.lat * Math.PI) / 180))) * Math.sin(bearing),
    coneDeg: 45,
    ...KINDS[type],
  }
})
