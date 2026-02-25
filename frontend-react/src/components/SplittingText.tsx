import { useRef, useState, useEffect } from 'react'
import { motion } from 'motion/react'
import { cn } from '@/lib/utils'

type SplitMode = 'chars' | 'words'

interface SplittingTextProps {
  children: React.ReactNode
  split?: SplitMode
  staggerDelay?: number
  className?: string
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span'
  /** false = animate on mount (hero), true = wait for scroll into view */
  delayUntilInView?: boolean
}

export function SplittingText({
  children,
  split = 'chars',
  staggerDelay = 0.03,
  className,
  as: Tag = 'span',
  delayUntilInView = true,
}: SplittingTextProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const [reduceMotion, setReduceMotion] = useState(false)
  const [inView, setInView] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduceMotion(mq.matches)
    const handler = () => setReduceMotion(mq.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    if (!mounted || reduceMotion || !delayUntilInView) {
      if (mounted && !delayUntilInView) setInView(true)
      return
    }
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setInView(true)
      },
      { threshold: 0.1, rootMargin: '50px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [mounted, reduceMotion, delayUntilInView])

  useEffect(() => {
    if (mounted && !delayUntilInView) setInView(true)
  }, [mounted, delayUntilInView])

  const text = typeof children === 'string' ? children : String(children ?? '')
  const units =
    split === 'chars'
      ? text.split('')
      : text.split(/(\s+)/).filter((s) => s.length > 0)

  if (!mounted || reduceMotion) {
    return <Tag className={cn(className)}>{text}</Tag>
  }

  if (!inView) {
    return (
      <span ref={ref} className="block">
        <Tag className={cn('invisible', className)}>{text}</Tag>
      </span>
    )
  }

  const isBlock = ['h1', 'h2', 'h3', 'p'].includes(Tag as string)
  return (
    <Tag className={cn(isBlock ? 'block' : 'inline', className)}>
      {units.map((unit, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.4,
            delay: i * staggerDelay,
            ease: [0.25, 0.4, 0.25, 1],
          }}
          className="inline-block"
          style={split === 'words' ? { whiteSpace: unit.match(/\s/) ? 'pre' : undefined } : undefined}
        >
          {unit}
        </motion.span>
      ))}
    </Tag>
  )
}
