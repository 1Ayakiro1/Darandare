/**
 * Right panel (Telegram-style): full column in layout when lg+ (with resize). Not overlay; not rendered on mobile (Sheet in layout).
 * Content from context (rightPanelContent). Resize handle on the left of the panel; width persisted in localStorage.
 */
import { useState, useRef, useCallback, useEffect } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useScrollOnlyWhenOverflow } from '@/hooks/useScrollOnlyWhenOverflow'
import { useAppShell } from './AppShellContext'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import { TABLET_BREAKPOINT } from '@/lib/constants'
import {
  RIGHT_PANEL_MIN,
  RIGHT_PANEL_MAX,
  RIGHT_PANEL_DEFAULT,
  RIGHT_PANEL_RESIZE_HANDLE_WIDTH,
  RIGHT_PANEL_MIN_MAIN_CONTENT_WIDTH,
  RIGHT_PANEL_WIDTH_STORAGE_KEY,
  RIGHT_PANEL_REDUCE_MIN_VIEWPORT,
  RIGHT_PANEL_FULL_DEFAULT_VIEWPORT,
  getDefaultWidthForViewport,
} from './rightPanelConstants'

function clampEffectiveWidth(panelWidth: number, viewportWidth: number): number {
  if (viewportWidth <= 0) return panelWidth
  const maxAllowed = viewportWidth - RIGHT_PANEL_MIN_MAIN_CONTENT_WIDTH
  return Math.min(
    RIGHT_PANEL_MAX,
    Math.max(RIGHT_PANEL_MIN, Math.min(panelWidth, maxAllowed))
  )
}

function readStoredWidth(): number {
  if (typeof window === 'undefined') return RIGHT_PANEL_DEFAULT
  try {
    const v = localStorage.getItem(RIGHT_PANEL_WIDTH_STORAGE_KEY)
    if (v == null) return RIGHT_PANEL_DEFAULT
    const n = parseInt(v, 10)
    if (Number.isNaN(n)) return RIGHT_PANEL_DEFAULT
    return Math.min(RIGHT_PANEL_MAX, Math.max(RIGHT_PANEL_MIN, n))
  } catch {
    return RIGHT_PANEL_DEFAULT
  }
}

function writeStoredWidth(w: number) {
  try {
    localStorage.setItem(RIGHT_PANEL_WIDTH_STORAGE_KEY, String(w))
  } catch {
    // ignore
  }
}

export function AppShellRightPanel() {
  const { t } = useTranslation()
  const { rightPanelContent } = useAppShell()
  const isMobile = useMediaQuery(TABLET_BREAKPOINT)

  const [panelWidth, setPanelWidth] = useState(readStoredWidth)
  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 0
  )
  const panelRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const scrollOverflowStyle = useScrollOnlyWhenOverflow(scrollRef)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const onResize = () => setViewportWidth(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // First visit (no stored width): init to viewport-dependent default (320 when > 1200, 280–320 when 1024–1200).
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (localStorage.getItem(RIGHT_PANEL_WIDTH_STORAGE_KEY) != null) return
    const def = getDefaultWidthForViewport(window.innerWidth)
    setPanelWidth(def)
    writeStoredWidth(def)
  }, [])

  const handleResizeMove = useCallback((e: MouseEvent) => {
    const w = Math.round(
      Math.min(
        RIGHT_PANEL_MAX,
        Math.max(RIGHT_PANEL_MIN, (typeof window !== 'undefined' ? window.innerWidth : 0) - e.clientX)
      )
    )
    setPanelWidth(w)
  }, [])

  const handleResizeEnd = useCallback(() => {
    document.removeEventListener('mousemove', handleResizeMove)
    document.removeEventListener('mouseup', handleResizeEnd)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    setPanelWidth((current) => {
      writeStoredWidth(current)
      return current
    })
  }, [handleResizeMove])

  const handleResetToDefault = useCallback(() => {
    const def = getDefaultWidthForViewport(viewportWidth)
    setPanelWidth(def)
    writeStoredWidth(def)
  }, [viewportWidth])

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

  if (!rightPanelContent) return null

  // Mobile: column not rendered here; layout renders Sheet
  if (isMobile) return null

  // Viewport > 1200 px: no narrow-range cap; stored/current width used; double-click default is 320 px.
  // Viewport 1024–1200 px: cap by viewport-dependent default (280–320).
  const inNarrowRange =
    viewportWidth >= RIGHT_PANEL_REDUCE_MIN_VIEWPORT && viewportWidth <= RIGHT_PANEL_FULL_DEFAULT_VIEWPORT
  const cappedWidth = inNarrowRange
    ? Math.min(panelWidth, getDefaultWidthForViewport(viewportWidth))
    : panelWidth
  const effectiveWidth = clampEffectiveWidth(cappedWidth, viewportWidth)

  const resizeHandle = (
    <div
      role="separator"
      aria-label={t('appShell.rightPanel.resizeHandle')}
      tabIndex={0}
      onMouseDown={handleResizeStart}
      onDoubleClick={handleResetToDefault}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          setPanelWidth((w) => Math.max(RIGHT_PANEL_MIN, w - 8))
        } else if (e.key === 'ArrowRight') {
          e.preventDefault()
          setPanelWidth((w) => Math.min(RIGHT_PANEL_MAX, w + 8))
        } else if (e.key === 'Home' || e.key === 'Enter') {
          e.preventDefault()
          handleResetToDefault()
        }
      }}
      className={cn(
        'shrink-0 cursor-col-resize touch-none transition-colors',
        'hover:bg-primary/20 active:bg-primary/30',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
      )}
      style={{ width: RIGHT_PANEL_RESIZE_HANDLE_WIDTH, minWidth: RIGHT_PANEL_RESIZE_HANDLE_WIDTH }}
    />
  )

  const panelBody = (
    <div
      ref={panelRef}
      className="flex min-h-0 flex-col overflow-hidden shrink-0"
      style={{ width: effectiveWidth }}
    >
      <div
        ref={scrollRef}
        className="flex min-h-0 flex-1 flex-col overscroll-contain"
        style={scrollOverflowStyle}
      >
        {rightPanelContent}
      </div>
    </div>
  )

  // lg and up: in-flow column with resize handle on the left (no overlay)
  return (
    <>
      {resizeHandle}
      <aside
        className={cn(
          'flex shrink-0 flex-col overflow-hidden',
          'h-full min-h-0',
          'border-l border-border/50',
          'bg-surface-subtle/50'
        )}
        role="complementary"
        aria-label={t('appShell.rightPanel.details')}
      >
        {panelBody}
      </aside>
    </>
  )
}
