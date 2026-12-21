'use client'
import Script from 'next/script'
import './swagger-ui.css'

declare global {
  interface Window { SwaggerUIBundle?: (options: Record<string, unknown>) => unknown }
}

/** Swagger UI ships with the app (script in public/swagger-ui, styles beside this file), so the page works without internet. */
export default function SwaggerUI() {
  return (
    <>
      <div id="swagger-ui" className="rounded-xl bg-white" />
      <Script
        src="/swagger-ui/swagger-ui-bundle.js"
        onReady={() => {
          window.SwaggerUIBundle?.({
            url: '/api/openapi',
            dom_id: '#swagger-ui',
            deepLinking: true,
            persistAuthorization: true,
            tryItOutEnabled: true,
            displayRequestDuration: true,
            defaultModelsExpandDepth: 0,
            docExpansion: 'list',
          })
        }}
      />
    </>
  )
}
