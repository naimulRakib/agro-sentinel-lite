import Link from 'next/link'

export const metadata = { title: 'Try it in 5 minutes' }

/** A short, ordered tour for a judge or examiner. Every step names what should happen. */
const STEPS = [
  {
    title: 'See the three sample scenarios',
    where: '/demo', link: 'Open sample scenarios', login: null,
    expect: 'A kiln burn, a disease week and an unclear photo. Each shows the verdict, the reasons and, for the kiln, a wind map you can replay. The verdicts work with no login and no internet; the map background needs internet.',
  },
  {
    title: 'Sign in as the demo farmer',
    where: '/login', link: 'Open login', login: 'farmer1@gmail.com · 12345678',
    expect: 'The dashboard shows weather, smoke exposure for the past 7 days, the hours when weather allows spraying, a plan for the plot with its sources, disease weather, and clusters of reports from farms nearby.',
  },
  {
    title: 'Scan a leaf',
    where: '/scan', link: 'Open scan', login: 'Signed in as the farmer',
    expect: 'Use the sample photo below. The result names a cause or says "not sure", lists why, and blocks spray advice when pollution is likely. Download the PDF report and scan its QR code with a phone to check it.',
  },
  {
    title: 'Enter a water test',
    where: '/dashboard', link: 'Open dashboard, then "Edit this plot"', login: 'Signed in as the farmer',
    expect: 'Enter arsenic 0.2 mg/L with any recent date. The plot plan now starts with a high-priority item, compared with FAO\'s irrigation limit.',
  },
  {
    title: 'Ask the assistant',
    where: '/dashboard', link: 'Open dashboard', login: 'Signed in as the farmer',
    expect: 'Ask "Is it safe to spray today?" or "What is the arsenic limit for irrigation water?". Answers use this plot\'s data and name their source. It refuses to name chemicals or doses.',
  },
  {
    title: 'Switch to the dealer view',
    where: '/login', link: 'Open login', login: 'dealer1@gmail.com · 12345678',
    expect: 'The area dashboard maps shared scans on a 1 km grid, lists clusters of 5 or more matching scans, sums each district, and exports a CSV. Demo data is labelled.',
  },
  {
    title: 'Issue a partner feed key',
    where: '/data', link: 'Open data for partners', login: 'Signed in as the dealer',
    expect: 'Create a key for an insurer, then pull the feed with the curl line shown. Rows carry a plot code, district, week and risk indicators, never a name or location. The pull appears in the log under the key.',
  },
  {
    title: 'Label a scan as an agriculture officer',
    where: '/login', link: 'Open login', login: 'officer1@gmail.com · 12345678',
    expect: 'The officer sees shared Gazipur scans without the app\'s answer, chooses a finding, and only then sees what the app said. The accuracy page counts these blind labels.',
  },
  {
    title: 'See how it decides',
    where: '/research', link: 'Open how it decides', login: null,
    expect: 'Each step of a scan with a link to its code, the weights read from that code, and a table of what is measured and what is not.',
  },
  {
    title: 'Check the measured accuracy',
    where: '/evaluate', link: 'Open accuracy', login: null,
    expect: 'What we measured on public photo sets and what we did not. The app names no disease, because no method we tried was accurate enough.',
  },
] as const

export default function TryPage() {
  return (
    <div className="container-x grid max-w-3xl gap-6 py-8">
      <header className="grid gap-1">
        <p className="eyebrow">For judges and examiners</p>
        <h1 className="section-title">Try it in 5 minutes</h1>
        <p className="m-0 text-[var(--ink-2)]">Ten steps in order. Each says what you should see. Demo password for every account: 12345678.</p>
      </header>
      <ol className="m-0 grid list-none gap-3 p-0">
        {STEPS.map((s, i) => (
          <li key={s.title} className="card grid gap-1.5">
            <h2 className="m-0 text-[1.05rem] font-semibold">{i + 1}. {s.title}</h2>
            {s.login && <p className="m-0 mono text-[13px] text-[var(--ink-2)]">{s.login}</p>}
            <p className="m-0 text-[14px]">{s.expect}</p>
            <Link href={s.where} className="justify-self-start text-[14px]">{s.link}</Link>
          </li>
        ))}
      </ol>
      <section className="card grid gap-2">
        <h2 className="m-0 text-[1.05rem] font-semibold">Sample leaf photos</h2>
        <p className="m-0 text-[14px]">Save one, then choose it on the scan page. Both are AI-generated illustrations, not field photos.</p>
        <p className="m-0 flex flex-wrap gap-3 text-[14px]">
          <a href="/demo_abiotic_leaf.jpg" download>Burnt leaf tip</a>
          <a href="/demo_biotic_leaf.jpg" download>Leaf with spots</a>
        </p>
      </section>
      <section className="card grid gap-1">
        <h2 className="m-0 text-[1.05rem] font-semibold">What it does not do</h2>
        <ul className="m-0 grid gap-1 pl-5 text-[14px]">
          <li>It does not name a rice disease.</li>
          <li>It cannot see heavy metals in a photo; it says where a test is worth it.</li>
          <li>Its smoke and metal scores are not yet measured against field truth.</li>
        </ul>
      </section>
    </div>
  )
}
