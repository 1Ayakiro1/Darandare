import { useState, useEffect, useRef } from 'react'

const APP_SHELL_SCROLL_ID = 'app-shell-scroll'

/** Когда пользователь в пределах этой дистанции (px) от низа скролла — панель показываем (не нужно листать до самого конца). */
const NEAR_BOTTOM_THRESHOLD_PX = 140

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export type UseHideBarOnScrollDownOptions = {
  /** When false, bar is always visible (e.g. desktop). */
  enabled: boolean
  /** Scroll container element ID. Default: app-shell-scroll. */
  scrollContainerId?: string
  /** Disable hide behavior when user prefers reduced motion (accessibility). */
  respectReducedMotion?: boolean
}

/**
 * Hides a sticky bottom bar when the user scrolls down and shows it when scrolling up or at top.
 * Pattern: hide on scroll down, show on scroll up (e.g. LinkedIn, Instagram).
 *
 * Implementation (best practices):
 * - requestAnimationFrame: one update per frame, no jank or excessive setState.
 * - setState only when visibility actually changes (ref guard) to avoid re-render storms.
 * - Listens to #app-shell-scroll (main content scroll), not window.
 * - At scrollTop <= 0 always show; near bottom of content → show; current > last → hide; current < last → show.
 */
export function useHideBarOnScrollDown(options: UseHideBarOnScrollDownOptions): boolean {
  const {
    enabled,
    scrollContainerId = APP_SHELL_SCROLL_ID,
    respectReducedMotion = true,
  } = options

  const [barVisible, setBarVisible] = useState(true)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(getPrefersReducedMotion)
  const lastScrollRef = useRef(0)
  const visibleRef = useRef(true)
  const rafIdRef = useRef<number | null>(null)
  const tickingRef = useRef(false)

  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(m.matches)
    const handler = () => setPrefersReducedMotion(m.matches)
    m.addEventListener('change', handler)
    return () => m.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    if (!enabled) {
      setBarVisible(true)
      visibleRef.current = true
      return
    }
    if (respectReducedMotion && prefersReducedMotion) {
      setBarVisible(true)
      visibleRef.current = true
      return
    }

    const container = document.getElementById(scrollContainerId) as HTMLElement | null
    if (!container) return

    const run = (initialSync = false) => {
      tickingRef.current = false
      rafIdRef.current = null
      const current = container.scrollTop
      const last = lastScrollRef.current
      lastScrollRef.current = current

      if (initialSync) return

      const { scrollHeight, clientHeight } = container
      const distanceFromBottom = scrollHeight - clientHeight - current
      const nearBottom = distanceFromBottom <= NEAR_BOTTOM_THRESHOLD_PX

      let nextVisible: boolean
      if (current <= 0) {
        nextVisible = true
      } else if (nearBottom) {
        nextVisible = true
      } else if (current > last) {
        nextVisible = false
      } else if (current < last) {
        nextVisible = true
      } else {
        return
      }

      if (nextVisible !== visibleRef.current) {
        visibleRef.current = nextVisible
        setBarVisible(nextVisible)
      }
    }

    const handleScroll = () => {
      if (tickingRef.current) return
      tickingRef.current = true
      rafIdRef.current = requestAnimationFrame(() => run(false))
    }

    container.addEventListener('scroll', handleScroll, { passive: true })
    lastScrollRef.current = container.scrollTop
    run(true)

    return () => {
      container.removeEventListener('scroll', handleScroll)
      if (rafIdRef.current != null) cancelAnimationFrame(rafIdRef.current)
    }
  }, [enabled, respectReducedMotion, prefersReducedMotion, scrollContainerId])

  const hideBehaviorActive = enabled && !(respectReducedMotion && prefersReducedMotion)
  return hideBehaviorActive ? barVisible : true
}
