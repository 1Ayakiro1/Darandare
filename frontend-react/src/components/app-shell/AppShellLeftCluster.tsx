/**
 * Left sidebar cluster: one bordered module (Discord/Slack-style).
 * Composes: rail (nav) + resizable second panel + resize handle + footer bar.
 * Single border responsibility: only the root has border-r; internal divider rail|panel only.
 */
import { useState, useRef, useCallback, useEffect, memo } from 'react'
import { Link, useNavigate } from 'react-router'
import { Gear, Confetti } from '@phosphor-icons/react'
import { LogIn } from 'lucide-react'
import { motion, useAnimate, useReducedMotion } from 'motion/react'
import { AccountSheet } from '@/components/AccountSheet'
import { NotificationPopover } from '@/components/NotificationPopover'
import { Button } from '@/components/ui/button'
import { AppShellNav } from './AppShellNav'
import { AppShellSecondPanel } from './AppShellSecondPanel'
import { useAuthStore } from '@/stores/authStore'
import { useTranslation } from '@/hooks/useTranslation'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useScrollOnlyWhenOverflow } from '@/hooks/useScrollOnlyWhenOverflow'
import { useAppShell } from './AppShellContext'
import { cn } from '@/lib/utils'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { TABLET_BREAKPOINT } from '@/lib/constants'
import { getPhaseTokens } from './layoutPhaseConfig'
import type { ShellRouteProps } from './shellRouteProps'

export const SIDEBAR_RAIL_WIDTH = 80
export const SIDEBAR_PANEL_MIN = 200
export const SIDEBAR_PANEL_MAX = 420
export const SIDEBAR_PANEL_DEFAULT = 330 // Previously 240; consider tuning

const RESIZE_HANDLE_WIDTH = 4
/** Mobile drawer: rail + second panel fixed width (no resize). */
export const MOBILE_DRAWER_WIDTH = SIDEBAR_RAIL_WIDTH + SIDEBAR_PANEL_DEFAULT

function AppShellLeftClusterInner({
  pathname,
  pathnameNormalized,
  section,
  isSettingsPage,
  search,
}: ShellRouteProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const isMobile = useMediaQuery(TABLET_BREAKPOINT)
  const {
    mobileNavOpen,
    setMobileNavOpen,
    setMobileSelectedSection,
    effectiveLeftPanelWidth,
    layoutPhase,
    setLeftPanelOverride,
  } = useAppShell()
  const [panelWidth, setPanelWidth] = useState(effectiveLeftPanelWidth)
  // Imperative animation via useAnimate so it is not tied to React state and survives re-render after navigate.
  const prefersReducedMotion = useReducedMotion()
  const [gearScope, animateGear] = useAnimate()
  const isGearAnimatingRef = useRef(false)
  const isDraggingRef = useRef(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const asideRef = useRef<HTMLElement>(null)
  const footerCardRef = useRef<HTMLDivElement>(null)
  const railScrollRef = useRef<HTMLDivElement>(null)
  const railOverflowStyle = useScrollOnlyWhenOverflow(railScrollRef)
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
    isDraggingRef.current = false
    setPanelWidth((current) => {
      if (typeof setLeftPanelOverride === 'function') {
        setLeftPanelOverride(layoutPhase, current)
      }
      return current
    })
  }, [handleResizeMove, layoutPhase, setLeftPanelOverride])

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

  useEffect(() => {
    if (!isDraggingRef.current) setPanelWidth(effectiveLeftPanelWidth)
  }, [effectiveLeftPanelWidth])

  useEffect(() => {
    if (!isMobile || !mobileNavOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isMobile, mobileNavOpen, setMobileNavOpen])

  const totalWidth =
    SIDEBAR_RAIL_WIDTH + panelWidth

  const showCluster = !isMobile || mobileNavOpen

  const asideContent = (
    <>
      {/* Body: rail | panel; resize handle overlays content (absolute), no layout gap. Each column constrains height so only its inner scroll area scrolls when content overflows. */}
      <div className="relative flex min-h-0 flex-1 flex-row">
        {/* Rail: fixed width; only inner div scrolls when content overflows (independent from panel) */}
        <div
          className="flex min-h-0 shrink-0 flex-col overflow-hidden border-r border-border/50"
          style={{ width: SIDEBAR_RAIL_WIDTH }}
        >
          <div
            ref={railScrollRef}
            className="flex min-h-0 flex-1 flex-col overscroll-contain min-h-0"
            style={railOverflowStyle}
          >
            <AppShellNav
              variant="rail"
              pathname={pathname}
              pathnameNormalized={pathnameNormalized}
              section={section}
              showAccount={false}
              showLogo={true}
              onNavigate={isMobile ? () => { setMobileSelectedSection(null); setMobileNavOpen(false) } : undefined}
              onRailItemClick={isMobile ? (_, s) => setMobileSelectedSection(s) : undefined}
            />
          </div>
        </div>

        {/* Second panel: fixed width on mobile for drawer; resizable on desktop */}
        <div
          ref={panelRef}
          className="flex min-h-0 flex-col overflow-hidden shrink-0"
          style={isMobile ? { width: SIDEBAR_PANEL_DEFAULT } : { width: panelWidth }}
        >
          <AppShellSecondPanel
            pathname={pathname}
            pathnameNormalized={pathnameNormalized}
            search={search}
            section={section}
            onNavigate={isMobile ? () => { setMobileSelectedSection(null); setMobileNavOpen(false) } : undefined}
          />
        </div>
      </div>

      {/* Footer: desktop only (nickname, notifications, settings) */}
      {!isMobile && (
        <div className="shrink-0 px-2 pb-2 pt-1">
          <div
            ref={footerCardRef}
            className={cn(
              'flex h-16 flex-row items-center overflow-hidden rounded-[var(--radius-lg)] border border-border/60',
              'bg-surface-subtle shadow-sm transition-all duration-300'
            )}
          >
            {user && (
              <div
                className="flex shrink-0 items-center justify-center px-2 py-2"
                style={{ width: SIDEBAR_RAIL_WIDTH - 16 }}
              >
                <div className="[&_button]:h-11 [&_button]:w-11 [&_button]:shrink-0 [&_button]:rounded-[var(--radius-md)]">
                  <AccountSheet renderNotificationPopover={false} />
                </div>
              </div>
            )}
            <div
              className={cn('flex min-w-0 flex-1 items-center gap-2.5 pl-2.5 pr-2.5', user && 'justify-between')}
              style={{ width: user ? panelWidth : undefined }}
            >
              {user ? (
                <>
                  <div className="flex min-w-0 flex-1 items-center py-1">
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
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <NotificationPopover triggerVariant="sidebar" containerRef={asideRef} footerCardRef={footerCardRef} />
                    <button
                      type="button"
                      onClick={() => {
                        if (communityBase) navigate(`${communityBase}/settings`)
                        if (prefersReducedMotion) return
                        if (isGearAnimatingRef.current || !gearScope.current) return
                        isGearAnimatingRef.current = true
                        animateGear(
                          gearScope.current,
                          { rotate: 360, scale: [1, 1.15, 1] },
                          { duration: 0.5, ease: 'easeOut' }
                        )
                          .then(() => {
                            if (!gearScope.current) return
                            return animateGear(gearScope.current, { rotate: 0, scale: 1 }, { duration: 0 })
                          })
                          .then(() => {
                            isGearAnimatingRef.current = false
                          })
                          .catch(() => {
                            isGearAnimatingRef.current = false
                          })
                      }}
                      className={cn(
                        'flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-colors',
                        isSettingsPage
                          ? 'bg-surface-hover text-foreground'
                          : 'text-foreground hover:bg-surface-hover active:bg-muted/80',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                      )}
                      aria-label={t('accountSheet.settings')}
                      aria-current={isSettingsPage ? 'page' : undefined}
                    >
                      <div
                        ref={gearScope}
                        className="flex items-center justify-center"
                        style={{ transformOrigin: 'center center' }}
                      >
                        <Gear
                          className="h-6 w-6 shrink-0"
                          weight={isSettingsPage ? 'fill' : 'regular'}
                          aria-hidden
                        />
                      </div>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <Button
                    variant={pathname === '/auth' ? 'outline' : 'default'}
                    disabled={pathname === '/auth'}
                    onClick={() => {
                      if (pathname === '/auth') return
                      const currentPath = pathname + (search ?? '')
                      if (currentPath !== '/auth' && currentPath !== '/auth?') {
                        navigate(`/auth?redirect=${encodeURIComponent(currentPath)}`)
                      } else {
                        navigate('/auth')
                      }
                    }}
                    className={cn(
                      'h-11 min-w-0 flex-1 rounded-[var(--radius-md)] text-sm font-semibold gap-2',
                      pathname === '/auth' &&
                        'border-primary/50 bg-primary/10 text-primary cursor-not-allowed opacity-90'
                    )}
                  >
                    {pathname === '/auth' ? (
                      <motion.span
                        animate={{ rotate: [0, -12, 12, -8, 8, 0], scale: [1, 1.15, 1] }}
                        transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 0.8 }}
                        className="inline-flex shrink-0"
                      >
                        <Confetti size={20} weight="duotone" aria-hidden />
                      </motion.span>
                    ) : (
                      <LogIn className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden />
                    )}
                    {pathname === '/auth' ? (
                      <motion.span
                        animate={{ opacity: [0.92, 1, 0.92] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                      >
                        {t('accountSheet.signInOnAuthPage')}
                      </motion.span>
                    ) : (
                      t('accountSheet.signIn')
                    )}
                  </Button>
                  <Link
                    to={`${communityBase}/settings`}
                    className={cn(
                      'flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-foreground',
                      'hover:bg-surface-hover active:bg-muted/80',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                    )}
                    aria-label={t('accountSheet.settings')}
                  >
                    <Gear className="h-6 w-6 shrink-0" aria-hidden />
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )

  const leftPanelValueNow = Math.round(
    ((panelWidth - SIDEBAR_PANEL_MIN) / (SIDEBAR_PANEL_MAX - SIDEBAR_PANEL_MIN)) * 100
  )

  const resizeHandle = !isMobile && (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-valuenow={Math.max(0, Math.min(100, leftPanelValueNow))}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-controls="app-shell-left-panel"
      aria-label={t('appShell.leftPanel.resizeHandle')}
      tabIndex={0}
      onMouseDown={handleResizeStart}
      onDoubleClick={() => {
        const tokens = getPhaseTokens(layoutPhase)
        const designDefault = Math.max(
          SIDEBAR_PANEL_MIN,
          Math.min(SIDEBAR_PANEL_MAX, tokens.leftPanelDefaultWidth)
        )
        setPanelWidth(designDefault)
        if (typeof setLeftPanelOverride === 'function') {
          setLeftPanelOverride(layoutPhase, designDefault)
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          setPanelWidth((w) => {
            const next = Math.max(SIDEBAR_PANEL_MIN, w - 8)
            if (typeof setLeftPanelOverride === 'function') setLeftPanelOverride(layoutPhase, next)
            return next
          })
        } else if (e.key === 'ArrowRight') {
          e.preventDefault()
          setPanelWidth((w) => {
            const next = Math.min(SIDEBAR_PANEL_MAX, w + 8)
            if (typeof setLeftPanelOverride === 'function') setLeftPanelOverride(layoutPhase, next)
            return next
          })
        } else if (e.key === 'End') {
          e.preventDefault()
          setPanelWidth(SIDEBAR_PANEL_MAX)
          if (typeof setLeftPanelOverride === 'function') {
            setLeftPanelOverride(layoutPhase, SIDEBAR_PANEL_MAX)
          }
        } else if (e.key === 'Home' || e.key === 'Enter') {
          e.preventDefault()
          const tokens = getPhaseTokens(layoutPhase)
          const designDefault = Math.max(
            SIDEBAR_PANEL_MIN,
            Math.min(SIDEBAR_PANEL_MAX, tokens.leftPanelDefaultWidth)
          )
          setPanelWidth(designDefault)
          if (typeof setLeftPanelOverride === 'function') {
            setLeftPanelOverride(layoutPhase, designDefault)
          }
        }
      }}
      className={cn(
        'absolute right-0 top-0 bottom-0 z-10 cursor-col-resize touch-none transition-colors',
        'hover:bg-primary/20 active:bg-primary/30',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
      )}
      style={{
        width: RESIZE_HANDLE_WIDTH,
        transform: 'translateX(100%)',
      }}
    />
  )

  const asideEl = (
    <aside
      id="app-shell-left-panel"
      ref={asideRef}
      className={cn(
        'relative z-10 flex min-h-0 shrink-0 flex-col overflow-visible',
        'h-full min-h-0',
        'border-r border-border/50',
        'bg-surface-subtle/50',
        !isMobile && !showCluster && 'hidden'
      )}
      style={{
        width: isMobile ? '100%' : showCluster ? totalWidth : undefined,
      }}
      role="complementary"
      aria-label={t('appShell.leftPanel.ariaLabel')}
    >
      {asideContent}
      {resizeHandle}
    </aside>
  )

  return (
    <>
      {isMobile && mobileNavOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[49] bg-black/50"
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      {isMobile ? (
        <div
          className="fixed inset-y-0 left-0 z-50 flex flex-col overflow-hidden border-r border-border/50 bg-background transition-transform duration-200 ease-out"
          style={{
            width: MOBILE_DRAWER_WIDTH,
            transform: mobileNavOpen ? undefined : 'translateX(-100%)',
          }}
        >
          {asideEl}
        </div>
      ) : (
        asideEl
      )}
    </>
  )
}

export const AppShellLeftCluster = memo(AppShellLeftClusterInner)
