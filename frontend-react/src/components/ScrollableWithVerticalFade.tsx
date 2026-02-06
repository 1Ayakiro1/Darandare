/**
 * Обёртка для вертикально прокручиваемого контента с fade-индикаторами сверху/снизу.
 * Мягкий градиент (scroll-fade-vertical-*) — единый стиль для HomePage и ProfilePage.
 */

import { useEffect, useState, useRef, useCallback, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

type ScrollableWithVerticalFadeProps = {
  children: ReactNode
  className?: string
}

export function ScrollableWithVerticalFade({ children, className }: ScrollableWithVerticalFadeProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [fade, setFade] = useState({ top: false, bottom: false })

  const updateFade = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const { scrollTop, scrollHeight, clientHeight } = el
    const hasOverflow = scrollHeight - clientHeight > 2
    const threshold = 4
    setFade({
      top: hasOverflow && scrollTop > threshold,
      bottom: hasOverflow && scrollTop + clientHeight < scrollHeight - threshold,
    })
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    updateFade()
    const ro = new ResizeObserver(updateFade)
    ro.observe(el)
    return () => ro.disconnect()
  }, [updateFade])

  return (
    <div className={cn('relative flex-1 min-h-0 flex flex-col', className)}>
      <div ref={scrollRef} onScroll={updateFade} className="flex-1 min-h-0 overflow-y-auto">
        {children}
      </div>
      <div
        className={cn(
          'absolute left-0 right-0 top-0 h-10 pointer-events-none scroll-fade-vertical-top transition-opacity duration-300 z-10',
          fade.top ? 'opacity-100' : 'opacity-0'
        )}
        aria-hidden
      />
      <div
        className={cn(
          'absolute left-0 right-0 bottom-0 h-10 pointer-events-none scroll-fade-vertical-bottom transition-opacity duration-300 z-10',
          fade.bottom ? 'opacity-100' : 'opacity-0'
        )}
        aria-hidden
      />
    </div>
  )
}
