/**
 * Renders the settings gear spin animation in a portal at document.body.
 * Used when navigating to settings from a route whose layout will unmount
 * (_appshell/for-you, admin): the animation runs here so it survives the transition.
 */
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Gear } from '@phosphor-icons/react'
import { animate } from 'motion'
import { useReducedMotion } from 'motion/react'
import { useGearAnimationStore } from '@/stores/gearAnimationStore'

const DURATION = 0.5
const EASE = 'easeOut'

function GearAnimationOverlay() {
  const rect = useGearAnimationStore((s) => s.rect)
  const clear = useGearAnimationStore((s) => s.clear)
  const prefersReducedMotion = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!rect || !ref.current) return
    if (prefersReducedMotion) {
      clear()
      return
    }
    const el = ref.current
    animate(el, { rotate: 0, scale: 1 }, { duration: 0 })
      .then(() => animate(el, { rotate: 360, scale: [1, 1.15, 1] }, { duration: DURATION, ease: EASE }))
      .then(() => clear())
      .catch(() => clear())
  }, [rect, prefersReducedMotion, clear])

  if (!rect) return null

  return createPortal(
    <div
      ref={ref}
      className="flex items-center justify-center rounded-[var(--radius-md)] bg-surface-hover"
      style={{
        position: 'fixed',
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        transformOrigin: 'center center',
        pointerEvents: 'none',
        zIndex: 9999,
      }}
      aria-hidden
    >
      <Gear className="h-6 w-6 shrink-0 text-foreground" weight="fill" />
    </div>,
    document.body
  )
}

export function GearAnimationPortal() {
  return <GearAnimationOverlay />
}
