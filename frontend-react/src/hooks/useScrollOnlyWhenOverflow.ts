import { useState, useEffect, useCallback, type RefObject, type CSSProperties } from 'react'

/**
 * Returns inline style so the element is only a scroll container when content overflows.
 * When content fits: overflowY: 'hidden' (no scroll). When it overflows: overflowY: 'auto'.
 * Uses ResizeObserver to re-check on size changes. Matches MDN/best practices for
 * "scroll only when needed" without creating a scroll context when content fits.
 */
export function useScrollOnlyWhenOverflow(ref: RefObject<HTMLElement | null>): CSSProperties {
  const [overflowY, setOverflowY] = useState<'auto' | 'hidden'>('auto')

  const update = useCallback(() => {
    const el = ref.current
    if (!el) return
    if (el.clientHeight === 0) return
    const hasOverflow = el.scrollHeight > el.clientHeight
    setOverflowY(hasOverflow ? 'auto' : 'hidden')
  }, [ref])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, update])

  return { overflowY, overflowX: 'hidden' as const }
}
