/** The two languages of the farmer's screens. English is the default. */
export type Lang = 'en' | 'bn'
export const LANG_COOKIE = 'lang'

export const asLang = (value: string | undefined): Lang => (value === 'bn' ? 'bn' : 'en')

/** `const t = pick(lang); t('Plot', 'জমি')` */
export const pick = (lang: Lang) => <T,>(en: T, bn: T): T => (lang === 'bn' ? bn : en)

/** A number in the digits of the language. */
export const num = (lang: Lang, n: number, digits = 0) =>
  n.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false })

/** Bangla uses the 24-hour clock, so no English AM or PM appears beside Bangla digits. */
export const dateLocale = (lang: Lang) => (lang === 'bn' ? 'bn-BD-u-hc-h23' : 'en-GB')
