/**
 * Animated mesh gradient background — floating gradient orbs.
 * Modern, subtle, theme-aware. Respects prefers-reduced-motion.
 */

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

const ORBS = [
  { className: 'animate-mesh-orb-1', delay: 0, style: { background: 'radial-gradient(circle, hsl(var(--primary) / 0.35) 0%, transparent 70%)' } },
  { className: 'animate-mesh-orb-2', delay: 1.2, style: { background: 'radial-gradient(circle, hsl(220 70% 50% / 0.25) 0%, transparent 70%)' } },
  { className: 'animate-mesh-orb-3', delay: 2.5, style: { background: 'radial-gradient(circle, hsl(270 60% 55% / 0.2) 0%, transparent 70%)' } },
  { className: 'animate-mesh-orb-4', delay: 0.8, style: { background: 'radial-gradient(circle, hsl(200 70% 55% / 0.2) 0%, transparent 70%)' } },
  { className: 'animate-mesh-orb-5', delay: 1.8, style: { background: 'radial-gradient(circle, hsl(var(--primary) / 0.2) 0%, transparent 70%)' } },
]

export function MeshGradient({ className }: { className?: string }) {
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
      className={cn('absolute inset-0 overflow-hidden', className)}
      aria-hidden
    >
      {ORBS.map((orb, i) => (
        <div
          key={i}
          className={cn(
            'absolute rounded-full blur-3xl w-[min(100%,480px)] aspect-square',
            reduceMotion ? 'opacity-40' : orb.className
          )}
          style={{
            ...orb.style,
            left: `${20 + (i * 18) % 60}%`,
            top: `${15 + (i * 22) % 65}%`,
            animationDelay: `${orb.delay}s`,
          }}
        />
      ))}
      {/* Subtle noise/grain overlay */}
      <div
        className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        }}
      />
    </div>
  )
}
