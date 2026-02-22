/** Remove server-injected link/script so client Layout is the single source. In dev, RR/Vite inject styles/scripts with URLs like /@vite/, /@id/, or entry path — we must remove all of them to avoid hydration mismatch. */
function clearServerInjectedAssets() {
  const toRemove: Element[] = []
  document.querySelectorAll('head link[href]').forEach((el) => {
    const link = el as HTMLLinkElement
    const rel = (link.rel || '').toLowerCase()
    const href = link.href || ''
    // Keep only favicon/manifest/preload for static assets; remove all stylesheet and modulepreload (app will re-add via <Links />)
    if (rel === 'stylesheet' || rel === 'modulepreload') toRemove.push(el)
    else if (href && (href.includes('/assets/') || href.includes('node_modules') || href.includes('/@vite/') || href.includes('/@id/'))) toRemove.push(el)
  })
  document.querySelectorAll('head script[src], body script[src]').forEach((el) => toRemove.push(el))
  toRemove.forEach((el) => el.remove())
}

/** Clear #root so we always do a clean client-only mount; no hydration over server HTML. */
function clearRoot() {
  const r = document.getElementById('root')
  if (r) r.innerHTML = ''
}

const isTauriEnv = typeof (window as unknown as { __TAURI__?: unknown }).__TAURI__ !== 'undefined'
const hasTauriParam = typeof window !== 'undefined' && window.location.search.includes('tauri=1')
const isNormalBrowser = !isTauriEnv && !hasTauriParam

// Run sync before any import that might trigger RR/hydration.
if (typeof document !== 'undefined') {
  if (!isNormalBrowser) {
    clearServerInjectedAssets()
    clearRoot()
  }
  // Browser with ?tauri=1: server sent modified HTML; redirect once to load app without the param.
  if (!isTauriEnv && hasTauriParam) {
    const u = new URL(window.location.href)
    u.searchParams.delete('tauri')
    window.location.replace(u.pathname + (u.search || '?'))
    throw new Error('Redirecting to drop tauri=1')
  }
}

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function showFatalError(rootEl: HTMLElement, title: string, detail: string) {
  rootEl.innerHTML = ''
  rootEl.style.cssText = 'padding:1.5rem;font-family:system-ui,sans-serif;max-width:42rem;'
  rootEl.innerHTML = `<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:0.5rem;padding:1rem;">
    <h2 style="margin:0 0 0.5rem;color:#b91c1c;">${escapeHtml(title)}</h2>
    <pre style="margin:0;font-size:0.875rem;white-space:pre-wrap;word-break:break-all;">${escapeHtml(detail)}</pre>
    <p style="margin:0.75rem 0 0;font-size:0.875rem;">Проверьте консоль (F12 / DevTools).</p>
  </div>`
}

/** Normal browser (no Tauri, no ?tauri=1): mount with createRoot. SPA (ssr: false) so we avoid hydration mismatch. */
function hydrateApp() {
  const rootEl = document.getElementById('root')
  if (!rootEl) {
    requestAnimationFrame(hydrateApp)
    return
  }
  // Run Supabase client init early so detectSessionInUrl can read OAuth hash before React mounts
  import('@/lib/supabase').then(() =>
  import('react').then((React) =>
    import('react-dom/client').then(({ createRoot }) =>
      import('react-router/dom').then(({ HydratedRouter }) => {
        React.startTransition(() => {
          createRoot(rootEl).render(
            React.createElement(React.StrictMode, null, React.createElement(HydratedRouter)),
          )
        })
      }),
    ),
  ))
}

/** Tauri or modified HTML: mount with createRoot and show hint (no HydratedRouter). */
function mount() {
  const rootEl = document.getElementById('root')
  if (!rootEl) {
    requestAnimationFrame(mount)
    return
  }

  if (typeof (window as unknown as { __reactRouterContext?: unknown }).__reactRouterContext === 'undefined') {
    showFatalError(
      rootEl,
      'React Router: нет контекста',
      'В HTML отсутствует window.__reactRouterContext (инлайн-скрипты могли быть заблокированы CSP или сборка не сгенерировала index.html с глобалами). Соберите проект через npm run build:tauri и убедитесь, что dist/client/index.html содержит __reactRouterContext.',
    )
    return
  }

  const title = isTauriEnv
    ? 'Tauri dev: используйте сборку или браузер'
    : 'Откройте приложение без ?tauri=1'
  const detail = isTauriEnv
    ? 'HydratedRouter не поддерживает монтирование через createRoot (только hydrateRoot). Откройте в браузере http://localhost:5173 (без параметров) или соберите: npm run build:tauri'
    : 'Эта страница загружена с параметром ?tauri=1, поэтому показывается подсказка. Уберите ?tauri=1 из адресной строки и перезагрузите — приложение запустится.'

  import('react').then((React) =>
    import('react-dom/client').then(({ createRoot }) => {
      createRoot(rootEl).render(
        <div
          style={{
            padding: '1.5rem',
            fontFamily: 'system-ui, sans-serif',
            maxWidth: '42rem',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '0.5rem',
            margin: '1rem',
          }}
        >
          <h2 style={{ margin: '0 0 0.5rem', color: '#b91c1c' }}>{title}</h2>
          <pre style={{ margin: 0, fontSize: '0.875rem', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {detail}
          </pre>
          {isTauriEnv ? (
            <p style={{ margin: '0.75rem 0 0', fontSize: '0.875rem' }}>Проверьте консоль (F12 / DevTools).</p>
          ) : (
            <p style={{ margin: '0.75rem 0 0', fontSize: '0.875rem' }}>
              <a href={`http://localhost:5173/?_=${Date.now()}`} style={{ color: '#2563eb' }} rel="noreferrer">
                Открыть http://localhost:5173 без параметра
              </a>
              <br />
              <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.5rem', display: 'inline-block' }}>
                Если снова видите подсказку — жёсткая перезагрузка (Ctrl+Shift+R) или режим инкогнито.
              </span>
            </p>
          )}
        </div>,
      )
    }),
  )
}

if (typeof document !== 'undefined') {
  const run = () => (isNormalBrowser ? hydrateApp() : mount())
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run)
  } else {
    run()
  }
}
