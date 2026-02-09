import { useCallback, useEffect, useRef, useState } from 'react'

export const PULL_THRESHOLD = 80
const MAX_PULL = 130
const RESISTANCE_BASE = 0.45
/** Minimum vertical delta before we lock direction */
const DIRECTION_LOCK_THRESHOLD = 8

/** Selectors for overlay elements that should block pull-to-refresh */
const OVERLAY_SELECTORS =
  '[data-vaul-drawer], [role="dialog"], [data-radix-popper-content-wrapper], [data-state="open"][class*="Sheet"]'

/** Selectors for horizontal scroll containers */
const HORIZONTAL_SCROLL_SELECTORS =
  '[data-horizontal-scroll], .overflow-x-auto, .overflow-x-scroll, .snap-x, .scrollbar-hide'

interface UsePullToRefreshOptions {
  onRefresh: () => Promise<void>
  enabled?: boolean
  /** Element to attach listeners to; defaults to document for window scroll */
  targetRef?: React.RefObject<HTMLElement | null>
}

/**
 * Rubber-band resistance: ease-out curve so pulling gets harder.
 * Returns a value between 0 and MAX_PULL.
 */
function applyResistance(rawDelta: number): number {
  if (rawDelta <= 0) return 0
  // Logarithmic resistance: starts easy, gets harder
  const clamped = Math.min(rawDelta * RESISTANCE_BASE, MAX_PULL * 2)
  return MAX_PULL * (1 - Math.exp(-clamped / MAX_PULL))
}

export function usePullToRefresh({ onRefresh, enabled = true, targetRef }: UsePullToRefreshOptions) {
  const [pullDistance, setPullDistance] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const startY = useRef(0)
  const startX = useRef(0)
  const pulling = useRef(false)
  /** null = undecided, 'vertical' = PTR active, 'horizontal' = PTR blocked */
  const directionRef = useRef<'vertical' | 'horizontal' | null>(null)
  const pullDistanceRef = useRef(0)

  useEffect(() => {
    pullDistanceRef.current = pullDistance
  }, [pullDistance])

  const getScrollTop = useCallback(() => {
    const el =
      targetRef?.current ?? (typeof document !== 'undefined' ? document.documentElement : null)
    if (!el) return 0
    if (el === document.documentElement) {
      return window.scrollY ?? document.documentElement.scrollTop
    }
    return (el as HTMLElement).scrollTop
  }, [targetRef])

  const handleTouchStart = useCallback(
    (e: TouchEvent) => {
      if (!enabled || isRefreshing) return

      const target = e.target as HTMLElement

      // Block if touch starts inside a drawer, dialog, or sheet overlay
      if (target.closest(OVERLAY_SELECTORS)) return

      const scrollTop = getScrollTop()
      if (scrollTop > 5) return

      startY.current = e.touches[0].clientY
      startX.current = e.touches[0].clientX
      pulling.current = true
      directionRef.current = null // Reset direction lock
    },
    [enabled, isRefreshing, getScrollTop]
  )

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!enabled || isRefreshing || !pulling.current) return

      const scrollTop = getScrollTop()
      if (scrollTop > 5) {
        pulling.current = false
        directionRef.current = null
        setPullDistance(0)
        return
      }

      const currentY = e.touches[0].clientY
      const currentX = e.touches[0].clientX
      const diffY = currentY - startY.current
      const diffX = currentX - startX.current

      // Direction lock: decide once whether this is a horizontal or vertical gesture
      if (directionRef.current === null) {
        const absDiffY = Math.abs(diffY)
        const absDiffX = Math.abs(diffX)

        // Wait until we have enough movement to decide
        if (absDiffY < DIRECTION_LOCK_THRESHOLD && absDiffX < DIRECTION_LOCK_THRESHOLD) return

        if (absDiffX > absDiffY) {
          // Horizontal gesture — check if inside a horizontal scroll container
          const target = e.target as HTMLElement
          if (target.closest(HORIZONTAL_SCROLL_SELECTORS)) {
            directionRef.current = 'horizontal'
            pulling.current = false
            setPullDistance(0)
            return
          }
        }
        directionRef.current = 'vertical'
      }

      if (directionRef.current === 'horizontal') return

      if (diffY > 0) {
        e.preventDefault()
        setPullDistance(applyResistance(diffY))
      } else {
        setPullDistance(0)
      }
    },
    [enabled, isRefreshing, getScrollTop]
  )

  const handleTouchEnd = useCallback(async () => {
    if (!enabled || !pulling.current) return
    pulling.current = false
    directionRef.current = null
    const currentPull = pullDistanceRef.current
    if (currentPull >= PULL_THRESHOLD && !isRefreshing) {
      setIsRefreshing(true)
      setPullDistance(0)
      try {
        await onRefresh()
      } finally {
        setIsRefreshing(false)
      }
    } else {
      setPullDistance(0)
    }
  }, [enabled, onRefresh, isRefreshing])

  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return
    const target = targetRef?.current ?? document
    const startHandler = handleTouchStart as EventListener
    const moveHandler = handleTouchMove as EventListener
    const endHandler = handleTouchEnd as EventListener
    target.addEventListener('touchstart', startHandler, { passive: true })
    target.addEventListener('touchmove', moveHandler, { passive: false })
    target.addEventListener('touchend', endHandler, { passive: true })
    return () => {
      target.removeEventListener('touchstart', startHandler)
      target.removeEventListener('touchmove', moveHandler)
      target.removeEventListener('touchend', endHandler)
    }
  }, [enabled, handleTouchStart, handleTouchMove, handleTouchEnd, targetRef])

  return { pullDistance, isRefreshing }
}
