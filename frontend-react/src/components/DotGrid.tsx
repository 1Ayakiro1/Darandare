/**
 * Dot grid background — анимированный, два слоя для глубины.
 * CSS-only, theme-aware. Respects prefers-reduced-motion.
 */

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

const DOT_SIZE = 1
const SPACING_1 = 20
const SPACING_2 = 32

export function DotGrid({ className }: { className?: string }) {
  const [reduceMotion, setReduceMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduceMotion(mq.matches)
    const handler = () => setReduceMotion(mq.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const dotStyle = (spacing: number) =>
    `radial-gradient(circle at center, hsl(var(--foreground) / 0.15) ${DOT_SIZE}px, transparent ${DOT_SIZE}px)`

  return (
    <div className={cn('absolute inset-0 overflow-hidden', className)} aria-hidden>
      {/* Слой 1 — быстрее, по диагонали */}
      <div
        className={cn(
          'absolute inset-0',
          !reduceMotion && 'animate-dot-grid-drift-1'
        )}
        style={{
          backgroundImage: dotStyle(SPACING_1),
          backgroundSize: `${SPACING_1}px ${SPACING_1}px`,
        }}
      />
      {/* Слой 2 — медленнее, противоположное направление (глубина) */}
      <div
        className={cn(
          'absolute inset-0 opacity-70',
          !reduceMotion && 'animate-dot-grid-drift-2'
        )}
        style={{
          backgroundImage: dotStyle(SPACING_2),
          backgroundSize: `${SPACING_2}px ${SPACING_2}px`,
        }}
      />
    </div>
  )
}
