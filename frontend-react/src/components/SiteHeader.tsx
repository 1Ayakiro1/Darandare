import { useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { Compass, MessageSquare, UsersRound, GraduationCap, Code2, PenSquare, Swords, MessageCircle, Send, Share2, Newspaper, GitBranch, Scale, HelpCircle, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ThemeToggle'
import { AccountSheet } from '@/components/AccountSheet'
import { useAuthStore } from '@/stores/authStore'
import { useTranslation } from '@/hooks/useTranslation'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Separator } from '@/components/ui/separator'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { ResponsiveModal } from '@/components/ui/responsive-modal'
import { toast } from '@/components/ui/use-toast'
import { cn } from '@/lib/utils'

// destinations будут динамическими через useTranslation
const destinationKeys = [
  { key: 'forum', icon: MessageSquare, path: '/forum' },
  { key: 'explore', icon: Swords, path: '/explore' },
  { key: 'networking', icon: UsersRound, path: '/networking' },
  { key: 'courses', icon: GraduationCap, path: '/courses' },
  { key: 'developers', icon: Code2, path: '/developers' },
]

const communityLinks = [
  { key: 'discord', icon: MessageCircle, href: 'https://discord.gg/9aR7KyjAYX' },
  { key: 'telegram', icon: Send, href: 'https://t.me/AetherisNews' },
]

interface SiteHeaderProps {
  transparent?: boolean
}

export function SiteHeader({ transparent = false }: SiteHeaderProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const { t } = useTranslation()
  const [isSocialModalOpen, setIsSocialModalOpen] = useState(false)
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

  const activeDestination = destinations.find((item) => {
    return location.pathname.startsWith(item.path)
  })
  const ActiveIcon = activeDestination?.icon ?? Compass

  const isLg = useMediaQuery('(min-width: 1024px)')
  // Кнопка «Создать» в хедере только на десктопе (lg+); на мобильных она в bottom bar
  const showCreateButton = location.pathname === '/forum' && user && isLg

  const headerClasses = transparent
    ? cn(
      'fixed top-0 z-50 w-full transition-all duration-700 ease-out border-b backdrop-blur supports-[backdrop-filter]:backdrop-blur',
      isScrolled
        ? 'border-border bg-background/95 supports-[backdrop-filter]:bg-background/60'
        : 'border-transparent'
    )
    : 'fixed top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all duration-500 ease-out'

  return (
    <>
      <header className={headerClasses}>
        <div className="container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              className="text-lg sm:text-xl font-semibold tracking-tight shrink-0"
              onClick={() => navigate(user ? '/forum' : '/')}
              aria-label="Go to Aetheris home"
            >
              Aetheris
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
                    <span className="hidden sm:inline">
                      {activeDestination?.label ?? t('header.explore')}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-72" align="start">
                  <DropdownMenuLabel className="text-xs uppercase tracking-wide text-muted-foreground">
                    {t('header.navigateToSection')}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {destinations
                    .filter((item) => (activeDestination ? item.path !== activeDestination.path : true))
                    .map((item) => {
                      const Icon = item.icon
                      const isInDevelopment = [
                        'explore',
                        'networking',
                        'courses',
                        'developers',
                      ].includes(item.key)
                      return (
                        <DropdownMenuItem
                          key={item.path}
                          className={`flex items-start gap-3 rounded-[var(--radius-md)] py-3 focus:bg-muted ${isInDevelopment ? 'opacity-20' : ''
                            }`}
                          onSelect={(event) => {
                            if (isInDevelopment) {
                              event.preventDefault()
                              toast({ title: t('common.inDevelopment') })
                              return
                            }
                            event.preventDefault()
                            navigate(item.path)
                          }}
                        >
                          <Icon className="mt-0.5 h-4 w-4 text-foreground" />
                          <span className="flex flex-col gap-1">
                            <span className="text-sm font-semibold leading-tight text-foreground">
                              {item.label}
                            </span>
                            {item.description && (
                              <span className="text-xs text-muted-foreground">
                                {item.description}
                              </span>
                            )}
                          </span>
                        </DropdownMenuItem>
                      )
                    })}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {!isLandingPage && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3"
                    aria-label={t('header.community')}
                  >
                    <Share2 className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline">{t('header.community')}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end">
                  <DropdownMenuLabel className="text-xs uppercase tracking-wide text-muted-foreground">
                    {t('header.communityLinks')}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setIsSocialModalOpen(true)}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>{t('header.socialNetworks')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => navigate('/news')}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <Newspaper className="h-4 w-4" />
                    <span>{t('header.news')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate('/changes')}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <GitBranch className="h-4 w-4" />
                    <span>{t('header.changes')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate('/rules')}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <Scale className="h-4 w-4" />
                    <span>{t('header.rules')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate('/faq')}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <HelpCircle className="h-4 w-4" />
                    <span>{t('header.faq')}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {isLandingPage && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => navigate('/pricing')}
                className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm whitespace-nowrap"
              >
                {t('header.pricing')}
              </Button>
            )}
            {showCreateButton && (
              <Button
                size="sm"
                onClick={() => navigate('/create')}
                className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3"
              >
                <PenSquare className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">{t('header.create')}</span>
              </Button>
            )}
            {!showCreateButton && <Separator orientation="vertical" className="h-5 hidden sm:flex" />}
            <ThemeToggle />
            <AccountSheet />
          </div>
        </div>

        {/* Модальное окно с соц.сетями */}
        <ResponsiveModal open={isSocialModalOpen} onOpenChange={setIsSocialModalOpen}>
          <ResponsiveModal.Content className="sm:max-w-md">
            <ResponsiveModal.Header>
              <ResponsiveModal.Title>{t('header.socialNetworks')}</ResponsiveModal.Title>
              <ResponsiveModal.Description>
                {t('header.socialNetworksDescription')}
              </ResponsiveModal.Description>
            </ResponsiveModal.Header>
            <div className="flex items-center justify-center gap-4 py-4">
              {communityLinks.map((link) => {
                const Icon = link.icon
                return (
                  <a
                    key={link.key}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center gap-2 p-4 rounded-[var(--radius-md)] border border-border hover:bg-accent transition-colors"
                  >
                    <Icon className="h-6 w-6" />
                    <span className="text-sm font-medium">{t(`header.${link.key}`)}</span>
                  </a>
                )
              })}
            </div>
          </ResponsiveModal.Content>
        </ResponsiveModal>
      </header>
      {!isLandingPage && <div className="h-14 sm:h-16 w-full" aria-hidden="true" />}
    </>
  )
}

