import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { HydratedRouter } from 'react-router/dom'

// Run Supabase client init so detectSessionInUrl can read OAuth hash before router runs
void import('@/lib/supabase')

if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister();
    }
  });
}

function hidePreloader() {
  const el = document.getElementById('app-preloader')
  if (el) {
    el.setAttribute('data-hidden', '')
    el.setAttribute('aria-hidden', 'true')
    document.documentElement.classList.remove('preloader-active')
    el.style.display = 'none'
  }
}

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function run() {
  try {
    hydrateRoot(
      document,
      <StrictMode>
        <HydratedRouter />
      </StrictMode>,
    )
  } catch (err) {
    hidePreloader()
    const root = document.getElementById('root')
    if (root) {
      root.innerHTML = ''
      const isDev = import.meta.env.DEV
      const msg = err instanceof Error ? err.message : String(err)
      const displayMsg = isDev ? escapeHtml(msg) : ''
      root.innerHTML = `<div style="padding:1.5rem;font-family:system-ui,sans-serif;max-width:42rem;background:#fef2f2;border:1px solid #fecaca;border-radius:0.5rem;">
        <h2 style="margin:0 0 0.5rem;color:#b91c1c;">Ошибка загрузки</h2>
        ${isDev ? `<pre style="margin:0;font-size:0.875rem;white-space:pre-wrap;word-break:break-all;">${displayMsg}</pre><p style="margin:0.75rem 0 0;font-size:0.875rem;">Проверьте консоль (F12 / DevTools).</p>` : '<p style="margin:0;font-size:0.875rem;">Обновите страницу или попробуйте позже.</p>'}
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
