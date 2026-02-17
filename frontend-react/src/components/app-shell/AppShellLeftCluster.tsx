/**
 * Left sidebar cluster: one bordered module (Discord/Slack-style).
 * Composes: rail (nav) + resizable second panel + resize handle + footer bar.
 * Single border responsibility: only the root has border-r; internal divider rail|panel only.
 */
import { useState, useRef, useCallback, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { AccountSheet } from '@/components/AccountSheet'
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
      {/* Top bar: Aetheris label centered over rail, then panel area */}
      <div
        className={cn(
          'flex h-14 shrink-0 flex-row items-center overflow-hidden border-b border-border/50'
        )}
      >
        {/* Rail column: brand name centered over nav */}
        <div
          className="flex shrink-0 items-center justify-center"
          style={{ width: SIDEBAR_RAIL_WIDTH }}
        >
          <Link
            to="/community"
            className="rounded-[var(--radius-md)] px-2 py-1.5 text-center text-sm font-semibold tracking-tight text-foreground transition-colors hover:bg-surface-hover hover:text-foreground active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label="Aetheris"
          >
            Aetheris
          </Link>
        </div>
      </div>

      {/* Body: rail | panel | resize handle */}
      <div className="flex min-h-0 flex-1 flex-row">
        {/* Rail: fixed width, internal divider to the right (no logo, moved to top bar) */}
        <div
          className="flex shrink-0 flex-col overflow-hidden border-r border-border/50"
          style={{ width: SIDEBAR_RAIL_WIDTH }}
        >
          <AppShellNav variant="rail" showAccount={false} showLogo={false} />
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

      {/* Footer: one bar across full cluster width */}
      <div
        className={cn(
          'flex shrink-0 flex-row items-center gap-2 overflow-hidden border-t border-border/50 px-2 py-2'
        )}
      >
        <AccountSheet />
      </div>
    </aside>
  )
}
