import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useBottomBarStore } from '@/stores/bottomBarStore'
import { Github, Twitter, Mail, Heart, Code2, MessageSquare, UsersRound, GraduationCap, ChevronUp, ChevronDown, Send, MessageCircle } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'

export function SiteFooter() {
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation()
  const [isExpanded, setIsExpanded] = useState(false)
  const footerRef = useRef<HTMLElement>(null)
  const isMobile = useMediaQuery('(max-width: 1023px)')
  const bottomBarEnabled = useBottomBarStore((s) => s.enabled)

  const currentYear = new Date().getFullYear()

  // Автоматическая прокрутка к футеру при открытии
  useEffect(() => {
    if (isExpanded && footerRef.current) {
      setTimeout(() => {
        footerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
      }, 50)
    }
  }, [isExpanded])

  if (location.pathname === '/auth') return null

  // На мобильных (когда виден bottom bar) показываем футер только на лендинге, подписках и главной
  const showFooterOnMobile =
    location.pathname === '/' ||
    location.pathname === '/pricing' ||
    location.pathname === '/community/articles'
  if (isMobile && bottomBarEnabled && !showFooterOnMobile) return null

  const navItems = [
    { icon: MessageSquare, label: t('header.forum'), path: '/community/articles' },
    { icon: UsersRound, label: t('header.networking'), path: '/networking' },
    { icon: GraduationCap, label: t('header.courses'), path: '/courses' },
    { icon: Code2, label: t('header.developers'), path: '/developers' },
  ]

  const resourceItems = [
    { label: t('help.title'), path: '/help' },
    { label: t('trending.title'), path: '/trending' },
    { label: t('achievements.title'), path: '/achievements' },
    { label: t('feedback.title'), path: '/feedback' },
  ]

  const contactItems = [
    { icon: MessageCircle, label: t('footer.discord'), href: 'https://discord.gg/9aR7KyjAYX' },
    { icon: Send, label: t('footer.telegram'), href: 'https://t.me/AetherisNews' },
    { icon: Github, label: 'GitHub', href: 'https://github.com' },
    { icon: Twitter, label: 'Twitter', href: 'https://twitter.com' },
    { icon: Mail, label: t('footer.email'), href: 'mailto:contact@aetheris.com' },
  ]

  return (
    <footer ref={footerRef} className="w-full border-t border-border/30 bg-background">
      {/* Свернутое состояние — панель с явной подсказкой «развернуть» */}
      <div
        className={cn(
          'transition-all duration-300 ease-in-out overflow-hidden',
          isExpanded ? 'max-h-0 opacity-0 py-0' : 'max-h-20 opacity-100 py-2.5'
        )}
      >
        <div className="container px-4 sm:px-6">
          <button
            onClick={() => setIsExpanded(true)}
            className={cn(
              'w-full flex items-center justify-between gap-3 sm:gap-4 py-2.5 sm:py-3 px-3 sm:px-4 rounded-lg',
              'border border-dashed border-border/50 bg-surface-subtle',
              'transition-all hover:bg-surface-hover hover:border-border/60',
              'group cursor-pointer'
            )}
            aria-label={t('footer.expand')}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-1 sm:gap-3 flex-1 min-w-0">
              <p className="text-[10px] sm:text-xs text-muted-foreground/70">
                {t('footer.copyright', { year: currentYear })}
              </p>
              <div className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground/70">
                <span>{t('footer.poweredBy')}</span>
                <span className="text-muted-foreground/80">{t('footer.passion')}</span>
              </div>
            </div>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground/70 group-hover:text-foreground/80 transition-colors shrink-0">
              <span className="hidden sm:inline">{t('footer.expandHint')}</span>
              <ChevronDown className="h-4 w-4 group-hover:translate-y-0.5 transition-transform" />
            </span>
          </button>
        </div>
      </div>

      {/* Развернутое состояние */}
      <div
        className={cn(
          'container transition-all duration-300 ease-in-out overflow-hidden',
          isExpanded ? 'max-h-[1000px] opacity-100 py-12' : 'max-h-0 opacity-0 py-0'
        )}
      >
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4 mb-10">
          {/* Бренд - кликабельный для сворачивания */}
          <div className="space-y-4">
            <button
              onClick={() => setIsExpanded(false)}
              className="text-left w-full group"
              aria-label={t('footer.collapse')}
            >
              <div className="flex items-center gap-3">
                <img
                  src="/aetheris_logo.svg"
                  alt=""
                  className="h-9 w-9 shrink-0 invert dark:invert-0"
                  aria-hidden
                />
                <div>
                  <h3 className="text-xl font-semibold tracking-tight group-hover:text-primary transition-colors">Aetheris</h3>
                  <Separator className="w-12" />
                </div>
              </div>
            </button>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t('footer.description')}
            </p>
            <div className="flex items-center gap-2 pt-2">
              <Heart className="h-3.5 w-3.5 text-primary fill-primary" />
              <span className="text-xs text-muted-foreground">{t('footer.madeWithLove')}</span>
            </div>
          </div>

          {/* Навигация */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-foreground">{t('footer.navigation')}</h4>
            <nav className="flex flex-col gap-2.5">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.path}
                    onClick={() => navigate(item.path)}
                    className="flex items-center gap-2.5 text-sm text-muted-foreground hover:text-foreground transition-colors group text-left"
                  >
                    <Icon className="h-4 w-4 group-hover:text-primary transition-colors" />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Ресурсы */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-foreground">{t('footer.resources')}</h4>
            <nav className="flex flex-col gap-2.5">
              {resourceItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors text-left"
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Контакты */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-foreground">{t('footer.contacts')}</h4>
            <div className="flex flex-col gap-2.5">
              {contactItems.map((item) => {
                const Icon = item.icon
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    target={item.href.startsWith('http') ? '_blank' : undefined}
                    rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="flex items-center gap-2.5 text-sm text-muted-foreground hover:text-foreground transition-colors group"
                  >
                    <Icon className="h-4 w-4 group-hover:text-primary transition-colors" />
                    <span>{item.label}</span>
                  </a>
                )
              })}
            </div>
          </div>
        </div>

        <Separator className="mb-6" />

        {/* Нижняя часть с кнопкой сворачивания */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            {t('footer.copyright', { year: currentYear })}
          </p>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <span>{t('footer.poweredBy')}</span>
              <span className="font-medium text-foreground">{t('footer.passion')}</span>
            </div>
            <button
              onClick={() => setIsExpanded(false)}
              className={cn(
                'text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5',
                'rounded-md px-2.5 py-1.5 hover:bg-surface-hover border border-transparent hover:border-border'
              )}
              aria-label={t('footer.collapse')}
            >
              <ChevronUp className="h-3.5 w-3.5 rotate-180" />
              <span>{t('footer.collapse')}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
