import { useLocation, useNavigate } from 'react-router-dom'
import { Home, Search, PenSquare, Bell, User, Bookmark, MessageSquare, Users, Calendar, Trophy, Award, Settings as SettingsIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'
import { useBottomBarStore, type TabId } from '@/stores/bottomBarStore'
import { useTranslation } from '@/hooks/useTranslation'
import { useState, useEffect, type ReactNode } from 'react'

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
  const [isCreatePressed, setIsCreatePressed] = useState(false)
  const [previousActiveId, setPreviousActiveId] = useState<TabId | null>(null)
  const [isTransitioning, setIsTransitioning] = useState(false)

  // Скрываем на лендинге, десктопе или если отключено
  const isLandingPage = location.pathname === '/'
  const isVisible = !isLandingPage && enabled

  // Формируем navItems и currentActiveId до useEffect (нужны для зависимостей)
  const allTabsData: Record<TabId, { icon: typeof Home; label: string; path: string; isActive: () => boolean }> = {
    home: { icon: Home, label: t('bottomBar.home'), path: '/forum', isActive: () => location.pathname === '/forum' || location.pathname.startsWith('/article/') },
    explore: { icon: Search, label: t('bottomBar.explore'), path: '/explore', isActive: () => location.pathname === '/explore' },
    notifications: { icon: Bell, label: t('bottomBar.notifications'), path: '/notifications', isActive: () => location.pathname === '/notifications' },
    profile: { icon: User, label: t('bottomBar.profile'), path: user ? `/profile/${user.id}` : '/auth', isActive: () => location.pathname.startsWith('/profile/') || location.pathname === '/settings' },
    bookmarks: { icon: Bookmark, label: t('bottomBar.bookmarks'), path: '/bookmarks', isActive: () => location.pathname === '/bookmarks' },
    messages: { icon: MessageSquare, label: t('bottomBar.messages'), path: '/messages', isActive: () => location.pathname === '/messages' || location.pathname.startsWith('/messages/') },
    communities: { icon: Users, label: t('bottomBar.communities'), path: '/communities', isActive: () => location.pathname === '/communities' || location.pathname.startsWith('/community/') },
    events: { icon: Calendar, label: t('bottomBar.events'), path: '/events', isActive: () => location.pathname === '/events' || location.pathname.startsWith('/event/') },
    leaderboard: { icon: Trophy, label: t('bottomBar.leaderboard'), path: '/leaderboard', isActive: () => location.pathname === '/leaderboard' },
    achievements: { icon: Award, label: t('bottomBar.achievements'), path: '/achievements', isActive: () => location.pathname === '/achievements' },
    settings: { icon: SettingsIcon, label: t('bottomBar.settings'), path: '/settings', isActive: () => location.pathname.startsWith('/settings') },
    create: { icon: PenSquare, label: t('bottomBar.create'), path: '/create', isActive: () => location.pathname === '/create' },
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

  // Определяем размер иконок
  const getIconSize = () => {
    if (iconSize === 'small') return 'h-4 w-4'
    if (iconSize === 'large') return 'h-6 w-6'
    return 'h-5 w-5' // medium по умолчанию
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
    navigate('/create')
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
      <button
        key={item.path}
        onClick={() => navigate(item.path)}
        className={cn(
          'flex flex-col items-center justify-center gap-1 px-2 sm:px-4 py-2 rounded-xl min-w-0',
          'active:scale-95',
          getTabTransitionClasses(),
          getActiveTransition(item.active),
          getTransitionClasses(item),
          item.active
            ? activeIndicator === 'color' ? 'text-primary' :
              activeIndicator === 'background' ? 'text-primary bg-primary/10' :
              'text-primary'
            : 'text-muted-foreground hover:text-foreground',
          activeIndicator === 'underline' && item.active && 'border-b-2 border-primary rounded-b-none',
          tabTransition === 'fade' && !item.active && 'opacity-60'
        )}
      >
        <Icon
          className={cn(
            getIconSize(),
            item.active && activeIndicator === 'scale' && getActiveStyles(true)
          )}
          strokeWidth={item.active ? 2.5 : 2}
        />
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
    )
  }

  const leftItems = navItems.slice(0, fabIndex)
  const rightItems = navItems.slice(fabIndex)
  const showFab = fabPosition !== 'hidden'

  const slotContents: ReactNode[] = [
    ...leftItems.map((item) => renderTabButton(item)),
    ...(showFab
      ? [
          <button
            key="fab"
            onClick={handleCreate}
            className={cn(
              'relative flex items-center justify-center -mt-4 sm:-mt-6',
              getFabSize(),
              getFabShape(),
              'bg-primary text-primary-foreground shadow-md',
              'transition-all duration-200',
              getFabPressAnimation(),
              isCreatePressed && 'scale-90'
            )}
            aria-label={t('bottomBar.create')}
          >
            <PenSquare
              className={cn(
                fabSize === 'small' ? 'h-4 w-4 sm:h-5 sm:w-5' :
                fabSize === 'large' ? 'h-6 w-6 sm:h-7 sm:w-7' :
                'h-5 w-5 sm:h-6 sm:w-6'
              )}
              strokeWidth={2}
            />
          </button>,
        ]
      : []),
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
        className={cn(
          'lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95',
          'pb-[env(safe-area-inset-bottom)]',
          getBarBlur(),
          'supports-[backdrop-filter]:bg-background/60'
        )}
      >
        <div
          className={cn(
            'flex w-full items-stretch px-1 sm:px-2',
            getBarHeight()
          )}
        >
          {slotContents.map((content, index) => (
            <div
              key={index}
              className="flex flex-1 min-w-0 justify-center items-center"
            >
              {content}
            </div>
          ))}
        </div>
      </nav>
    </>
  )
}
