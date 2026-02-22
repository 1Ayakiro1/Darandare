import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { HydratedRouter } from 'react-router/dom'

// Run Supabase client init so detectSessionInUrl can read OAuth hash before router runs
void import('@/lib/supabase')

function run() {
  try {
    hydrateRoot(
      document,
      <StrictMode>
        <HydratedRouter />
      </StrictMode>,
    )
  } catch (err) {
    const root = document.getElementById('root')
    if (root) {
      root.innerHTML = ''
      const msg = err instanceof Error ? err.message : String(err)
      root.innerHTML = `<div style="padding:1.5rem;font-family:system-ui,sans-serif;max-width:42rem;background:#fef2f2;border:1px solid #fecaca;border-radius:0.5rem;">
        <h2 style="margin:0 0 0.5rem;color:#b91c1c;">Ошибка загрузки</h2>
        <pre style="margin:0;font-size:0.875rem;white-space:pre-wrap;word-break:break-all;">${msg.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')}</pre>
        <p style="margin:0.75rem 0 0;font-size:0.875rem;">Проверьте консоль (F12 / DevTools).</p>
      </div>`
    }
    throw err
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', run)
} else {
  run()
}
