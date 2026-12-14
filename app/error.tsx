'use client'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-x grid max-w-xl justify-items-start gap-4 py-12">
      <h1 className="section-title">Something went wrong · সমস্যা হয়েছে</h1>
      <p className="m-0">Your data is safe. Try again. · আবার চেষ্টা করুন</p>
      <button type="button" className="btn-primary" onClick={reset}>Try again</button>
    </div>
  )
}
