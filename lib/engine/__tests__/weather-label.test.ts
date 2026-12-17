import { describe, expect, it } from 'vitest'
import { weatherStamp } from '../weatherStamp'

const now = new Date('2026-12-17T08:30:00Z') // 14:30 in Dhaka

describe('weather time on screen (spec bug 11)', () => {
  it('shows Dhaka time, 24-hour, without a date for today', () => {
    expect(weatherStamp(new Date('2026-12-17T08:05:00Z'), now, 'en')).toEqual({ stale: false, text: 'Weather updated 14:05' })
    expect(weatherStamp(new Date('2026-12-17T08:05:00Z'), now, 'bn').text).toBe('আবহাওয়া হালনাগাদ: ১৪:০৫')
  })
  it('adds the date when the reading is from another Dhaka day', () => {
    // 23:00 Dhaka on Dec 16 is still Dec 16 there, though it is 17:00 UTC.
    expect(weatherStamp(new Date('2026-12-16T17:00:00Z'), now, 'en').text).toContain('16 Dec, 23:00')
  })
  it('warns when the reading is more than 3 hours old', () => {
    const old = weatherStamp(new Date('2026-12-17T04:00:00Z'), now, 'en')
    expect(old.stale).toBe(true)
    expect(old.text).toBe('Weather from 10:00. It could not be refreshed, so it may be out of date.')
    expect(weatherStamp(new Date('2026-10-01T04:00:00Z'), now, 'en').text).toContain('1 Oct')
  })
})
