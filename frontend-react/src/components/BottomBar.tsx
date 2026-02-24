import { useLocation, useNavigate } from 'react-router'
import {
  House,
  MagnifyingGlass,
  PencilSimple,
  Bell,
  User,
  Bookmark,
  ChatsTeardrop,
  Users,
  Calendar,
  Trophy,
  Medal,
  Gear,
  FileText,
  List,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'
import { useBottomBarStore, type TabId } from '@/stores/bottomBarStore'
import { useTranslation } from '@/hooks/useTranslation'
import { useHaptic } from '@/hooks/useHaptic'
import { useState, useEffect, useRef, useCallback, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { useQuery } from '@tanstack/react-query'
import { getUnreadCount } from '@/api/notifications'
import { queryKeys, NOTIFICATIONS_STALE_TIME, NOTIFICATIONS_GC_TIME } from '@/lib/queryConstants'

export function BottomBar() {
  const location = useLocation()
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const enabled = useBottomBarStore((state) => state.enabled)
  const fabShape = useBottomBarStore((state) => state.fabShape)
  const fabAnimation = useBottomBarStore((state) => state.fabAnimation)
  const showLabels = useBottomBarStore((state) => state.showLabels)
  const barBlur = useBottomBarStore((state) => state.barBlur)
  const iconSize = useBottomBarStore((state) => state.iconSize)
  const activeIndicator = useBottomBarStore((state) => state.activeIndicator)
  const hideInactive = useBottomBarStore((state) => state.hideInactive)
  const compactMode = useBottomBarStore((state) => state.compactMode)
  const tabTransition = useBottomBarStore((state) => state.tabTransition)
  const tabs = useBottomBarStore((state) => state.tabs)
  const fabPosition = useBottomBarStore((state) => state.fabPosition)
  const fabSize = useBottomBarStore((state) => state.fabSize)
  const { t } = useTranslation()
  const { trigger: haptic } = useHaptic()
  const [isCreatePressed, setIsCreatePressed] = useState(false)
  const [showCreateMenu, setShowCreateMenu] = useState(false)
  const [previousActiveId, setPreviousActiveId] = useState<TabId | null>(null)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const createMenuRef = useRef<HTMLDivElement>(null)

  // Unread notifications count for bottom bar badge
  const { data: unreadCount = 0 } = useQuery({
    queryKey: queryKeys.notificationsUnreadCount(),
    queryFn: getUnreadCount,
    enabled: !!user,
    staleTime: NOTIFICATIONS_STALE_TIME,
    gcTime: NOTIFICATIONS_GC_TIME,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  })

  // Скрываем на лендинге, десктопе или если отключено
  const isLandingPage = location.pathname === '/'
  const isVisible = !isLandingPage && enabled

  // Формируем navItems и currentActiveId до useEffect (нужны для зависимостей)
  const allTabsData: Record<TabId, { icon: Icon; label: string; path: string; isActive: () => boolean }> = {
    home: {
      icon: House,
      label: t('bottomBar.home'),
      path: '/community',
      isActive: () =>
        location.pathname === '/community' ||
        location.pathname === '/community/articles' ||
        location.pathname === '/community/articles/' ||
        location.pathname === '/community/posts' ||
        location.pathname === '/community/posts/' ||
        location.pathname === '/community/discussions' ||
        location.pathname === '/community/discussions/' ||
        location.pathname.startsWith('/community/articles/') ||
        location.pathname.startsWith('/community/posts/') ||
        location.pathname.startsWith('/community/discussions/'),
    },
    explore: { icon: MagnifyingGlass, label: t('bottomBar.explore'), path: '/explore', isActive: () => location.pathname === '/explore' },
    notifications: { icon: Bell, label: t('bottomBar.notifications'), path: '/community/notifications', isActive: () => location.pathname === '/community/notifications' },
    profile: { icon: User, label: t('bottomBar.profile'), path: user ? `/profile/${user.id}` : '/auth', isActive: () => location.pathname.startsWith('/profile/') || location.pathname.startsWith('/community/settings') },
    bookmarks: { icon: Bookmark, label: t('bottomBar.bookmarks'), path: '/bookmarks', isActive: () => location.pathname === '/bookmarks' },
    messages: { icon: ChatsTeardrop, label: t('bottomBar.messages'), path: '/messages', isActive: () => location.pathname === '/messages' || location.pathname.startsWith('/messages/') },
    communities: { icon: Users, label: t('bottomBar.communities'), path: '/communities', isActive: () => location.pathname === '/communities' || location.pathname.startsWith('/communities/') },
    events: { icon: Calendar, label: t('bottomBar.events'), path: '/events', isActive: () => location.pathname === '/events' || location.pathname.startsWith('/event/') },
    leaderboard: { icon: Trophy, label: t('bottomBar.leaderboard'), path: '/leaderboard', isActive: () => location.pathname === '/leaderboard' },
    achievements: { icon: Medal, label: t('bottomBar.achievements'), path: '/achievements', isActive: () => location.pathname === '/achievements' },
    settings: { icon: Gear, label: t('bottomBar.settings'), path: '/community/settings', isActive: () => location.pathname.startsWith('/community/settings') },
    create: {
      icon: PencilSimple,
      label: t('bottomBar.create'),
      path: '/community/articles/create',
      isActive: () => location.pathname === '/community/articles/create',
    },
  }
  const allNavItemsForEffect = isVisible
    ? tabs.map(tab => {
        const tabData = allTabsData[tab.id]
        if (!tabData) return null
        return { id: tab.id, active: tabData.isActive(), config: tab }
      }).filter((item): item is NonNullable<typeof item> => item !== null)
    : []
  const visibleNavItemsForEffect = allNavItemsForEffect.filter(item => item.config.visible)
  const currentActiveIdForEffect = visibleNavItemsForEffect.find(item => item.active)?.id ?? null

  useEffect(() => {
    if (!isVisible) return
    if (currentActiveIdForEffect && currentActiveIdForEffect !== previousActiveId && previousActiveId !== null) {
      setIsTransitioning(true)
      const timer = setTimeout(() => setIsTransitioning(false), 300)
      setPreviousActiveId(currentActiveIdForEffect)
      return () => clearTimeout(timer)
    }
    if (currentActiveIdForEffect && previousActiveId === null) {
      setPreviousActiveId(currentActiveIdForEffect)
    }
  }, [isVisible, currentActiveIdForEffect, previousActiveId])

  // Touch capture: intercept touches before scroll (iOS momentum fix)
  useEffect(() => {
    const el = navRef.current
    if (!el) return
    let touchTarget: EventTarget | null = null
    const onStart = (e: TouchEvent) => {
      e.preventDefault()
      e.stopPropagation()
      touchTarget = e.target
    }
    const onEnd = (e: TouchEvent) => {
      if (touchTarget && e.changedTouches?.[0]) {
        const btn = (touchTarget as HTMLElement).closest('button')
        if (btn) {
          btn.click()
        }
      }
      touchTarget = null
    }
    const onForceChange = (e: TouchEvent) => e.preventDefault()
    el.addEventListener('touchstart', onStart, { passive: false, capture: true })
    el.addEventListener('touchend', onEnd, { passive: true, capture: true })
    el.addEventListener('touchforcechange', onForceChange as EventListener, { passive: false, capture: true })
    return () => {
      el.removeEventListener('touchstart', onStart, { capture: true })
      el.removeEventListener('touchend', onEnd, { capture: true })
      el.removeEventListener('touchforcechange', onForceChange as EventListener, { capture: true })
    }
  }, [])

  // Close create menu when clicking outside (must be before early return to respect Rules of Hooks)
  const handleClickOutsideCreateMenu = useCallback((e: MouseEvent) => {
    if (createMenuRef.current && !createMenuRef.current.contains(e.target as Node)) {
      setShowCreateMenu(false)
    }
  }, [])

  useEffect(() => {
    if (showCreateMenu) {
      document.addEventListener('mousedown', handleClickOutsideCreateMenu)
      return () => document.removeEventListener('mousedown', handleClickOutsideCreateMenu)
    }
  }, [showCreateMenu, handleClickOutsideCreateMenu])

  if (!isVisible) return null

  // Полный маппинг вкладок для рендера (allTabsData уже объявлен выше)
  const allNavItems = tabs.map(tab => {
    const tabData = allTabsData[tab.id]
    if (!tabData) return null
    return {
      id: tab.id,
      icon: tabData.icon,
      label: tabData.label,
      path: tabData.path,
      active: tabData.isActive(),
      config: tab,
    }
  }).filter((item): item is NonNullable<typeof item> => item !== null)
  const navItems = allNavItems.filter(item => item.config.visible)

  // Определяем форму FAB на основе настроек и темы
  const getFabShape = () => {
    if (fabShape === 'circle') return 'rounded-full'
    if (fabShape === 'square') return 'rounded-none'
    if (fabShape === 'rounded-square') return 'rounded-xl'
    // adaptive - использует --radius из темы
    return 'rounded-[var(--radius)]'
  }

  // Определяем анимацию FAB при нажатии
  const getFabPressAnimation = () => {
    if (fabAnimation === 'bounce') return 'active:animate-bounce'
    if (fabAnimation === 'rotate') return 'active:rotate-12'
    if (fabAnimation === 'none') return ''
    return 'active:scale-90' // scale по умолчанию
  }

  // Определяем размытие панели
  const getBarBlur = () => {
    if (barBlur === 'none') return ''
    if (barBlur === 'light') return 'backdrop-blur-sm'
    if (barBlur === 'strong') return 'backdrop-blur-lg'
    return 'backdrop-blur' // medium по умолчанию
  }

  // Определяем размер иконок (классы и пиксели для Phosphor)
  const getIconSize = () => {
    if (iconSize === 'small') return 'h-4 w-4'
    if (iconSize === 'large') return 'h-6 w-6'
    return 'h-5 w-5' // medium по умолчанию
  }
  const getIconSizePx = () => {
    if (iconSize === 'small') return 16
    if (iconSize === 'large') return 24
    return 20 // medium
  }

  // Определяем стили индикатора активности
  const getActiveStyles = (isActive: boolean) => {
    if (!isActive) return ''
    
    if (activeIndicator === 'scale') return 'scale-110'
    if (activeIndicator === 'color') return ''
    if (activeIndicator === 'underline') return ''
    if (activeIndicator === 'background') return ''
    return 'scale-110'
  }

  // Определяем высоту панели
  const getBarHeight = () => {
    return compactMode ? 'h-12' : 'h-14 sm:h-16'
  }

  // Определяем базовые классы анимации для всех вкладок
  const getTabTransitionClasses = () => {
    if (tabTransition === 'none') return ''
    if (tabTransition === 'fade') return 'transition-opacity duration-300'
    if (tabTransition === 'slide') return 'transition-all duration-300'
    if (tabTransition === 'scale') return 'transition-all duration-300'
    if (tabTransition === 'rotate') return 'transition-all duration-300'
    if (tabTransition === 'bounce') return 'transition-all duration-300'
    return 'transition-all duration-300'
  }

  // Определяем анимацию для активной вкладки
  const getActiveTransition = (isActive: boolean) => {
    if (!isActive || tabTransition === 'none') return ''
    
    if (tabTransition === 'fade') return ''
    if (tabTransition === 'slide') return 'translate-y-[-3px]'
    if (tabTransition === 'scale') return 'scale-110'
    if (tabTransition === 'rotate') return 'rotate-3'
    if (tabTransition === 'bounce') return 'animate-pulse'
    return ''
  }

  // Определяем размер FAB
  const getFabSize = () => {
    if (fabSize === 'small') return 'w-10 h-10 sm:w-12 sm:h-12'
    if (fabSize === 'large') return 'w-14 h-14 sm:w-16 sm:h-16'
    return 'w-12 h-12 sm:w-14 sm:h-14' // medium по умолчанию
  }

  const handleCreate = () => {
    if (!user) {
      navigate('/auth')
      return
    }
    setIsCreatePressed(true)
    setTimeout(() => setIsCreatePressed(false), 200)
    setShowCreateMenu((prev) => !prev)
  }

  const handleCreateOption = (path: string) => {
    setShowCreateMenu(false)
    navigate(path)
  }

  // Определяем позицию для вставки FAB
  const fabIndex = fabPosition === 'center' ? Math.floor(navItems.length / 2) : navItems.length
  
  // Определяем классы анимации для перехода между вкладками
  const getTransitionClasses = (item: typeof navItems[0]) => {
    if (!isTransitioning || tabTransition === 'none') return ''
    
    const wasActive = item.id === previousActiveId
    const isActive = item.active
    
    if (tabTransition === 'fade') {
      if (wasActive && !isActive) return 'animate-fade-out'
      if (!wasActive && isActive) return 'animate-fade-in'
    }
    
    if (tabTransition === 'slide') {
      if (wasActive && !isActive) return 'animate-slide-out'
      if (!wasActive && isActive) return 'animate-slide-in'
    }
    
    if (tabTransition === 'scale') {
      if (wasActive && !isActive) return 'animate-scale-out'
      if (!wasActive && isActive) return 'animate-scale-in'
    }
    
    if (tabTransition === 'rotate') {
      if (wasActive && !isActive) return 'animate-rotate-out'
      if (!wasActive && isActive) return 'animate-rotate-in'
    }
    
    if (tabTransition === 'bounce') {
      if (!wasActive && isActive) return 'animate-bounce-in'
    }
    
    return ''
  }

  const renderTabButton = (item: typeof navItems[0]) => {
    const Icon = item.icon
    const isHidden = hideInactive && !item.active
    if (isHidden) return null
    return (
      <div key={item.path} className="group/tab relative flex flex-1 min-w-0 justify-center items-stretch touch-capture-bar">
        {item.active && (
          <motion.span
            layoutId="bottom-bar-indicator"
            className="absolute inset-1 sm:inset-1.5 rounded-[var(--radius-md)] bg-primary/15"
            transition={{ type: 'spring', stiffness: 600, damping: 40 }}
            aria-hidden
          />
        )}
        {!item.active && (
          <span
            className="absolute inset-1 sm:inset-1.5 rounded-[var(--radius-md)] bg-primary/[0.06] opacity-0 group-hover/tab:opacity-100 transition-opacity duration-200 pointer-events-none"
            aria-hidden
          />
        )}
        <button
          onClick={() => {
            haptic()
            navigate(item.path)
          }}
          className={cn(
            'relative flex flex-col items-center justify-center gap-1 px-2 sm:px-3 py-2 rounded-[var(--radius-md)] min-w-0 w-full min-h-full',
            'active:scale-95 transition-all duration-200',
            getTabTransitionClasses(),
            getActiveTransition(item.active),
            getTransitionClasses(item),
            item.active
              ? 'text-primary'
              : 'text-muted-foreground group-hover/tab:text-foreground/90',
            tabTransition === 'fade' && !item.active && 'opacity-60'
          )}
        >
          <span className="relative">
            <Icon
              size={getIconSizePx()}
              weight={item.active ? 'fill' : 'bold'}
              className={cn(
                getIconSize(),
                item.active && activeIndicator === 'scale' && getActiveStyles(true)
              )}
              aria-hidden
            />
            {item.id === 'notifications' && unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-background shadow-[0_0_6px_hsl(var(--primary)/0.5)]" />
            )}
          </span>
          {showLabels && (
            <span
              className={cn(
                'text-[10px] font-medium truncate max-w-full',
                item.active && activeIndicator === 'scale' && 'scale-105'
              )}
            >
              {item.label}
            </span>
          )}
        </button>
      </div>
    )
  }

  const leftItems = navItems.slice(0, fabIndex)
  const rightItems = navItems.slice(fabIndex)
  const showFab = fabPosition !== 'hidden'

  const createMenuItems = [
    {
      icon: FileText,
      label: t('bottomBar.createArticle'),
      path: '/community/articles/create',
    },
    {
      icon: List,
      label: t('bottomBar.createPost'),
      path: '/community/posts/create',
    },
    {
      icon: ChatsTeardrop,
      label: t('bottomBar.createDiscussion'),
      path: '/community/discussions/create',
    },
  ]

  const fabButton = showFab ? (
    <div key="fab" ref={createMenuRef} className="group/fab relative flex flex-1 min-w-0 justify-center items-center touch-capture-bar">
      {/* Create menu popover */}
      <AnimatePresence>
        {showCreateMenu && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className="absolute bottom-[calc(100%+0.5rem)] left-1/2 -translate-x-1/2 z-50"
          >
            <div className="flex flex-col gap-1.5 rounded-[var(--radius-lg)] border border-border/60 bg-background/95 backdrop-blur-md shadow-xl p-2 min-w-[180px]">
              {createMenuItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => {
                    haptic()
                    handleCreateOption(item.path)
                  }}
                  className="flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover active:scale-[0.98]"
                >
                  <item.icon size={16} weight="regular" className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                  {item.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => {
          haptic()
          handleCreate()
        }}
        className={cn(
          'relative flex items-center justify-center -mt-5 sm:-mt-6 overflow-hidden',
          'w-14 h-14 sm:w-16 sm:h-16',
          'rounded-[var(--radius-lg)]',
          'bg-primary text-primary-foreground',
          'border border-border/50 shadow-lg',
          'hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5',
          'group-hover/fab:scale-110',
          'active:scale-95 active:translate-y-0',
          'transition-all duration-200 ease-out',
          getFabPressAnimation(),
          isCreatePressed && 'scale-90'
        )}
        aria-label={t('bottomBar.create')}
      >
        <span
          className="absolute inset-0 rounded-[var(--radius-lg)] bg-white/15 opacity-0 group-hover/fab:opacity-100 transition-opacity duration-200 pointer-events-none"
          aria-hidden
        />
        <PencilSimple
          size={28}
          weight="regular"
          className="relative h-6 w-6 shrink-0 sm:h-7 sm:w-7"
          aria-hidden
        />
      </button>
    </div>
  ) : null

  const slotContents: ReactNode[] = [
    ...leftItems.map((item) => renderTabButton(item)),
    ...(fabButton ? [fabButton] : []),
    ...rightItems.map((item) => renderTabButton(item)),
  ].filter(Boolean)

  return (
    <>
      <div
        className={cn(
          'lg:hidden',
          compactMode
            ? 'h-[calc(3rem+env(safe-area-inset-bottom))]'
            : 'h-[calc(3.5rem+env(safe-area-inset-bottom))] sm:h-[calc(4rem+env(safe-area-inset-bottom))]'
        )}
      />
      <nav
        ref={navRef}
        className={cn(
          'lg:hidden fixed bottom-0 left-0 right-0 z-[100] isolate touch-capture-bar',
          'transform-gpu will-change-transform',
          'border-t border-border/50 bg-background/95',
          'pb-[env(safe-area-inset-bottom)]',
          'shadow-[0_-2px_16px_rgba(0,0,0,0.04)] dark:shadow-[0_-2px_16px_rgba(0,0,0,0.2)]',
          getBarBlur(),
          'supports-[backdrop-filter]:bg-background/60',
          'before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-border/20 before:to-transparent'
        )}
      >
        <div
          className={cn(
            'flex w-full items-stretch px-2 sm:px-3 gap-0.5',
            getBarHeight()
          )}
        >
          {slotContents}
        </div>
      </nav>
    </>
  )
}
