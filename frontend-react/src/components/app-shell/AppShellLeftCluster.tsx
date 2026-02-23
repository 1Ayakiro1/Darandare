/**
 * Left sidebar cluster: one bordered module (Discord/Slack-style).
 * Composes: rail (nav) + resizable second panel + resize handle + footer bar.
 * Single border responsibility: only the root has border-r; internal divider rail|panel only.
 */
import { useState, useRef, useCallback, useEffect } from 'react'
import { Link } from 'react-router'
import { Gear } from '@phosphor-icons/react'
import { AccountSheet } from '@/components/AccountSheet'
import { NotificationPopover } from '@/components/NotificationPopover'
import { AppShellNav } from './AppShellNav'
import { AppShellSecondPanel } from './AppShellSecondPanel'
import { useAuthStore } from '@/stores/authStore'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'

export const SIDEBAR_RAIL_WIDTH = 80
export const SIDEBAR_PANEL_MIN = 200
export const SIDEBAR_PANEL_MAX = 420
export const SIDEBAR_PANEL_DEFAULT = 240
const RESIZE_HANDLE_WIDTH = 4

export function AppShellLeftCluster() {
  const { t } = useTranslation()
  const [panelWidth, setPanelWidth] = useState(SIDEBAR_PANEL_DEFAULT)
  const panelRef = useRef<HTMLDivElement>(null)
  const asideRef = useRef<HTMLElement>(null)
  const footerCardRef = useRef<HTMLDivElement>(null)
  const user = useAuthStore((s) => s.user)

  const handleResizeMove = useCallback((e: MouseEvent) => {
    const el = panelRef.current
    if (!el) return
    const left = el.getBoundingClientRect().left
    const w = Math.round(
      Math.min(SIDEBAR_PANEL_MAX, Math.max(SIDEBAR_PANEL_MIN, e.clientX - left))
    )
    setPanelWidth(w)
  }, [])

  const handleResizeEnd = useCallback(() => {
    document.removeEventListener('mousemove', handleResizeMove)
    document.removeEventListener('mouseup', handleResizeEnd)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
  }, [handleResizeMove])

  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      document.body.style.cursor = 'col-resize'
      document.body.style.userSelect = 'none'
      document.addEventListener('mousemove', handleResizeMove)
      document.addEventListener('mouseup', handleResizeEnd)
    },
    [handleResizeMove, handleResizeEnd]
  )

  useEffect(
    () => () => {
      document.removeEventListener('mousemove', handleResizeMove)
      document.removeEventListener('mouseup', handleResizeEnd)
    },
    [handleResizeMove, handleResizeEnd]
  )

  const totalWidth =
    SIDEBAR_RAIL_WIDTH + panelWidth + RESIZE_HANDLE_WIDTH

  return (
    <aside
      ref={asideRef}
      className={cn(
        'hidden h-screen shrink-0 flex-col overflow-hidden lg:flex',
        'border-r border-border/50',
        'bg-surface-subtle/50'
      )}
      style={{ width: totalWidth }}
      role="complementary"
      aria-label="Боковая панель"
    >
      {/* Body: rail | panel | resize handle */}
      <div className="flex min-h-0 flex-1 flex-row">
        {/* Rail: fixed width, logo at top then nav items; scrolls when content overflows */}
        <div
          className="flex min-h-0 shrink-0 flex-col border-r border-border/50"
          style={{ width: SIDEBAR_RAIL_WIDTH }}
        >
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <AppShellNav variant="rail" showAccount={false} showLogo={true} />
          </div>
        </div>

        {/* Resizable panel: no right border (root owns the outer edge); scrolls when content overflows */}
        <div
          ref={panelRef}
          className="flex min-h-0 shrink-0 flex-col overflow-hidden"
          style={{ width: panelWidth }}
        >
          <AppShellSecondPanel />
        </div>

        {/* Resize handle: part of layout, no border to avoid double line */}
        <div
          role="separator"
          aria-label="Изменить ширину панели"
          tabIndex={0}
          onMouseDown={handleResizeStart}
          onDoubleClick={() => setPanelWidth(SIDEBAR_PANEL_DEFAULT)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              e.preventDefault()
              setPanelWidth((w) => Math.max(SIDEBAR_PANEL_MIN, w - 8))
            } else if (e.key === 'ArrowRight') {
              e.preventDefault()
              setPanelWidth((w) => Math.min(SIDEBAR_PANEL_MAX, w + 8))
            } else if (e.key === 'Home' || e.key === 'Enter') {
              e.preventDefault()
              setPanelWidth(SIDEBAR_PANEL_DEFAULT)
            }
          }}
          className={cn(
            'shrink-0 cursor-col-resize touch-none transition-colors',
            'hover:bg-primary/20 active:bg-primary/30',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
          )}
          style={{ width: RESIZE_HANDLE_WIDTH, minWidth: RESIZE_HANDLE_WIDTH }}
        />
      </div>

      {/* Footer: minimal strip with inset + rounding */}
      <div className="shrink-0 px-2 pb-2 pt-1">
        <div
          ref={footerCardRef}
          className={cn(
            'flex h-16 flex-row items-center overflow-hidden rounded-[var(--radius-lg)] border border-border/60',
            'bg-surface-subtle shadow-sm transition-all duration-300'
          )}
        >
          <div
            className="flex shrink-0 items-center justify-center px-2 py-2"
            style={{ width: SIDEBAR_RAIL_WIDTH - 16 }}
          >
            <div className="[&_button]:h-11 [&_button]:w-11 [&_button]:shrink-0 [&_button]:rounded-[var(--radius-md)]">
              <AccountSheet renderNotificationPopover={false} />
            </div>
          </div>
          <div
            className="flex min-w-0 flex-1 items-center justify-between gap-2.5 pr-2.5"
            style={{ width: panelWidth }}
          >
            <div className="flex min-w-0 flex-1 items-center py-1">
              {user ? (
                <div className="flex min-h-0 min-w-0 flex-1 flex-col justify-center gap-px overflow-hidden text-left">
                  <span className="truncate text-sm font-medium leading-tight text-foreground translate-y-[-1px]">
                    {user.nickname}
                  </span>
                  {user.tag != null && user.tag !== '' && (
                    <span className="truncate text-xs leading-tight text-muted-foreground translate-y-[1px]">
                      @{user.tag}
                    </span>
                  )}
                </div>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <NotificationPopover triggerVariant="sidebar" containerRef={asideRef} footerCardRef={footerCardRef} />
              <Link
                to="/community/settings"
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-foreground',
                  'hover:bg-surface-hover active:bg-muted/80',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                )}
                aria-label={t('accountSheet.settings')}
              >
                <Gear className="h-6 w-6 shrink-0" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}
