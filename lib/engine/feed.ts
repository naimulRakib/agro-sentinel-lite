/**
 * Partner feeds: what each kind of buyer receives. Pure, so the privacy rules can be tested.
 * Rules: only scans the farmer agreed to share (the caller filters), never a name, phone, email,
 * photo or coordinate; plots appear only as a salted hash; times are reduced to the ISO week.
 */
export const BUYER_TYPES = ['government', 'insurer', 'exporter', 'ngo'] as const
export type BuyerType = (typeof BUYER_TYPES)[number]

export interface FeedScan {
  plotHash: string // salted hash of the plot id, made by the caller
  district: string
  week: string // ISO week, e.g. 2026-W51
  primaryCause: string // biotic | abiotic | heavy_metal | unknown
  spraySuppressed: boolean
  abioticScore: number
  metalScore: number
  topSource: string | null // name of the mapped pollution source that reached the plot most (public OpenStreetMap data)
  officerCause: string | null // a blind officer label, if any
  demo: boolean
}

const level = (score: number) => (score >= 0.6 ? 'high' : score >= 0.3 ? 'moderate' : 'low')

/**
 * An example of the kind of rule an insurer could write on this feed. It is not an insurance policy, nobody
 * pays on it, and its thresholds were not set with an insurer. Evaluated per plot over the weeks in the pull.
 */
export const EXAMPLE_TRIGGER = {
  note: 'an example, not an insurance policy',
  highWeeks: 2,
  rule: 'Met when a plot shows a high smoke or chemical level in 2 or more different weeks of the pull, and an officer labelled one of its scans smoke or chemical damage.',
}
/** Values a buyer might expect but the app does not measure: always null, with the reason beside them. */
export const NOT_MEASURED = { crop_loss_pct: null, crop_loss_reason: 'not measured: the app does not assess yield or loss' } as const

function exampleTrigger(scans: FeedScan[]) {
  const byPlot = new Map<string, { highWeeks: Set<string>; confirmed: boolean }>()
  for (const s of scans) {
    const p = byPlot.get(s.plotHash) ?? { highWeeks: new Set<string>(), confirmed: false }
    if (level(s.abioticScore) === 'high') p.highWeeks.add(s.week)
    if (s.officerCause === 'abiotic') p.confirmed = true
    byPlot.set(s.plotHash, p)
  }
  return (plot: string) => {
    const p = byPlot.get(plot)!
    return p.highWeeks.size >= EXAMPLE_TRIGGER.highWeeks && p.confirmed ? 'met' : 'not_met'
  }
}

export const FEED_FIELDS: Record<BuyerType, { purpose: string; fields: string[] }> = {
  government: {
    purpose: 'Where crops show smoke, chemical or metal damage, and which mapped sources were upwind. For follow-up by the Department of Environment.',
    fields: ['plot', 'district', 'week', 'cause', 'smoke_level', 'metal_level', 'upwind_source', 'officer_label', 'demo_data'],
  },
  insurer: {
    purpose: 'Per-plot risk indicators by week, with an example trigger. An indicator, not a loss assessment and not an insurance policy.',
    fields: ['plot', 'district', 'week', 'cause', 'spray_advised_against', 'smoke_level', 'metal_level', 'officer_label', 'crop_loss_pct', 'crop_loss_reason', 'example_trigger', 'example_trigger_note', 'demo_data'],
  },
  exporter: {
    purpose: 'A screening flag per plot before sourcing. Not a certificate: soil metals are not measured.',
    fields: ['plot', 'district', 'week', 'screening', 'soil_metal_test', 'demo_data'],
  },
  ngo: {
    purpose: 'District totals only, no plot-level rows.',
    fields: ['district', 'week', 'scans', 'disease', 'smoke_or_chemical', 'heavy_metal', 'not_sure', 'spray_advised_against', 'demo_scans'],
  },
}

export type FeedRow = Record<string, string | number | boolean | null>

export function buildFeed(type: BuyerType, scans: FeedScan[]): FeedRow[] {
  if (type === 'ngo') {
    const groups = new Map<string, FeedRow & { scans: number }>()
    for (const s of scans) {
      const key = `${s.district}|${s.week}`
      const row = groups.get(key) ?? { district: s.district, week: s.week, scans: 0, disease: 0, smoke_or_chemical: 0, heavy_metal: 0, not_sure: 0, spray_advised_against: 0, demo_scans: 0 }
      row.scans++
      const column = { biotic: 'disease', abiotic: 'smoke_or_chemical', heavy_metal: 'heavy_metal' }[s.primaryCause] ?? 'not_sure'
      row[column] = (row[column] as number) + 1
      if (s.spraySuppressed) row.spray_advised_against = (row.spray_advised_against as number) + 1
      if (s.demo) row.demo_scans = (row.demo_scans as number) + 1
      groups.set(key, row)
    }
    return [...groups.values()].sort((a, b) => String(a.district).localeCompare(String(b.district)) || String(a.week).localeCompare(String(b.week)))
  }
  const trigger = type === 'insurer' ? exampleTrigger(scans) : null
  return scans.map((s) => {
    const base = { plot: s.plotHash, district: s.district, week: s.week }
    if (type === 'exporter') {
      const flagged = s.primaryCause === 'abiotic' || s.primaryCause === 'heavy_metal' || s.metalScore >= 0.3 || s.abioticScore >= 0.3
      return { ...base, screening: flagged ? 'flags_found' : s.primaryCause === 'unknown' ? 'insufficient_data' : 'no_flags', soil_metal_test: 'not_measured', demo_data: s.demo }
    }
    const shared = { cause: s.primaryCause, smoke_level: level(s.abioticScore), metal_level: level(s.metalScore), officer_label: s.officerCause }
    return type === 'government'
      ? { ...base, ...shared, upwind_source: s.topSource, demo_data: s.demo }
      : {
          ...base, cause: shared.cause, spray_advised_against: s.spraySuppressed, smoke_level: shared.smoke_level, metal_level: shared.metal_level, officer_label: shared.officer_label,
          ...NOT_MEASURED, example_trigger: trigger!(s.plotHash), example_trigger_note: EXAMPLE_TRIGGER.note, demo_data: s.demo,
        }
  })
}

/** Neutralises spreadsheet formulas in text and quotes anything with separators. */
export function csvCell(v: unknown) {
  const text = v === null || v === undefined ? '' : String(v)
  const safe = typeof v !== 'number' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

/** CSV with every field quoted when needed; the column order is FEED_FIELDS. */
export function toCsv(type: BuyerType, rows: FeedRow[]): string {
  const cols = FEED_FIELDS[type].fields
  return [cols.join(','), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\n') + '\n'
}
