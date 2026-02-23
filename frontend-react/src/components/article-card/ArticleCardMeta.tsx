/**
 * Shared meta line: hubs (with HubCardPopover) + time.
 * Compact: grid = first 1 hub + "+N"; list = first 2–3 hubs + "+N".
 */
import { Link } from 'react-router'
import { HubCardPopover } from '@/components/community/HubCardPopover'
import { getHubDisplayName } from '@/lib/hub-i18n'
import { useTranslation } from '@/hooks/useTranslation'
import type { HubRef } from '@/types/hub'

export interface ArticleCardMetaProps {
  hubs: HubRef[] | undefined
  createdAt: string
  formatRelativeTime: (date: string) => string
  /** Compact mode: grid shows 1 hub + "+N", list shows 2–3 hubs + "+N" */
  compact?: boolean
  /** Show hubs line (default true) */
  showHubs?: boolean
  /** Show relative time (default true) */
  showTime?: boolean
  className?: string
}

const LIST_HUBS_VISIBLE = 2
const GRID_HUBS_VISIBLE = 1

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
  const maxHubs = compact ? GRID_HUBS_VISIBLE : LIST_HUBS_VISIBLE
  const visibleHubs = (hubs ?? []).slice(0, maxHubs)
  const restCount = (hubs?.length ?? 0) - maxHubs
  const showRest = restCount > 0
  const hasHubs = showHubs && visibleHubs.length > 0

  return (
    <div className={`flex items-center gap-1.5 text-xs text-muted-foreground flex-wrap ${className}`.trim()}>
      {hasHubs && (
        <>
          {visibleHubs.map((hub, i) => (
            <span key={hub.id} className="inline-flex items-center gap-0.5">
              {i > 0 && <span className="text-muted-foreground/70">·</span>}
              <HubCardPopover hub={hub}>
                <Link
                  to={`/community/hubs/${hub.slug}`}
                  className="hover:text-foreground transition-colors truncate max-w-[80px] sm:max-w-[100px]"
                  onClick={(e) => e.stopPropagation()}
                >
                  {getHubDisplayName(hub, t)}
                </Link>
              </HubCardPopover>
            </span>
          ))}
          {showRest && (
            <>
              <span className="text-muted-foreground/70">·</span>
              <span className="text-muted-foreground">+{restCount}</span>
            </>
          )}
          {showTime && <span className="text-muted-foreground/70">·</span>}
        </>
      )}
      {showTime && <span>{formatRelativeTime(createdAt)}</span>}
    </div>
  )
}
