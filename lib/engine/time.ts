/** Calendar day in Bangladesh (UTC+6, no daylight saving), e.g. 2026-12-14. */
export const dhakaDay = (time: string | number | Date) =>
  new Date(new Date(time).getTime() + 6 * 3_600_000).toISOString().slice(0, 10)
