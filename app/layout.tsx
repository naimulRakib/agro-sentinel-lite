import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono, Noto_Sans_Bengali } from 'next/font/google'
import './globals.css'
import Link from 'next/link'
import Logo from './components/Logo'
import LangSwitch from './components/LangSwitch'
import { getLang } from '@/lib/i18n/server'
import { pick } from '@/lib/i18n/text'
import { getSession } from '@/lib/auth/session'

// Display: headings. Body: UI text. Mono: numbers, IDs, labels. Bengali: fallback
// glyphs (the other three have no Bengali), so Bangla text keeps a real typeface.
const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--nf-display', display: 'swap' })
const body = Instrument_Sans({ subsets: ['latin'], variable: '--nf-body', display: 'swap' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--nf-mono', display: 'swap' })
const bengali = Noto_Sans_Bengali({ subsets: ['bengali'], variable: '--nf-bengali', display: 'swap' })

export const viewport: Viewport = {
  themeColor: '#1d3b29',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  title: {
    default: 'AgroSentinel: crop disease, chemical burn or heavy metal?',
    template: '%s | AgroSentinel',
  },
  description:
    'A research prototype that tells crop disease apart from industrial chemical injury and heavy-metal stress, using the leaf photo, wind history and soil evidence together.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icons/icon-192.svg',
    apple: '/icons/icon-192.svg',
  },
}

const NAV = [
  { href: '/#how', label: 'How it works' },
  { href: '/#features', label: 'What you can do' },
  { href: '/#status', label: 'Project status' },
  { href: '/try', label: 'Try it' },
  { href: '/demo', label: 'Sample scenarios' },
  { href: '/evaluate', label: 'Accuracy' },
]

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession()
  const lang = await getLang()
  const t = pick(lang)

  return (
    <html lang={lang}>
      <body className={`${display.variable} ${body.variable} ${mono.variable} ${bengali.variable} flex min-h-screen flex-col`}>

        <a href="#main" className="visually-hidden focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold">
          Skip to content
        </a>

        {/* ── Header ───────────────────────────────────────── */}
        <header
          className="sticky top-0 z-50 border-b border-[var(--line)] bg-white/95 backdrop-blur"
          style={{ height: 'var(--header-h)', paddingTop: 'env(safe-area-inset-top, 0px)', boxSizing: 'content-box' }}
        >
          <div className="container-x flex h-full items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2.5 no-underline" aria-label="AgroSentinel home">
              <Logo size={30} />
              <span className="font-[family-name:var(--font-display)] text-[19px] font-bold tracking-tight text-[var(--ink)]">
                AgroSentinel
              </span>
            </Link>

            <div className="flex items-center gap-2">
            <LangSwitch lang={lang} />
            {/* Desktop nav */}
            <nav className="hidden items-center gap-1 whitespace-nowrap xl:flex [&_*]:whitespace-nowrap" aria-label="Main">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="rounded-md px-2 py-2 text-sm font-medium text-[var(--ink-2)] no-underline hover:bg-[var(--surface-2)] hover:text-[var(--ink)]">
                  {n.label}
                </Link>
              ))}
              <span className="mx-1 h-5 w-px bg-[var(--line)]" aria-hidden />
              {user ? (
                <>
                  <Link href="/dashboard" className="btn-primary no-underline">{t('Dashboard', 'ড্যাশবোর্ড')}</Link>
                  <Link href="/account" className="rounded-md px-3 py-2 text-sm font-medium text-[var(--ink-2)] no-underline hover:bg-[var(--surface-2)]">{t('Account', 'অ্যাকাউন্ট')}</Link>
                  <form action="/api/auth/logout" method="POST">
                    <button type="submit" className="btn-ghost">{t('Sign out', 'বের হন')}</button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/login" className="rounded-md px-3 py-2 text-sm font-medium text-[var(--ink-2)] no-underline hover:bg-[var(--surface-2)]">Log in</Link>
                  <Link href="/signup" className="btn-primary no-underline">Get started</Link>
                </>
              )}
            </nav>

            {/* Mobile menu (no JavaScript needed) */}
            <details className="group relative xl:hidden">
              <summary className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-md border border-[var(--line-strong)] bg-white [&::-webkit-details-marker]:hidden" aria-label="Menu">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <path className="group-open:hidden" d="M4 7h16M4 12h16M4 17h16" />
                  <path className="hidden group-open:block" d="M6 6l12 12M18 6L6 18" />
                </svg>
              </summary>
              <div className="absolute right-0 top-[calc(100%+10px)] w-[min(18rem,calc(100vw-32px))] rounded-[var(--radius)] border border-[var(--line)] bg-white p-2 shadow-[var(--shadow-2)]">
                {NAV.map((n) => (
                  <Link key={n.href} href={n.href} className="block rounded-md px-3 py-3 text-[15px] font-medium text-[var(--ink)] no-underline hover:bg-[var(--surface-2)]">
                    {n.label}
                  </Link>
                ))}
                <div className="my-2 h-px bg-[var(--line)]" />
                {user ? (
                  <div className="grid gap-2 p-1">
                    <Link href="/dashboard" className="btn-primary no-underline">{t('Dashboard', 'ড্যাশবোর্ড')}</Link>
                    <Link href="/account" className="btn-ghost no-underline">{t('Account', 'অ্যাকাউন্ট')}</Link>
                    <form action="/api/auth/logout" method="POST">
                      <button type="submit" className="btn-ghost w-full">{t('Sign out', 'বের হন')}</button>
                    </form>
                  </div>
                ) : (
                  <div className="grid gap-2 p-1">
                    <Link href="/signup" className="btn-primary no-underline">Get started</Link>
                    <Link href="/login" className="btn-ghost no-underline">Log in</Link>
                  </div>
                )}
              </div>
            </details>
            </div>
          </div>
        </header>

        <main id="main" className="w-full flex-1">
          {children}
        </main>

        {/* ── Footer ───────────────────────────────────────── */}
        <footer className="mt-auto border-t border-[var(--line)] bg-white">
          <div className="container-x grid gap-8 py-10 md:grid-cols-[1.4fr_1fr]" style={{ paddingBottom: 'max(2.5rem, env(safe-area-inset-bottom, 0px))' }}>
            <div className="grid gap-3">
              <div className="flex items-center gap-2.5">
                <Logo size={24} />
                <span className="font-[family-name:var(--font-display)] text-base font-bold">AgroSentinel</span>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[var(--ink-2)]">
                {t("A research prototype that helps tell crop disease apart from industrial chemical injury and heavy-metal stress near Bangladesh's industrial belts.", 'শিল্প এলাকার আশপাশে ফসলের রোগ, রাসায়নিকের ক্ষতি ও ভারী ধাতুর চাপ আলাদা করতে সাহায্যকারী একটি গবেষণা প্রোটোটাইপ।')}
              </p>
            </div>
            <div className="grid gap-1.5 text-sm text-[var(--ink-2)] md:justify-items-end md:text-right">
              <p className="font-semibold text-[var(--ink)]">Built for Aethermind 2026</p>
              <p>Team Green Hydra</p>
              <p><Link href="/research">How it decides</Link> · <Link href="/data">Data for partners</Link> · <Link href="/api-docs">API</Link></p>
            </div>
          </div>
          <div className="border-t border-[var(--line)] bg-[var(--paper)]">
            <p className="container-x py-3 text-xs leading-relaxed text-[var(--ink-3)]">
              {t('Research prototype, not a government service. Results are decision support, not a laboratory test. Confirm with an agriculture officer or a soil test before acting.', 'গবেষণা প্রোটোটাইপ, সরকারি সেবা নয়। ফলাফল সিদ্ধান্তে সহায়তা করে, পরীক্ষাগারের ফল নয়। কিছু করার আগে কৃষি কর্মকর্তা বা মাটি পরীক্ষায় নিশ্চিত হন।')}
            </p>
          </div>
        </footer>
      </body>
    </html>
  )
}
