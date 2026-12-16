import { describe, expect, it } from 'vitest'
import { bn, complaint, siteKind, type ComplaintInput } from '../complaint'

const input: ComplaintInput = {
  district: 'Narayanganj', lat: 23.66, lng: 90.52, areaDecimal: 40, farmerName: 'Demo Farmer',
  scannedAt: new Date('2026-12-15T20:00:00Z'), today: new Date('2026-12-16T04:00:00Z'),
  primaryCause: 'abiotic', abstained: false,
  sources: [1, 2, 3, 4].map((n) => ({ name: `Brick kiln ${n}`, distanceKm: n, hoursDownwind: n * 2 })),
}

describe('complaint letter', () => {
  it('writes numbers in Bangla and dates in Bangladesh time', () => {
    expect(bn(23.66, 4)).toBe('২৩.৬৬০০')
    const letter = complaint(input)!
    expect(letter.body.join(' ')).toContain('৪০ শতাংশ')
    expect(letter.body.join(' ')).toContain('১৬ ডিসেম্বর') // 20:00 UTC is already the next day in Dhaka
  })
  it('lists at most three sources and says they prove nothing', () => {
    const letter = complaint(input)!
    expect(letter.sources).toHaveLength(3)
    expect(letter.sourcesNote).toContain('প্রমাণ হয় না')
    expect(complaint({ ...input, sources: [] })!.sourcesNote).toBeNull()
  })
  it('always says the screening is not a laboratory result', () => {
    for (const primaryCause of ['abiotic', 'heavy_metal']) expect(complaint({ ...input, primaryCause })!.body.join(' ')).toContain('পরীক্ষাগারের ফলাফল নয়')
  })
  it('asks for water and soil tests for a metal scan', () => {
    expect(complaint({ ...input, primaryCause: 'heavy_metal' })!.requests[0]).toContain('ভারী ধাতু')
  })
  it('refuses a disease or unsure result', () => {
    expect(complaint({ ...input, primaryCause: 'biotic' })).toBeNull()
    expect(complaint({ ...input, abstained: true })).toBeNull()
  })
  it('writes known districts in Bangla and keeps unknown ones', () => {
    expect(complaint(input)!.body.join(' ')).toContain('নারায়ণগঞ্জ এলাকার')
    expect(complaint({ ...input, district: 'Savarpur' })!.body.join(' ')).toContain('Savarpur এলাকার')
  })
  it('keeps a real site name but shortens a generic one to its map id', () => {
    const [generic, named] = complaint({ ...input, sources: [{ name: 'Brick kiln (way/12)', distanceKm: 1, hoursDownwind: 3 }, { name: 'ABC Bricks', distanceKm: 2, hoursDownwind: 1 }] })!.sources
    expect(generic).toContain('ইটভাটা (মানচিত্র আইডি way/12)')
    expect(named).toContain('ইটভাটা (ABC Bricks)')
  })
  it('names the kind of site', () => {
    expect(siteKind('Brick field')).toBe('ইটভাটা')
    expect(siteKind('Savar Tannery Estate')).toBe('ট্যানারি')
    expect(siteKind('Industrial site (way/1)')).toBe('শিল্প স্থাপনা')
  })
})
