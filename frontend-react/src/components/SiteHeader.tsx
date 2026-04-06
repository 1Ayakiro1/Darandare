import { useLocation, useNavigate } from 'react-router'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { useState, useEffect } from 'react'
import { Compass, ChatsCircle, Users, GraduationCap, Code, ArrowLeft, ShieldCheck, ListBullets, SquaresFour } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { AccountSheet } from '@/components/AccountSheet'
import { useAuthStore } from '@/stores/authStore'
import { useTranslation } from '@/hooks/useTranslation'
import { useAdminRole } from '@/hooks/useAdminRole'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

// destinations будут динамическими через useTranslation
const destinationKeys = [
  {
    key: 'community',
    icon: ChatsCircle,
    path: '/community/articles',
    extraPaths: ['/community/articles', '/community/posts', '/community/discussions'],
  },
  { key: 'networking', icon: Users, path: '/networking', extraPaths: [] as string[] },
  { key: 'courses', icon: GraduationCap, path: '/courses', extraPaths: [] as string[] },
  { key: 'developers', icon: Code, path: '/developers', extraPaths: [] as string[] },
]

interface SiteHeaderProps {
  transparent?: boolean
}

export function SiteHeader({ transparent = false }: SiteHeaderProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const user = useAuthStore((state) => state.user)
  const { t } = useTranslation()
  const { isAdmin } = useAdminRole()
  const [isScrolled, setIsScrolled] = useState(false)

  // Track scroll position for transparent header
  useEffect(() => {
    if (!transparent) return

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll() // Check initial position

    return () => window.removeEventListener('scroll', handleScroll)
  }, [transparent])


  // На лендинге (/) не показываем навигацию
  const isLandingPage = location.pathname === '/'

  // На страницах из Community и подобных — кнопка «Назад» вместо выбора раздела
  const backPagePaths = ['/news', '/changes', '/rules', '/faq']
  const showBackButton = backPagePaths.includes(location.pathname)

  const destinations = destinationKeys.map(item => ({
    ...item,
    label: t(`header.${item.key}`),
    description: t(`header.${item.key}Description`),
  }))

  const isAdminRoute = location.pathname.startsWith('/admin')

  const activeDestination = destinations.find((item) => {
    if (location.pathname.startsWith(item.path)) return true
    return item.extraPaths?.some((ep: string) => location.pathname.startsWith(ep)) ?? false
  })
  const ActiveIcon = isAdminRoute ? ShieldCheck : (activeDestination?.icon ?? Compass)

  const headerClasses = transparent
    ? cn(
        'fixed top-0 left-0 z-50 w-full transition-all duration-700 ease-out border-b backdrop-blur supports-[backdrop-filter]:backdrop-blur',
        isScrolled
          ? 'border-border bg-background/95 supports-[backdrop-filter]:bg-background/60'
          : 'border-transparent'
      )
    : 'fixed top-0 left-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all duration-500 ease-out'

  return (
    <>
    {/* Spacer to compensate for fixed header (not needed in transparent/overlay mode) */}
    {!transparent && <div className="h-14 sm:h-16" />}
    <header className={headerClasses}>
      <div className="container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            className="text-lg sm:text-xl font-semibold tracking-tight shrink-0"
            onClick={() => navigate(user ? '/community' : '/')}
            aria-label="Go to Darandare home"
          >
            Darandare
          </button>

          {!isLandingPage && showBackButton && (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3"
              onClick={() => navigate(-1)}
              aria-label={t('common.back')}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{t('common.back')}</span>
            </Button>
          )}
          {!isLandingPage && !showBackButton && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3"
                aria-label="Select section"
              >
                <ActiveIcon className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">{isAdminRoute ? t('admin.title') : (activeDestination?.label ?? t('appShell.nav.home'))}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="start">
              <DropdownMenuLabel className="text-xs uppercase tracking-wide text-muted-foreground">
                {t('header.navigateToSection')}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {destinations.map((item) => {
                const Icon = item.icon
                const isInDevelopment = ['courses', 'developers'].includes(item.key)
                const isCommunity = item.key === 'community'

                if (isCommunity) {
                  return (
                    <DropdownMenuSub key={item.key}>
                      <DropdownMenuSubTrigger className="flex items-center gap-3 rounded-[var(--radius-md)]">
                        <ChatsCircle size={16} className="text-foreground" />
                        <span className="text-sm font-medium text-foreground">{item.label}</span>
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent>
                        <DropdownMenuItem
                          className="flex items-center gap-3 rounded-[var(--radius-md)]"
                          onSelect={() => navigate(`${communityBase}/articles`)}
                        >
                          <ListBullets size={16} className="text-foreground" />
                          <span className="text-sm font-medium">{t('home.sections.articles')}</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="flex items-center gap-3 rounded-[var(--radius-md)]"
                          onSelect={() => navigate(`${communityBase}/posts`)}
                        >
                          <SquaresFour size={16} className="text-foreground" />
                          <span className="text-sm font-medium">{t('home.sections.posts')}</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="flex items-center gap-3 rounded-[var(--radius-md)]"
                          onSelect={() => navigate(`${communityBase}/discussions`)}
                        >
                          <Icon className="h-4 w-4 text-foreground" />
                          <span className="text-sm font-medium">{t('home.sections.discussions')}</span>
                        </DropdownMenuItem>
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>
                  )
                }

                const isActive = activeDestination?.key === item.key
                if (isActive) return null

                return (
                  <DropdownMenuItem
                    key={item.path}
                    className={`flex items-center gap-3 rounded-[var(--radius-md)] ${
                      isInDevelopment ? 'opacity-20' : ''
                    }`}
                    onSelect={(event) => {
                      if (isInDevelopment) {
                        event.preventDefault()
                        toast.info(t('common.inDevelopment'))
                        return
                      }
                      event.preventDefault()
                      navigate(item.path)
                    }}
                  >
                    <Icon className="h-4 w-4 text-foreground" />
                    <span className="text-sm font-medium text-foreground">{item.label}</span>
                  </DropdownMenuItem>
                )
              })}
            </DropdownMenuContent>
          </DropdownMenu>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {isLandingPage && isAdmin && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => navigate('/pricing')}
              className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm whitespace-nowrap"
            >
              {t('header.pricing')}
            </Button>
          )}
          <AccountSheet />
        </div>
      </div>
    </header>
    </>
  )
}

