import { useState, useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { Sparkle } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import type { Article } from '@/types/article'
import type { FeedEntry } from '@/hooks/useFeedAds'

interface TwoColumnMasonryProps {
  entries: FeedEntry<Article>[]
  shouldReduceMotion: boolean
  placeholderText: string
  renderItem: (article: Article, idx: number) => React.ReactNode
  renderAd?: (ad: FeedEntry<Article>) => React.ReactNode
}

export function TwoColumnMasonry({ 
  entries, 
  shouldReduceMotion, 
  placeholderText,
  renderItem,
  renderAd,
}: TwoColumnMasonryProps) {
  const leftInnerRef = useRef<HTMLDivElement>(null)
  const rightInnerRef = useRef<HTMLDivElement>(null)
  const [shorterCol, setShorterCol] = useState<1 | 2 | null>(null)
  const [placeholderGap, setPlaceholderGap] = useState(0)

  const leftEntries = entries.filter((_, i) => i % 2 === 0)
  const rightEntries = entries.filter((_, i) => i % 2 === 1)

  useEffect(() => {
    if (!leftInnerRef.current || !rightInnerRef.current) return
    
    const observer = new ResizeObserver(() => {
      const h1 = leftInnerRef.current?.offsetHeight || 0
      const h2 = rightInnerRef.current?.offsetHeight || 0
      
      const diff = Math.abs(h1 - h2)
      setPlaceholderGap(diff)
      if (diff < 50) {
        setShorterCol(null)
      } else {
        const shorterIsLeft = h1 < h2
        setShorterCol(shorterIsLeft ? 1 : 2)
      }
    })

    observer.observe(leftInnerRef.current)
    observer.observe(rightInnerRef.current)

    return () => observer.disconnect()
  }, [entries])

  const renderPlaceholder = () => {
    const isCompact = placeholderGap > 0 && placeholderGap < 200

    return (
      <div
        className={cn(
          "flex-1 box-border rounded-[var(--radius-lg)] border-2 border-dashed border-border/40 bg-surface-subtle/20 flex flex-col items-center justify-center text-muted-foreground/60 p-6 text-center select-none mt-4"
        )}
      >
        {!isCompact && (
          <div className="rounded-full bg-surface-subtle p-3 mb-3">
            <Sparkle className="w-5 h-5 text-primary/60" />
          </div>
        )}
        <span className={cn("text-sm font-medium", isCompact && "mt-1")}>
          {placeholderText}
        </span>
      </div>
    )
  }

  const renderEntry = (entry: FeedEntry<Article>, idx: number) => {
    if (entry.type === 'ad') {
      return (
        <div key={`ad-${entry.data.id}`}>
          {renderAd ? renderAd(entry) : null}
        </div>
      )
    }
    return (
      <motion.div
        key={entry.data.id}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : { duration: 0.25, delay: Math.min(idx * 0.06, 0.45) }
        }
      >
        {renderItem(entry.data, idx)}
      </motion.div>
    )
  }

  return (
    <div className="flex items-stretch gap-4">
      <div className="flex-1 min-w-0">
        <div className="flex h-full flex-col min-w-0">
          {leftEntries.length > 0 && (
            <div className="flex flex-col gap-4" ref={leftInnerRef}>
              {leftEntries.map((entry, idx) => renderEntry(entry, idx * 2))}
            </div>
          )}
          {shorterCol === 1 && renderPlaceholder()}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex h-full flex-col min-w-0">
          {rightEntries.length > 0 && (
            <div className="flex flex-col gap-4" ref={rightInnerRef}>
              {rightEntries.map((entry, idx) => renderEntry(entry, idx * 2 + 1))}
            </div>
          )}
          {shorterCol === 2 && renderPlaceholder()}
        </div>
      </div>
    </div>
  )
}
