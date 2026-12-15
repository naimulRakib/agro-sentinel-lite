import { describe, expect, it } from 'vitest'
import { diseaseWeather } from '../diseaseRisk'

const now = new Date('2026-12-15T06:00:00Z')
/** `count` hours on the given day, starting at Dhaka midnight. */
const day = (date: string, count: number, temperatureC: number, humidity: number) =>
  Array.from({ length: count }, (_, i) => ({ time: new Date(Date.parse(`${date}T00:00:00+06:00`) + i * 3_600_000).toISOString(), temperatureC, humidity }))

describe('disease-favouring weather', () => {
  it('counts long humid spells in the temperature band, past and ahead', () => {
    const [blast, sheath] = diseaseWeather([...day('2026-12-13', 10, 22, 95), ...day('2026-12-17', 9, 22, 92)], now)
    expect(blast).toEqual({ disease: 'blast', past: 1, ahead: 1 })
    expect(sheath).toEqual({ disease: 'sheath_blight', past: 0, ahead: 0 })
  })
  it('ignores short spells and dry air', () => {
    const [blast] = diseaseWeather([...day('2026-12-13', 7, 22, 95), ...day('2026-12-14', 20, 22, 80)], now)
    expect(blast.past).toBe(0)
  })
})
