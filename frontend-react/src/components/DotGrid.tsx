/**
 * Dot grid background — один слой, анимированный.
 * CSS-only, theme-aware. Respects prefers-reduced-motion.
 */

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { useThemeStore } from '@/stores/themeStore'

const DOT_SIZE = 1
const SPACING = 20

interface DotGridProps {
  className?: string
  /** Stronger dots for better visibility on light theme (e.g. auth page) */
  strong?: boolean
}

export function DotGrid({ className, strong }: DotGridProps) {
  const [reduceMotion, setReduceMotion] = useState(false)
  const resolvedTheme = useThemeStore((s) => s.resolvedTheme)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduceMotion(mq.matches)
    const handler = () => setReduceMotion(mq.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  // Light theme: use darker fixed color for visibility on light bg; dark theme: use foreground
  const isLight = resolvedTheme === 'light'
  const dotColor = strong && isLight
    ? 'hsl(0 0% 0% / 0.6)' // Black, 60% opacity for maximum visibility
    : `hsl(var(--foreground) / ${strong ? 0.28 : 0.22})`
  const dotSize = strong && isLight ? 1.5 : DOT_SIZE

  return (
    <div
      className={cn(
        'absolute inset-0 overflow-hidden',
        !reduceMotion && 'animate-dot-grid-drift-1',
        className
      )}
      aria-hidden
      style={{
        backgroundImage: `radial-gradient(circle at center, ${dotColor} ${dotSize}px, transparent ${dotSize}px)`,
        backgroundSize: `${SPACING}px ${SPACING}px`,
      }}
    />
  )
}
