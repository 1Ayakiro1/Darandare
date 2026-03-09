/**
 * Right panel (Telegram-style): full column in layout when lg+ (with resize). Not overlay; not rendered on mobile (Sheet in layout).
 * Content from context (rightPanelContent). Width from phase-based layout (computePanelLayout) and user overrides per phase.
 */
import { useState, useRef, useCallback, useEffect } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useScrollOnlyWhenOverflow } from '@/hooks/useScrollOnlyWhenOverflow'
import { useAppShell } from './AppShellContext'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import { TABLET_BREAKPOINT } from '@/lib/constants'
import { RIGHT_PANEL_MIN, RIGHT_PANEL_MAX, RIGHT_PANEL_RESIZE_HANDLE_WIDTH } from './rightPanelConstants'
import { getPhaseTokens } from './layoutPhaseConfig'

export function AppShellRightPanel() {
  const { t } = useTranslation()
  const {
    rightPanelContent,
    effectiveRightPanelWidth,
    layoutPhase,
    setRightPanelOverride,
  } = useAppShell()
  const isMobile = useMediaQuery(TABLET_BREAKPOINT)

  const [panelWidth, setPanelWidth] = useState(effectiveRightPanelWidth)
  const isDraggingRef = useRef(false)
  const dragWidthRef = useRef<number | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const scrollOverflowStyle = useScrollOnlyWhenOverflow(scrollRef)

  useEffect(() => {
    if (!isDraggingRef.current) setPanelWidth(effectiveRightPanelWidth)
  }, [effectiveRightPanelWidth])

  const handleResizeMove = useCallback((e: MouseEvent) => {
    const w = Math.round(
      Math.min(
        RIGHT_PANEL_MAX,
        Math.max(RIGHT_PANEL_MIN, (typeof window !== 'undefined' ? window.innerWidth : 0) - e.clientX)
      )
    )
    dragWidthRef.current = w
    setPanelWidth(w)
  }, [])

  const handleResizeEnd = useCallback(() => {
    document.removeEventListener('mousemove', handleResizeMove)
    document.removeEventListener('mouseup', handleResizeEnd)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    isDraggingRef.current = false
    
    if (dragWidthRef.current !== null) {
      if (typeof setRightPanelOverride === 'function') {
        setRightPanelOverride(layoutPhase, dragWidthRef.current)
      }
      dragWidthRef.current = null
    }
  }, [handleResizeMove, layoutPhase, setRightPanelOverride])

  const handleResetToDefault = useCallback(() => {
    const tokens = getPhaseTokens(layoutPhase)
    const designDefault = Math.max(
      RIGHT_PANEL_MIN,
      Math.min(RIGHT_PANEL_MAX, tokens.rightPanelDefaultWidth || RIGHT_PANEL_MIN)
    )
    setPanelWidth(designDefault)
    if (typeof setRightPanelOverride === 'function') {
      setRightPanelOverride(layoutPhase, designDefault)
    }
  }, [layoutPhase, setRightPanelOverride])

  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      isDraggingRef.current = true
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

  // Effective width from context (phase-based layout); during drag use local panelWidth
  const effectiveWidth = panelWidth

  const rightPanelValueNow = Math.round(
    ((panelWidth - RIGHT_PANEL_MIN) / (RIGHT_PANEL_MAX - RIGHT_PANEL_MIN)) * 100
  )

  const resizeHandle = (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-valuenow={Math.max(0, Math.min(100, rightPanelValueNow))}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-controls="app-shell-right-panel"
      aria-label={t('appShell.rightPanel.resizeHandle')}
      tabIndex={0}
      onMouseDown={handleResizeStart}
      onDoubleClick={handleResetToDefault}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          setPanelWidth((w) => {
            const next = Math.max(RIGHT_PANEL_MIN, w - 8)
            if (typeof setRightPanelOverride === 'function') setRightPanelOverride(layoutPhase, next)
            return next
          })
        } else if (e.key === 'ArrowRight') {
          e.preventDefault()
          setPanelWidth((w) => {
            const next = Math.min(RIGHT_PANEL_MAX, w + 8)
            if (typeof setRightPanelOverride === 'function') setRightPanelOverride(layoutPhase, next)
            return next
          })
        } else if (e.key === 'End') {
          e.preventDefault()
          setPanelWidth(RIGHT_PANEL_MAX)
          if (typeof setRightPanelOverride === 'function') {
            setRightPanelOverride(layoutPhase, RIGHT_PANEL_MAX)
          }
        } else if (e.key === 'Home' || e.key === 'Enter') {
          e.preventDefault()
          handleResetToDefault()
        }
      }}
      className={cn(
        'absolute left-0 top-0 z-10 h-full cursor-col-resize touch-none transition-colors',
        'hover:bg-primary/10 active:bg-primary/15',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
      )}
      style={{
        width: RIGHT_PANEL_RESIZE_HANDLE_WIDTH,
        transform: `translateX(-${RIGHT_PANEL_RESIZE_HANDLE_WIDTH}px)`,
      }}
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

  // lg and up: in-flow column; resize handle overlays content (absolute), no layout gap
  return (
    <div
      id="app-shell-right-panel"
      className="relative shrink-0 flex flex-col h-full min-h-0"
      style={{ width: effectiveWidth }}
    >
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
    </div>
  )
}
