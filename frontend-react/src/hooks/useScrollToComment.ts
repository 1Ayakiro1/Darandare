import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

const HIGHLIGHT_DURATION_MS = 2000
const RETRY_DELAYS_MS = [100, 300, 500, 1000]

/**
 * On mount, if location.hash is a comment id (e.g. #comment-123),
 * scrolls to that element once it exists and applies highlight-comment class.
 * Used on the article page so deep links from notifications work after comments render.
 */
export function useScrollToComment() {
  const location = useLocation()
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const retryIndexRef = useRef(0)

  useEffect(() => {
    const rawHash = location.hash
    if (!rawHash || !rawHash.startsWith('#comment-')) return

    const id = rawHash.slice(1)

    function tryScroll() {
      const el = typeof document !== 'undefined' ? document.getElementById(id) : null
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        el.classList.add('highlight-comment')
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current)
          timeoutRef.current = null
        }
        timeoutRef.current = setTimeout(() => {
          el.classList.remove('highlight-comment')
          timeoutRef.current = null
        }, HIGHLIGHT_DURATION_MS)
        return true
      }
      return false
    }

    if (tryScroll()) return

    const scheduleRetry = () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
        timeoutRef.current = null
      }
      const delay = RETRY_DELAYS_MS[retryIndexRef.current]
      if (delay === undefined) return
      timeoutRef.current = setTimeout(() => {
        if (tryScroll()) return
        retryIndexRef.current += 1
        scheduleRetry()
      }, delay)
    }
    scheduleRetry()

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
        timeoutRef.current = null
      }
      retryIndexRef.current = 0
    }
  }, [location.hash])
}
