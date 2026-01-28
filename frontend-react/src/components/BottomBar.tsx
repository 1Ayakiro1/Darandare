import { useLocation, useNavigate } from 'react-router-dom'
import { Home, Search, PenSquare, Bell, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'
import { useBottomBarStore } from '@/stores/bottomBarStore'
import { useTranslation } from '@/hooks/useTranslation'
import { useState } from 'react'

export function BottomBar() {
  const location = useLocation()
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const enabled = useBottomBarStore((state) => state.enabled)
  const fabShape = useBottomBarStore((state) => state.fabShape)
  const fabAnimation = useBottomBarStore((state) => state.fabAnimation)
  const showLabels = useBottomBarStore((state) => state.showLabels)
  const { t } = useTranslation()
  const [isCreatePressed, setIsCreatePressed] = useState(false)

  // Скрываем на лендинге, десктопе или если отключено
  const isLandingPage = location.pathname === '/'
  if (isLandingPage || !enabled) return null

  // Определяем форму FAB на основе настроек и темы
  const getFabShape = () => {
    if (fabShape === 'circle') return 'rounded-full'
    if (fabShape === 'square') return 'rounded-none'
    if (fabShape === 'rounded-square') return 'rounded-xl'
    // adaptive - использует --radius из темы
    return 'rounded-[var(--radius)]'
  }

  // Определяем анимацию FAB
  const getFabAnimation = () => {
    if (fabAnimation === 'bounce') return 'hover:animate-bounce'
    if (fabAnimation === 'rotate') return 'hover:rotate-12'
    if (fabAnimation === 'none') return ''
    return 'hover:scale-105' // scale по умолчанию
  }

  const navItems = [
    {
      icon: Home,
      label: t('bottomBar.home'),
      path: '/forum',
      active: location.pathname === '/forum' || location.pathname.startsWith('/article/'),
    },
    {
      icon: Search,
      label: t('bottomBar.explore'),
      path: '/explore',
      active: location.pathname === '/explore',
    },
    {
      icon: Bell,
      label: t('bottomBar.notifications'),
      path: '/notifications',
      active: location.pathname === '/notifications',
    },
    {
      icon: User,
      label: t('bottomBar.profile'),
      path: user ? `/profile/${user.id}` : '/auth',
      active: location.pathname.startsWith('/profile/') || location.pathname === '/settings',
    },
  ]

  const handleCreate = () => {
    if (!user) {
      navigate('/auth')
      return
    }
    setIsCreatePressed(true)
    setTimeout(() => setIsCreatePressed(false), 200)
    navigate('/create')
  }

  return (
    <>
      {/* Spacer для контента */}
      <div className="lg:hidden h-16" />
      
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="safe-area-inset-bottom">
          <div className="flex items-center justify-around h-14 sm:h-16 px-2">
          {navItems.slice(0, 2).map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 px-4 py-2 rounded-xl transition-all duration-200',
                  'active:scale-95',
                  item.active
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon
                  className={cn(
                    'h-5 w-5 transition-all duration-200',
                    item.active && 'scale-110'
                  )}
                  strokeWidth={item.active ? 2.5 : 2}
                />
                {showLabels && (
                  <span
                    className={cn(
                      'text-[10px] font-medium transition-all duration-200',
                      item.active && 'scale-105'
                    )}
                  >
                    {item.label}
                  </span>
                )}
              </button>
            )
          })}

          {/* FAB Create Button */}
          <button
            onClick={handleCreate}
            className={cn(
              'relative flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 -mt-4 sm:-mt-6',
              getFabShape(),
              'bg-primary text-primary-foreground shadow-md',
              'transition-all duration-200',
              'hover:shadow-lg',
              getFabAnimation(),
              'active:scale-95',
              isCreatePressed && 'scale-90'
            )}
            aria-label={t('bottomBar.create')}
          >
            <PenSquare className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2} />
          </button>

          {navItems.slice(2).map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 px-4 py-2 rounded-xl transition-all duration-200',
                  'active:scale-95',
                  item.active
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon
                  className={cn(
                    'h-5 w-5 transition-all duration-200',
                    item.active && 'scale-110'
                  )}
                  strokeWidth={item.active ? 2.5 : 2}
                />
                {showLabels && (
                  <span
                    className={cn(
                      'text-[10px] font-medium transition-all duration-200',
                      item.active && 'scale-105'
                    )}
                  >
                    {item.label}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </nav>
    </>
  )
}
