/**
 * Left sidebar cluster: one bordered module (Discord/Slack-style).
 * Composes: rail (nav) + resizable second panel + resize handle + footer bar.
 * Single border responsibility: only the root has border-r; internal divider rail|panel only.
 */
import { useState, useRef, useCallback, useEffect } from 'react'
import { AccountSheet } from '@/components/AccountSheet'
import { NotificationPopover } from '@/components/NotificationPopover'
import { AppShellNav } from './AppShellNav'
import { AppShellSecondPanel } from './AppShellSecondPanel'
import { cn } from '@/lib/utils'

export const SIDEBAR_RAIL_WIDTH = 80
export const SIDEBAR_PANEL_MIN = 200
export const SIDEBAR_PANEL_MAX = 420
export const SIDEBAR_PANEL_DEFAULT = 240
const RESIZE_HANDLE_WIDTH = 4

export function AppShellLeftCluster() {
  const [panelWidth, setPanelWidth] = useState(SIDEBAR_PANEL_DEFAULT)
  const panelRef = useRef<HTMLDivElement>(null)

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
        {/* Rail: fixed width, logo at top then nav items */}
        <div
          className="flex shrink-0 flex-col overflow-hidden border-r border-border/50"
          style={{ width: SIDEBAR_RAIL_WIDTH }}
        >
          <AppShellNav variant="rail" showAccount={false} showLogo={true} />
        </div>

        {/* Resizable panel: no right border (root owns the outer edge) */}
        <div
          ref={panelRef}
          className="flex shrink-0 flex-col overflow-hidden"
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

      {/* Footer: rail 80px = avatar centered; panel = notification button with padding */}
      <div
        className="flex shrink-0 flex-row items-stretch overflow-hidden border-t border-border/50"
        style={{ height: SIDEBAR_RAIL_WIDTH }}
      >
        <div
          className="flex shrink-0 items-center justify-center"
          style={{ width: SIDEBAR_RAIL_WIDTH }}
        >
          <div className="[&_button]:h-11 [&_button]:w-11 [&_button]:shrink-0">
            <AccountSheet renderNotificationPopover={false} />
          </div>
        </div>
        <div
          className="flex shrink-0 items-center pl-3"
          style={{ width: panelWidth }}
        >
          <div className="[&_button]:h-11 [&_button]:w-11 [&_button]:shrink-0">
            <NotificationPopover />
          </div>
        </div>
      </div>
    </aside>
  )
}
