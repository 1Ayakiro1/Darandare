/**
 * Dot grid background — один слой, анимированный.
 * CSS-only, theme-aware. Respects prefers-reduced-motion.
 */

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

const DOT_SIZE = 1
const SPACING = 20

export function DotGrid({ className }: { className?: string }) {
  const [reduceMotion, setReduceMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduceMotion(mq.matches)
    const handler = () => setReduceMotion(mq.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  return (
    <div
      className={cn(
        'absolute inset-0 overflow-hidden',
        !reduceMotion && 'animate-dot-grid-drift-1',
        className
      )}
      aria-hidden
      style={{
        backgroundImage: `radial-gradient(circle at center, hsl(var(--foreground) / 0.15) ${DOT_SIZE}px, transparent ${DOT_SIZE}px)`,
        backgroundSize: `${SPACING}px ${SPACING}px`,
      }}
    />
  )
}
