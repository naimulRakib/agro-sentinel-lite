import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="container-x grid max-w-xl justify-items-start gap-4 py-12">
      <h1 className="section-title">Page not found · পাতাটি পাওয়া যায়নি</h1>
      <Link href="/" className="btn-primary no-underline">Home</Link>
    </div>
  )
}
