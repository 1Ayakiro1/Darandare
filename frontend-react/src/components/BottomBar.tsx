/**
 * Mobile bottom navigation: 4 tabs (Home, Explore, Notifications, Profile) + FAB Create.
 * Single source of truth: BOTTOM_BAR_NAV_ITEMS from app-shell constants.
 * No touch-capture; min 44×44 targets; aria-current and nav aria-label.
 */
import { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate, Link } from 'react-router'
import {
  BOTTOM_BAR_NAV_ITEMS,
  BOTTOM_BAR_CREATE_ITEMS,
  isBottomBarItemActive,
  type BottomBarUser,
} from '@/components/app-shell/constants'
import { useMobileNavStore } from '@/stores/mobileNavStore'
import { PencilSimple } from '@phosphor-icons/react'
import { AccountSheet } from '@/components/AccountSheet'
import { useAuthStore } from '@/stores/authStore'
import { useBottomBarStore } from '@/stores/bottomBarStore'
import { useAccountSheetStore } from '@/stores/accountSheetStore'
import { useTranslation } from '@/hooks/useTranslation'
import { useHaptic } from '@/hooks/useHaptic'
import { useQuery } from '@tanstack/react-query'
import { getUnreadCount } from '@/api/notifications'
import { queryKeys, NOTIFICATIONS_STALE_TIME, NOTIFICATIONS_GC_TIME } from '@/lib/queryConstants'
import { cn } from '@/lib/utils'
import { useCommunityBasePath, useRealmSlugOrDefault } from '@/hooks/useRealm'

const ICON_SIZE = 24
const MIN_TOUCH = 44

export function BottomBar() {
  const location = useLocation()
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const realmSlug = useRealmSlugOrDefault()
  const user = useAuthStore((s) => s.user) as BottomBarUser
  const showLabels = useBottomBarStore((s) => s.showLabels)
  const mobileNavOpen = useMobileNavStore((s) => s.mobileNavOpen)
  const setMobileNavOpen = useMobileNavStore((s) => s.setMobileNavOpen)
  const accountOpen = useAccountSheetStore((s) => s.open)
  const { t } = useTranslation()
  const { trigger: haptic } = useHaptic()
  const [createOpen, setCreateOpen] = useState(false)
  const createRef = useRef<HTMLDivElement>(null)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = navRef.current
    if (!el) return
    if (accountOpen) el.setAttribute('inert', '')
    else el.removeAttribute('inert')
  }, [accountOpen])

  const toFullPath = (p: string) =>
    p.startsWith('/community') ? communityBase + p.slice('/community'.length) : p

  const isLanding = location.pathname === '/' || location.pathname === ''
  const isVisible = !isLanding

  const { data: unreadCount = 0 } = useQuery({
    queryKey: queryKeys.notificationsUnreadCount(),
    queryFn: getUnreadCount,
    enabled: !!user && isVisible,
    staleTime: NOTIFICATIONS_STALE_TIME,
    gcTime: NOTIFICATIONS_GC_TIME,
  })

  useEffect(() => {
    setCreateOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!createOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (createRef.current && !createRef.current.contains(e.target as Node)) {
        setCreateOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [createOpen])

  if (!isVisible) return null

  const leftItems = BOTTOM_BAR_NAV_ITEMS.slice(0, 2)
  const rightItems = BOTTOM_BAR_NAV_ITEMS.slice(2, 4)

  return (
    <>
      <div
        className="h-14 w-full lg:hidden pb-[env(safe-area-inset-bottom)]"
        style={{ minHeight: 'calc(3.5rem + env(safe-area-inset-bottom))' }}
        aria-hidden
      />
      <nav
        ref={navRef}
        className={cn(
          'lg:hidden fixed bottom-0 left-0 right-0 z-[100] isolate',
          'border-t border-border/50 bg-background/95 backdrop-blur',
          'pb-[env(safe-area-inset-bottom)]',
          'shadow-[0_-2px_16px_rgba(0,0,0,0.04)] dark:shadow-[0_-2px_16px_rgba(0,0,0,0.2)]',
          'before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-border/20 before:to-transparent'
        )}
        aria-label={t('appShell.nav.ariaLabel')}
      >
        <div className="flex h-14 w-full items-stretch justify-around gap-0 px-2">
          {leftItems.map((item) =>
            item.action === 'openAccountSheet' ? (
              <BottomBarAccountButton
                key={item.path}
                item={item}
                showLabel={showLabels}
                onActivate={haptic}
              />
            ) : item.action === 'openMobileNav' ? (
              <BottomBarMobileNavButton
                key={item.path}
                item={item}
                showLabel={showLabels}
                onActivate={haptic}
                mobileNavOpen={mobileNavOpen}
                setMobileNavOpen={setMobileNavOpen}
              />
            ) : (
              <BottomBarItem
                key={item.path}
                item={item}
                user={user}
                pathname={location.pathname}
                communityBase={communityBase}
                realmSlug={realmSlug}
                showLabel={showLabels}
                onActivate={haptic}
                onCloseDrawer={() => setMobileNavOpen(false)}
              />
            )
          )}

          <div className="flex min-w-0 flex-1 items-center justify-center" ref={createRef}>
            <BottomBarFab
              open={createOpen}
              onOpenChange={setCreateOpen}
              onSelect={(path) => {
                haptic()
                setCreateOpen(false)
                setMobileNavOpen(false)
                navigate(toFullPath(path))
              }}
              onActivate={haptic}
              onCloseDrawer={() => setMobileNavOpen(false)}
              showLabel={showLabels}
              t={t}
            />
          </div>

          {rightItems.map((item) =>
            item.action === 'openAccountSheet' ? (
              <BottomBarAccountButton
                key={item.path}
                item={item}
                showLabel={showLabels}
                onActivate={haptic}
                onCloseDrawer={() => setMobileNavOpen(false)}
              />
            ) : (
              <BottomBarItem
                key={item.path}
                item={item}
                user={user}
                pathname={location.pathname}
                communityBase={communityBase}
                realmSlug={realmSlug}
                showLabel={showLabels}
                onActivate={haptic}
                onCloseDrawer={() => setMobileNavOpen(false)}
                unreadCount={item.labelKey === 'bottomBar.notifications' ? unreadCount : 0}
              />
            )
          )}
        </div>
        <AccountSheet renderNotificationPopover={false} renderTrigger={false} />
      </nav>
    </>
  )
}

/** Home slot on mobile: toggles mobile nav drawer; no navigation to /community. */
function BottomBarMobileNavButton({
  item,
  showLabel,
  onActivate,
  mobileNavOpen,
  setMobileNavOpen,
}: {
  item: (typeof BOTTOM_BAR_NAV_ITEMS)[number]
  showLabel: boolean
  onActivate: () => void
  mobileNavOpen: boolean
  setMobileNavOpen: (open: boolean) => void
}) {
  const { t } = useTranslation()
  const Icon = item.icon

  const handleClick = () => {
    onActivate()
    setMobileNavOpen(!mobileNavOpen)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        'flex flex-1 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] py-2',
        'min-h-[44px] min-w-[44px]',
        'text-muted-foreground transition-colors',
        'hover:text-foreground active:scale-[0.98]',
        mobileNavOpen && 'text-primary'
      )}
      aria-label={t(item.labelKey)}
      aria-expanded={mobileNavOpen}
    >
      <span className="inline-flex items-center justify-center" style={{ minWidth: ICON_SIZE, minHeight: ICON_SIZE }}>
        <Icon size={ICON_SIZE} weight={mobileNavOpen ? 'fill' : 'bold'} className="shrink-0" aria-hidden />
      </span>
      {showLabel && (
        <span className="text-[10px] font-medium truncate max-w-full">
          {t(item.labelKey)}
        </span>
      )}
    </button>
  )
}

/** Profile slot: opens AccountSheet instead of navigating. When not logged in, links to auth. */
function BottomBarAccountButton({
  item,
  showLabel,
  onActivate,
  onCloseDrawer,
}: {
  item: (typeof BOTTOM_BAR_NAV_ITEMS)[number]
  showLabel: boolean
  onActivate: () => void
  onCloseDrawer?: () => void
}) {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const accountOpen = useAccountSheetStore((s) => s.open)
  const setAccountOpen = useAccountSheetStore((s) => s.setOpen)
  const navigate = useNavigate()
  const Icon = item.icon

  const handleClick = () => {
    onActivate()
    onCloseDrawer?.()
    if (!user) {
      navigate('/auth')
      return
    }
    setAccountOpen(true)
  }

  const isActive = accountOpen

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        'flex flex-1 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] py-2',
        'min-h-[44px] min-w-[44px]',
        'text-muted-foreground transition-colors',
        'hover:text-foreground active:scale-[0.98]',
        isActive && 'text-primary'
      )}
      aria-label={t(item.labelKey)}
      aria-expanded={accountOpen}
    >
      <span className="inline-flex items-center justify-center" style={{ minWidth: ICON_SIZE, minHeight: ICON_SIZE }}>
        <Icon size={ICON_SIZE} weight={isActive ? 'fill' : 'bold'} className="shrink-0" aria-hidden />
      </span>
      {showLabel && (
        <span className="text-[10px] font-medium truncate max-w-full">
          {t(item.labelKey)}
        </span>
      )}
    </button>
  )
}

interface BottomBarItemProps {
  item: (typeof BOTTOM_BAR_NAV_ITEMS)[number]
  user: BottomBarUser
  pathname: string
  communityBase: string
  realmSlug: string
  showLabel: boolean
  onActivate: () => void
  onCloseDrawer?: () => void
  unreadCount?: number
}

function BottomBarItem({ item, user, pathname, communityBase, realmSlug, showLabel, onActivate, onCloseDrawer, unreadCount = 0 }: BottomBarItemProps) {
  const { t } = useTranslation()
  const resolvedPath = item.getPath ? item.getPath(user, { realmSlug }) : item.path
  const to = resolvedPath.startsWith('/community') ? communityBase + resolvedPath.slice('/community'.length) : resolvedPath
  const isActive = isBottomBarItemActive(item, pathname, resolvedPath)
  const Icon = item.icon

  const handleClick = () => {
    onActivate()
    onCloseDrawer?.()
  }

  return (
    <Link
      to={to}
      onClick={handleClick}
      className={cn(
        'flex flex-1 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] py-2',
        'min-h-[44px] min-w-[44px]',
        'text-muted-foreground transition-colors',
        'hover:text-foreground active:scale-[0.98]',
        isActive && 'text-primary'
      )}
      aria-current={isActive ? 'page' : undefined}
      aria-label={t(item.labelKey)}
    >
      <span className="relative inline-flex items-center justify-center" style={{ minWidth: ICON_SIZE, minHeight: ICON_SIZE }}>
        <Icon
          size={ICON_SIZE}
          weight={isActive ? 'fill' : 'bold'}
          className="shrink-0"
          aria-hidden
        />
        {unreadCount > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-background"
            aria-hidden
          />
        )}
      </span>
      {showLabel && (
        <span className="text-[10px] font-medium truncate max-w-full">
          {t(item.labelKey)}
        </span>
      )}
    </Link>
  )
}

interface BottomBarFabProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (path: string) => void
  onActivate: () => void
  onCloseDrawer?: () => void
  showLabel: boolean
  t: (key: string) => string
}

function BottomBarFab({ open, onOpenChange, onSelect, onActivate, onCloseDrawer, showLabel, t }: BottomBarFabProps) {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)

  const handleOpen = () => {
    onActivate()
    onCloseDrawer?.()
    if (!user) {
      navigate('/auth')
      return
    }
    onOpenChange(!open)
  }

  return (
    <div className="relative flex flex-1 min-w-0 flex-col items-center justify-center">
      <button
        type="button"
        onClick={handleOpen}
        className={cn(
          'flex flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] py-2',
          'min-h-[44px] min-w-[44px]',
          'text-muted-foreground transition-colors',
          'hover:text-foreground active:scale-[0.98]',
          open && 'text-primary'
        )}
        aria-label={t('bottomBar.create')}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="inline-flex items-center justify-center" style={{ minWidth: ICON_SIZE, minHeight: ICON_SIZE }}>
          <PencilSimple size={ICON_SIZE} weight={open ? 'fill' : 'bold'} className="shrink-0" aria-hidden />
        </span>
        {showLabel && (
          <span className="text-[10px] font-medium truncate max-w-full">
            {t('bottomBar.create')}
          </span>
        )}
      </button>

      {open && (
        <div
          className={cn(
            'absolute bottom-full left-1/2 -translate-x-1/2 mb-2',
            'flex flex-col gap-0.5 rounded-[var(--radius-lg)] border border-border/60 bg-background/95 backdrop-blur shadow-xl py-1.5 min-w-[160px]',
            'z-50'
          )}
          role="menu"
          aria-label={t('bottomBar.create')}
        >
          {BOTTOM_BAR_CREATE_ITEMS.map(({ path, labelKey, icon: Icon }) => (
            <button
              key={path}
              type="button"
              role="menuitem"
              onClick={() => {
                onActivate()
                onSelect(path)
              }}
              className={cn(
                'flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left text-sm font-medium',
                'text-foreground hover:bg-surface-hover active:bg-muted/80',
                'min-h-[44px]'
              )}
            >
              <Icon size={20} weight="regular" className="shrink-0 text-muted-foreground" aria-hidden />
              {t(labelKey)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
