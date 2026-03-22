/**
 * Left sidebar cluster: one bordered module (Discord/Slack-style).
 * Composes: rail (nav) + resizable second panel + resize handle + footer bar.
 * Single border responsibility: only the root has border-r; internal divider rail|panel only.
 */
import { useState, useRef, useCallback, useEffect, memo } from 'react'
import { Link, useNavigate } from 'react-router'
import { Gear, Confetti } from '@phosphor-icons/react'
import { SignIn } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useQuery } from '@tanstack/react-query'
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
import { getProfileHeader } from '@/api/profile'
import { normalizeR2Url } from '@/lib/r2-url-helper'
import { useCommunityBasePath, useRealmId } from '@/hooks/useRealm'
import { TABLET_BREAKPOINT } from '@/lib/constants'
import { getPhaseTokens } from './layoutPhaseConfig'
import type { ShellRouteProps } from './shellRouteProps'
import { useGearAnimationStore } from '@/stores/gearAnimationStore'

export const SIDEBAR_RAIL_WIDTH = 72
export const SIDEBAR_PANEL_MIN = 200
export const SIDEBAR_PANEL_MAX = 420
export const SIDEBAR_PANEL_DEFAULT = 330 // Previously 240; consider tuning

const RESIZE_HANDLE_WIDTH = 4
/** Mobile drawer: rail + second panel fixed width (no resize). */
export const MOBILE_DRAWER_WIDTH = SIDEBAR_RAIL_WIDTH + SIDEBAR_PANEL_DEFAULT
/** Min gap (px) visible to the right of the drawer on mobile so content behind stays visible. */
export const MOBILE_DRAWER_RIGHT_GAP = 48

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
  const [accountTriggerPressed, setAccountTriggerPressed] = useState(false)
  const [gearPressed, setGearPressed] = useState(false)
  const gearPressTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Animation runs in a root-level portal so it survives layout unmount (e.g. admin → settings, for-you → settings).
  const prefersReducedMotion = useReducedMotion()

  const clearGearPress = useCallback(() => {
    if (gearPressTimeoutRef.current) {
      clearTimeout(gearPressTimeoutRef.current)
      gearPressTimeoutRef.current = null
    }
    setGearPressed(false)
  }, [])

  const handleGearPointerDown = useCallback(() => setGearPressed(true), [])
  const handleGearPointerUp = useCallback(() => {
    gearPressTimeoutRef.current = setTimeout(clearGearPress, 120)
  }, [clearGearPress])
  const handleGearPointerLeave = useCallback(() => clearGearPress(), [clearGearPress])
  const gearRef = useRef<HTMLDivElement>(null)
  const isGearAnimatingRef = useRef(false)
  const playGearAt = useGearAnimationStore((s) => s.playAt)
  const isDraggingRef = useRef(false)
  const dragWidthRef = useRef<number | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const asideRef = useRef<HTMLElement>(null)
  const footerCardRef = useRef<HTMLDivElement>(null)
  const railScrollRef = useRef<HTMLDivElement>(null)
  const railOverflowStyle = useScrollOnlyWhenOverflow(railScrollRef)
  const user = useAuthStore((s) => s.user)
  const realmId = useRealmId()

  const { data: realmProfileHeader } = useQuery({
    queryKey: ['profile', user?.uuid ?? user?.id ?? '', realmId ?? ''],
    queryFn: () => getProfileHeader(String(user!.uuid || user!.id), realmId ?? undefined),
    enabled: Boolean(user && (user.uuid || user.id) && realmId),
    staleTime: 5 * 60 * 1000,
  })

  const realmProfileUser = realmProfileHeader?.user
  const displayNickname =
    (realmProfileUser?.username && realmProfileUser.username.trim().length > 0
      ? realmProfileUser.username
      : null) ?? user?.nickname ?? ''
  const displayTag =
    (realmProfileUser && (realmProfileUser as any).tag
      ? (realmProfileUser as any).tag
      : null) ?? user?.tag ?? null
  const displayAvatar =
    (realmProfileUser && (realmProfileUser as any).avatarUrl
      ? (realmProfileUser as any).avatarUrl
      : null) ?? user?.avatar ?? null

  const handleResizeMove = useCallback((e: MouseEvent) => {
    const el = panelRef.current
    if (!el) return
    const left = el.getBoundingClientRect().left
    const w = Math.round(
      Math.min(SIDEBAR_PANEL_MAX, Math.max(SIDEBAR_PANEL_MIN, e.clientX - left))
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
      if (typeof setLeftPanelOverride === 'function') {
        setLeftPanelOverride(layoutPhase, dragWidthRef.current)
      }
      dragWidthRef.current = null
    }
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

  useEffect(() => () => {
    if (gearPressTimeoutRef.current) clearTimeout(gearPressTimeoutRef.current)
  }, [])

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
              'flex h-14 flex-row items-center overflow-hidden rounded-[var(--radius-md)] border border-border/60',
              'bg-surface-subtle shadow-sm transition-all duration-300'
            )}
          >
            {user ? (
              <>
                <AccountSheet
                  renderNotificationPopover={false}
                  customTrigger={
                    <button
                      type="button"
                      data-account-sheet-trigger
                      className={cn(
                        'group relative flex min-w-0 flex-1 items-center gap-0 overflow-hidden rounded-[var(--radius-md)] bg-transparent transition-transform duration-150',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                      )}
                      style={{ transform: accountTriggerPressed ? 'scale(0.98)' : undefined }}
                      onPointerDown={() => setAccountTriggerPressed(true)}
                      onPointerUp={() => setTimeout(() => setAccountTriggerPressed(false), 120)}
                      onPointerLeave={() => setAccountTriggerPressed(false)}
                      aria-label={t('accountSheet.openMenu')}
                    >
                      <span
                        className="pointer-events-none absolute top-1 right-0 bottom-1 left-[5px] z-0 rounded-[var(--radius-md)] bg-transparent transition-colors group-hover:bg-surface-hover group-active:bg-muted/80"
                        aria-hidden
                      />
                      <div
                        className="relative z-10 flex shrink-0 items-center justify-center py-2 pl-2.5 pr-[18px]"
                        style={{ width: SIDEBAR_RAIL_WIDTH - 8 }}
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-border/60 bg-muted">
                          {displayAvatar ? (
                            <img
                              loading="lazy"
                              key={displayAvatar}
                              src={(() => {
                                const u = normalizeR2Url(displayAvatar) || displayAvatar
                                const sep = u?.includes('?') ? '&' : '?'
                                return `${u || ''}${sep}v=${user?.updatedAt || ''}`
                              })()}
                              alt={displayNickname}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-xs sm:text-sm font-semibold text-primary">
                              {(displayNickname || '')
                                .split(' ')
                                .map((part) => part.charAt(0).toUpperCase())
                                .slice(0, 2)
                                .join('') || 'AU'}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="relative z-10 flex min-h-0 min-w-0 flex-1 flex-col justify-center gap-px overflow-hidden py-1 pr-2.5 text-left -ml-2">
                        <span className="truncate text-sm font-medium leading-tight text-foreground translate-y-[-1px]">
                          {displayNickname}
                        </span>
                        {displayTag != null && displayTag !== '' && (
                          <span className="truncate text-xs leading-tight text-muted-foreground translate-y-[1px]">
                            @{displayTag}
                          </span>
                        )}
                      </div>
                    </button>
                  }
                />
                <div className="flex shrink-0 items-center gap-1 pl-1 pr-2.5">
                    <NotificationPopover triggerVariant="sidebar" containerRef={asideRef} footerCardRef={footerCardRef} />
                    <button
                      type="button"
                      onClick={() => {
                        if (communityBase) navigate(`${communityBase}/settings`)
                        if (prefersReducedMotion || isGearAnimatingRef.current) return
                        const el = gearRef.current
                        if (el) {
                          const r = el.getBoundingClientRect()
                          playGearAt({ top: r.top, left: r.left, width: r.width, height: r.height })
                        }
                      }}
                      className={cn(
                        'group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-transparent transition-transform duration-150',
                        'text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                      )}
                      style={{ transform: gearPressed ? 'scale(0.98)' : undefined }}
                      onPointerDown={handleGearPointerDown}
                      onPointerUp={handleGearPointerUp}
                      onPointerLeave={handleGearPointerLeave}
                      aria-label={t('accountSheet.settings')}
                      aria-current={isSettingsPage ? 'page' : undefined}
                    >
                      <span
                        className={cn(
                          'pointer-events-none absolute inset-0 z-0 rounded-[var(--radius-md)] bg-transparent transition-colors group-hover:bg-surface-hover group-active:bg-muted/80',
                          isSettingsPage && 'bg-surface-hover'
                        )}
                        aria-hidden
                      />
                      <div
                        ref={gearRef}
                        className="relative z-10 flex items-center justify-center"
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
                <div className="flex min-w-0 flex-1 items-center pl-2">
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
                      'h-10 min-w-0 flex-1 rounded-[var(--radius-md)] text-sm font-semibold gap-2',
                      pathname === '/auth' &&
                        'border-primary/50 bg-primary/5 text-primary cursor-not-allowed opacity-90'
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
                      <SignIn size={16} className="shrink-0" aria-hidden />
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
                  <div className="flex shrink-0 items-center gap-1 pl-1 pr-2.5">
                  <Link
                    to={`${communityBase}/settings`}
                    className={cn(
                      'group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-transparent text-foreground transition-transform duration-150',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                    )}
                    style={{ transform: gearPressed ? 'scale(0.98)' : undefined }}
                    onPointerDown={handleGearPointerDown}
                    onPointerUp={handleGearPointerUp}
                    onPointerLeave={handleGearPointerLeave}
                    aria-label={t('accountSheet.settings')}
                  >
                    <span
                      className="pointer-events-none absolute inset-0 z-0 rounded-[var(--radius-md)] bg-transparent transition-colors group-hover:bg-surface-hover group-active:bg-muted/80"
                      aria-hidden
                    />
                    <Gear className="relative z-10 h-6 w-6 shrink-0" aria-hidden />
                  </Link>
                  </div>
                </div>
              )}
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
        'hover:bg-primary/10 active:bg-primary/15',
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
            width: `min(${MOBILE_DRAWER_WIDTH}px, calc(100vw - ${MOBILE_DRAWER_RIGHT_GAP}px))`,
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
