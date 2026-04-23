import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

const HIGHLIGHT_DURATION_MS = 2000
const RETRY_DELAYS_MS = [100, 300, 500, 1000, 2000]

/**
 * On mount or hash change, if location.hash is a comment id (e.g. #comment-123),
 * scrolls to that element once it exists and applies highlight-comment class.
 * Used on article/post/discussion pages so deep links from notifications work after comments render.
 * Also handles same-page navigation (e.g. clicking a notification while already on the page).
 */
export function useScrollToComment() {
  const location = useLocation()
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const retryIndexRef = useRef(0)
  const lastScrolledHashRef = useRef<string | null>(null)

  useEffect(() => {
    const rawHash = location.hash
    if (!rawHash || !rawHash.startsWith('#comment-')) return

    // Avoid re-scrolling to the same hash (e.g. on re-render without actual navigation)
    if (lastScrolledHashRef.current === rawHash) return

    const id = rawHash.slice(1)

    function tryScroll() {
      const el = typeof document !== 'undefined' ? document.getElementById(id) : null
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        el.classList.add('highlight-comment')
        lastScrolledHashRef.current = rawHash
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
