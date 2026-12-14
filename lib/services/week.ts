/** ISO 8601 week, e.g. 2026-W51, in Bangladesh time. */
export function isoWeek(date: Date): string {
  const d = new Date(date.getTime() + 6 * 3_600_000)
  d.setUTCHours(0, 0, 0, 0)
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)) // Thursday decides the year
  const year = d.getUTCFullYear()
  const week = Math.ceil(((d.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 + 1) / 7)
  return `${year}-W${String(week).padStart(2, '0')}`
}
