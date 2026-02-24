/**
 * Shared meta line: hubs (with HubCardPopover) + time.
 * Hubs: as many as fit in width, last visible truncated with ellipsis, rest as "+N".
 */
import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { HubCardPopover } from '@/components/community/HubCardPopover'
import { getHubDisplayName } from '@/lib/hub-i18n'
import { useTranslation } from '@/hooks/useTranslation'
import type { HubRef } from '@/types/hub'

export interface ArticleCardMetaProps {
  hubs: HubRef[] | undefined
  createdAt: string
  formatRelativeTime: (date: string) => string
  /** Compact mode: only affects initial visibleCount guess */
  compact?: boolean
  showHubs?: boolean
  showTime?: boolean
  className?: string
}

const GAP_PX = 6
/** Min width for the truncated hub so "..." always fits */
const MIN_TRUNCATED_PX = 32
/** Reserve space so "+N" and ellipsis are never clipped */
const SAFETY_MARGIN_PX = 12

function useVisibleHubCount(
  hubList: HubRef[],
  containerRef: React.RefObject<HTMLDivElement | null>,
  rulerRef: React.RefObject<HTMLDivElement | null>,
  plusWidthRef: React.RefObject<HTMLDivElement | null>,
  compact: boolean
) {
  const [visibleCount, setVisibleCount] = useState(() => (compact ? 1 : 2))
  const n = hubList.length

  useLayoutEffect(() => {
    if (n === 0 || !containerRef.current || !rulerRef.current) return

    const container = containerRef.current
    const ruler = rulerRef.current
    const plusEl = plusWidthRef.current

    const update = () => {
      const containerWidth = Math.max(0, container.offsetWidth - SAFETY_MARGIN_PX)
      const children = Array.from(ruler.children) as HTMLElement[]
      if (children.length < n) return

      const hubWidths = children.slice(0, n).map((el) => el.offsetWidth)
      const plusWidth = plusEl ? plusEl.offsetWidth : 48

      let maxK = 0
      for (let k = 0; k <= n; k++) {
        const fullSum = k === 0 ? 0 : hubWidths.slice(0, k).reduce((a, b) => a + b, 0)
        const restCount = n - k - 1
        const total =
          k < n
            ? fullSum + MIN_TRUNCATED_PX + (restCount > 0 ? plusWidth : 0) + (k + 1 + (restCount > 0 ? 1 : 0)) * GAP_PX
            : fullSum + (n - 1) * GAP_PX
        if (total <= containerWidth) maxK = k
        else break
      }

      setVisibleCount((prev) => (prev !== maxK ? maxK : prev))
    }

    update()
    const ro = new ResizeObserver(update)
    ro.observe(container)

    return () => ro.disconnect()
  }, [n, compact])

  return visibleCount
}

export function ArticleCardMeta({
  hubs,
  createdAt,
  formatRelativeTime,
  compact = false,
  showHubs = true,
  showTime = true,
  className = '',
}: ArticleCardMetaProps) {
  const { t } = useTranslation()
  const hubList = hubs ?? []
  const n = hubList.length
  const containerRef = useRef<HTMLDivElement>(null)
  const rulerRef = useRef<HTMLDivElement>(null)
  const plusWidthRef = useRef<HTMLDivElement>(null)

  const visibleCount = useVisibleHubCount(hubList, containerRef, rulerRef, plusWidthRef, compact)
  const hasHubs = showHubs && n > 0
  const restCount = n - visibleCount - 1
  const showPlus = restCount > 0

  return (
    <div
      className={`relative flex items-center gap-1.5 text-xs text-muted-foreground flex-wrap ${className}`.trim()}
    >
      {hasHubs && (
        <>
          {/* Ruler: off-screen, same font/size, for measuring hub name widths */}
          <div
            ref={rulerRef}
            aria-hidden
            className="absolute left-[-9999px] top-0 flex items-center gap-1.5 text-xs text-muted-foreground whitespace-nowrap opacity-0 pointer-events-none"
          >
            {hubList.map((hub) => (
              <span key={hub.id}>{getHubDisplayName(hub, t)}</span>
            ))}
          </div>
          <div
            ref={plusWidthRef}
            aria-hidden
            className="absolute left-[-9999px] top-0 text-xs text-muted-foreground opacity-0 pointer-events-none"
          >
            · +{n > 1 ? n - 1 : 99}
          </div>

          <div
            ref={containerRef}
            className="min-w-0 flex-1 flex items-center gap-1.5 overflow-hidden flex-nowrap"
          >
            {hubList.slice(0, visibleCount).map((hub, i) => (
              <span key={hub.id} className="inline-flex items-center shrink-0 gap-1.5">
                {i > 0 && <span className="text-muted-foreground/70 shrink-0">·</span>}
                <HubCardPopover hub={hub}>
                  <Link
                    to={`/community/hubs/${hub.slug}`}
                    className="hover:text-foreground transition-colors whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {getHubDisplayName(hub, t)}
                  </Link>
                </HubCardPopover>
              </span>
            ))}
            {visibleCount < n && (
              <>
                {visibleCount > 0 && <span className="text-muted-foreground/70 shrink-0">·</span>}
                <span className="min-w-[32px] flex-1 overflow-hidden shrink">
                  <HubCardPopover hub={hubList[visibleCount]}>
                    <Link
                      to={`/community/hubs/${hubList[visibleCount].slug}`}
                      className="hover:text-foreground transition-colors block min-w-0 truncate max-w-full"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {getHubDisplayName(hubList[visibleCount], t)}
                    </Link>
                  </HubCardPopover>
                </span>
                {showPlus && (
                  <>
                    <span className="text-muted-foreground/70 shrink-0">·</span>
                    <span className="text-muted-foreground shrink-0">+{restCount}</span>
                  </>
                )}
              </>
            )}
          </div>
          {showTime && <span className="text-muted-foreground/70 shrink-0">·</span>}
        </>
      )}
      {showTime && <span className="shrink-0">{formatRelativeTime(createdAt)}</span>}
    </div>
  )
}
