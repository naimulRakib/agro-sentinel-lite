import { dateLocale, type Lang } from '../i18n/text'
import { WEATHER } from './thresholds'

/**
 * When the weather on screen was fetched, in Dhaka time, with the date when it is not today. If the last
 * refresh failed and an older reading is shown, it says so (REBUILD-SPEC bug 11: an October reading once
 * showed as current in December).
 */
export function weatherStamp(fetchedAt: Date | string, now: Date, lang: Lang): { text: string; stale: boolean } {
  const at = new Date(fetchedAt)
  const zone = { timeZone: 'Asia/Dhaka' } as const
  const day = (d: Date) => d.toLocaleDateString('en-CA', zone)
  const time = at.toLocaleTimeString(dateLocale(lang), { ...zone, hour: '2-digit', minute: '2-digit', hour12: false })
  const date = day(at) === day(now) ? '' : at.toLocaleDateString(dateLocale(lang), { ...zone, day: 'numeric', month: 'short' })
  const when = date ? `${date}, ${time}` : time
  const stale = now.getTime() - at.getTime() > WEATHER.staleAfterHours * 3_600_000
  if (!stale) return { stale, text: lang === 'bn' ? `আবহাওয়া হালনাগাদ: ${when}` : `Weather updated ${when}` }
  return {
    stale,
    text: lang === 'bn'
      ? `আবহাওয়ার তথ্য ${when}-এর। নতুন তথ্য আনা যায়নি, তাই এটি পুরোনো হতে পারে।`
      : `Weather from ${when}. It could not be refreshed, so it may be out of date.`,
  }
}
