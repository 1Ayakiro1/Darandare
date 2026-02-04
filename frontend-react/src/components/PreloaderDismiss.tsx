/**
 * Скрывает HTML-прелоадер после инициализации приложения.
 * Минимальное время показа — чтобы скрыть мигание и подгрузку.
 */
import { useEffect } from 'react'

const MIN_DISPLAY_MS = 450

export function PreloaderDismiss() {
  useEffect(() => {
    const el = document.getElementById('app-preloader')
    if (!el) return

    const hide = () => {
      el.setAttribute('data-hidden', '')
      el.setAttribute('aria-hidden', 'true')
      // Удаляем после завершения transition, чтобы не мешать кликам
      const done = () => {
        el.style.display = 'none'
        el.removeEventListener('transitionend', done)
      }
      el.addEventListener('transitionend', done)
      // Fallback на случай если transitionend не сработает
      const t = parseFloat(getComputedStyle(el).transitionDuration) * 1000 || 350
      setTimeout(done, t + 50)
    }

    const start = performance.now()
    const run = () => {
      const elapsed = performance.now() - start
      const remaining = Math.max(0, MIN_DISPLAY_MS - elapsed)
      setTimeout(hide, remaining)
    }

    run()
  }, [])

  return null
}
