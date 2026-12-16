import KeyManager from '../components/KeyManager'
import RevokeKey from '../components/RevokeKey'
import { getSession } from '@/lib/auth/session'
import { BUYER_TYPES, FEED_FIELDS } from '@/lib/engine/feed'
import { buyersOf } from '@/lib/services/partners'

export const metadata = { title: 'Data for partners' }
export const dynamic = 'force-dynamic'

const NAMES: Record<string, string> = { government: 'Government (DoE, DAE)', insurer: 'Insurers', exporter: 'Exporters', ngo: 'NGOs and researchers' }

export default async function DataPage() {
  const session = await getSession()
  const canIssue = session && (session.role === 'dealer' || session.role === 'admin')
  const buyers = canIssue ? await buyersOf(session.userId) : []

  return (
    <div className="container-x grid max-w-4xl gap-6 py-8">
      <header className="grid gap-2">
        <h1 className="section-title">Data for partners</h1>
        <p className="m-0 text-[15px]">Farmers use AgroSentinel free. Organisations pay for anonymised evidence about crop damage in their area. This page shows exactly what each kind of buyer receives.</p>
        <ul className="m-0 grid gap-1 pl-5 text-[14px]">
          <li>Only scans whose farmer chose to share them. A farmer can stop sharing or delete everything from their account page.</li>
          <li>Never a name, phone number, email, photo or location. A plot appears as a code like <span className="mono">P-1a2b3c4d</span>, so a buyer can follow it over weeks without knowing whose it is.</li>
          <li>Times are given as the week only. Scores are indicators, not measurements. Every pull is logged.</li>
          <li>Prices are not set yet; they will come from talks with buyers.</li>
        </ul>
      </header>

      <section className="grid gap-3 md:grid-cols-2">
        {BUYER_TYPES.map((t) => (
          <article key={t} className="card grid content-start gap-2">
            <h2 className="m-0 text-[1.1rem] font-semibold">{NAMES[t]}</h2>
            <p className="m-0 text-[14px]">{FEED_FIELDS[t].purpose}</p>
            <p className="m-0 text-[13px] text-[var(--ink-3)]">Fields: <span className="mono">{FEED_FIELDS[t].fields.join(', ')}</span></p>
          </article>
        ))}
      </section>

      <section className="card grid gap-2">
        <h2 className="m-0 text-[1.1rem] font-semibold">How a partner pulls the feed</h2>
        <pre className="mono m-0 overflow-x-auto whitespace-pre-wrap text-[13px]">{`curl -H "x-api-key: <your key>" \\
  "<this site>/api/partner/feed?days=30&format=csv&district=Gazipur"`}</pre>
        <p className="m-0 text-[13px] text-[var(--ink-3)]">JSON by default; <span className="mono">format=csv</span> for a spreadsheet. Up to 90 days. A key works only for its licensed districts.</p>
        <p className="m-0 text-[14px]">An AI assistant can use the same key over the Model Context Protocol at <span className="mono">/api/mcp</span> (header <span className="mono">Authorization: Bearer &lt;your key&gt;</span>). It has two read-only tools: area reports and the cited guidance library.</p>
      </section>

      {canIssue ? (
        <>
          <KeyManager />
          <section className="grid gap-2">
            <h2 className="m-0 text-[1.1rem] font-semibold">Your keys and recent pulls</h2>
            {buyers.length === 0 && <p className="m-0 text-[14px]">No keys yet.</p>}
            {buyers.map((b) => (
              <article key={b.id} className="card card-sm grid gap-1">
                <p className="m-0 flex flex-wrap items-center justify-between gap-2 text-[14px]">
                  <span><strong>{b.orgName}</strong> · {NAMES[b.orgType] ?? b.orgType} · <span className="mono">{b.keyPrefix}…</span> · {(b.districts as string[]).join(', ') || 'all districts'}{b.isActive ? '' : ' · revoked'}</span>
                  {b.isActive && <RevokeKey id={b.id} />}
                </p>
                {b.exports.length === 0 ? <p className="m-0 text-[13px] text-[var(--ink-3)]">Not used yet.</p> : (
                  <ul className="m-0 pl-5 text-[13px]">{b.exports.map((x) => <li key={x.id}>{x.at.toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' })} · {x.format.toUpperCase()} · {x.district ?? 'all licensed districts'} · {x.records} rows</li>)}</ul>
                )}
              </article>
            ))}
          </section>
        </>
      ) : (
        <p className="m-0 text-[14px]">Keys are issued by a signed-in dealer or administrator.</p>
      )}
    </div>
  )
}
