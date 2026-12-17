import { describe, expect, it } from 'vitest'
import { BUYER_TYPES, buildFeed, FEED_FIELDS, toCsv, type FeedScan } from '../feed'

const scan = (over: Partial<FeedScan> = {}): FeedScan => ({
  plotHash: 'P-1a2b3c4d', district: 'Gazipur', week: '2026-W51', primaryCause: 'abiotic', spraySuppressed: true,
  abioticScore: 0.7, metalScore: 0.1, topSource: 'Brick kiln (way/1)', officerCause: null, demo: false, ...over,
})

describe('partner feeds', () => {
  it('give every buyer type exactly its documented fields', () => {
    for (const type of BUYER_TYPES) {
      for (const row of buildFeed(type, [scan(), scan({ primaryCause: 'biotic', district: 'Dhaka' })])) {
        expect(Object.keys(row).sort()).toEqual([...FEED_FIELDS[type].fields].sort())
      }
    }
  })
  it('never carry a name, phone, email, coordinate or raw plot id', () => {
    const leaky = { ...scan(), name: 'Rahim', phone: '01700000000', email: 'a@b.c', lat: 23.9, lng: 90.4, farmId: 'raw-id' } as FeedScan
    for (const type of BUYER_TYPES) {
      const text = JSON.stringify(buildFeed(type, [leaky])) + toCsv(type, buildFeed(type, [leaky]))
      for (const secret of ['Rahim', '01700000000', 'a@b.c', '23.9', '90.4', 'raw-id', 'lat', 'lng']) expect(text).not.toContain(secret)
    }
  })
  it('gives NGOs district totals only', () => {
    const rows = buildFeed('ngo', [scan(), scan({ primaryCause: 'biotic', spraySuppressed: false }), scan({ district: 'Dhaka', primaryCause: 'unknown', demo: true })])
    expect(rows).toHaveLength(2)
    const gazipur = rows.find((r) => r.district === 'Gazipur')!
    expect(gazipur).toMatchObject({ scans: 2, disease: 1, smoke_or_chemical: 1, spray_advised_against: 1 })
    expect(rows.find((r) => r.district === 'Dhaka')).toMatchObject({ not_sure: 1, demo_scans: 1 })
    expect(JSON.stringify(rows)).not.toContain('P-1a2b3c4d')
  })
  it('screens exports without claiming a soil test', () => {
    expect(buildFeed('exporter', [scan()])[0]).toMatchObject({ screening: 'flags_found', soil_metal_test: 'not_measured' })
    expect(buildFeed('exporter', [scan({ primaryCause: 'biotic', abioticScore: 0.1 })])[0].screening).toBe('no_flags')
    expect(buildFeed('exporter', [scan({ primaryCause: 'unknown', abioticScore: 0.1 })])[0].screening).toBe('insufficient_data')
  })
  it('writes CSV that a spreadsheet cannot run as a formula', () => {
    const csv = toCsv('government', buildFeed('government', [scan({ topSource: '=HYPERLINK("x")' })]))
    expect(csv.split('\n')[0]).toBe(FEED_FIELDS.government.fields.join(','))
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`)
  })
})

describe('insurer example trigger', () => {
  const scan = (over: Partial<FeedScan>): FeedScan => ({ plotHash: 'P-1', district: 'Gazipur', week: '2026-W50', primaryCause: 'abiotic', spraySuppressed: true, abioticScore: 0.7, metalScore: 0, topSource: null, officerCause: null, demo: false, ...over })
  it('is met only with high smoke in two weeks and an officer label of smoke or chemical damage', () => {
    const met = buildFeed('insurer', [scan({}), scan({ week: '2026-W51', officerCause: 'abiotic' })])
    expect(met.every((r) => r.example_trigger === 'met')).toBe(true)
    expect(buildFeed('insurer', [scan({}), scan({ week: '2026-W50', officerCause: 'abiotic' })])[0].example_trigger).toBe('not_met') // one week only
    expect(buildFeed('insurer', [scan({}), scan({ week: '2026-W51' })])[0].example_trigger).toBe('not_met') // no officer label
    expect(buildFeed('insurer', [scan({}), scan({ plotHash: 'P-2', week: '2026-W51', officerCause: 'abiotic' })])[0].example_trigger).toBe('not_met') // another plot
  })
  it('carries its label and shows unmeasured values as null with the reason', () => {
    const [row] = buildFeed('insurer', [scan({})])
    expect(row).toMatchObject({ example_trigger_note: 'an example, not an insurance policy', crop_loss_pct: null })
    expect(String(row.crop_loss_reason)).toMatch(/^not measured/)
  })
})

