'use client'
import { LANG_COOKIE, type Lang } from '@/lib/i18n/text'

/** Switches the farmer's screens between English and Bangla. The choice is kept in a cookie on this device. */
export default function LangSwitch({ lang }: { lang: Lang }) {
  const next: Lang = lang === 'bn' ? 'en' : 'bn'
  function change() {
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`
    window.location.reload()
  }
  return (
    <button type="button" className="btn-ghost" onClick={change} lang={next} aria-label={next === 'bn' ? 'বাংলায় দেখুন' : 'View in English'}>
      {next === 'bn' ? 'বাংলা' : 'English'}
    </button>
  )
}
