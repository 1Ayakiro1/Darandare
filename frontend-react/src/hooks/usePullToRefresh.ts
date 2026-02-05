import { useCallback, useEffect, useRef, useState } from 'react'

const PULL_THRESHOLD = 80
const RESISTANCE = 0.5

interface UsePullToRefreshOptions {
  onRefresh: () => Promise<void>
  enabled?: boolean
  /** Element to attach listeners to; defaults to document for window scroll */
  targetRef?: React.RefObject<HTMLElement | null>
}

export function usePullToRefresh({ onRefresh, enabled = true, targetRef }: UsePullToRefreshOptions) {
  const [pullDistance, setPullDistance] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const startY = useRef(0)
  const pullDistanceRef = useRef(0)
  const containerRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    pullDistanceRef.current = pullDistance
  }, [pullDistance])

  const getScrollTop = useCallback(() => {
    const el = targetRef?.current ?? (typeof document !== 'undefined' ? document.documentElement : null)
    if (!el) return 0
    if (el === document.documentElement) {
      return window.scrollY ?? document.documentElement.scrollTop
    }
    return (el as HTMLElement).scrollTop
  }, [targetRef])

  const handleTouchStart = useCallback(
    (e: TouchEvent) => {
      if (!enabled || isRefreshing) return
      startY.current = e.touches[0].clientY
      containerRef.current = targetRef?.current ?? document.documentElement
    },
    [enabled, isRefreshing, targetRef]
  )

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!enabled || isRefreshing) return
      const scrollTop = getScrollTop()
      if (scrollTop > 5) return
      const currentY = e.touches[0].clientY
      const diff = currentY - startY.current
      if (diff > 0) {
        e.preventDefault()
        const distance = Math.min(diff * RESISTANCE, PULL_THRESHOLD * 1.5)
        setPullDistance(distance)
      } else {
        setPullDistance(0)
      }
    },
    [enabled, isRefreshing, getScrollTop]
  )

  const handleTouchEnd = useCallback(
    async () => {
      if (!enabled) return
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
    },
    [enabled, onRefresh]
  )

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
