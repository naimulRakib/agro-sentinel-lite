import SwaggerUI from './SwaggerUI'

export const metadata = { title: 'API documentation' }

export default function ApiDocsPage() {
  return (
    <div className="container-x grid gap-4 py-8">
      <div>
        <p className="eyebrow">OpenAPI 3.1 · try every call from this page</p>
        <h1 className="section-title">API documentation</h1>
        <p className="m-0 max-w-3xl text-[15px] text-[var(--ink-2)]">
          Sign in with <code>POST /api/auth/login</code> first (demo password <code>12345678</code>); the browser keeps the
          session for the other calls. The raw document is at <a href="/api/openapi">/api/openapi</a>. Calls change the
          database this page is served from.
        </p>
      </div>
      <SwaggerUI />
    </div>
  )
}
