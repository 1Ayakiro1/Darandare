import { useNavigate, useLocation } from 'react-router-dom'
import { Github, Twitter, Mail, Heart, Code2, MessageSquare, UsersRound, GraduationCap, Send, MessageCircle } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import { useTranslation } from '@/hooks/useTranslation'

export function SiteFooter() {
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation()
  const currentYear = new Date().getFullYear()

  if (location.pathname === '/auth') return null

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
    <footer className="w-full border-t border-border/30 bg-background">
      <div className="container px-4 sm:px-6 py-12">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4 mb-10">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/aetheris_logo.svg"
                alt=""
                className="h-9 w-9 shrink-0 invert dark:invert-0"
                aria-hidden
              />
              <div>
                <h3 className="text-xl font-semibold tracking-tight">Aetheris</h3>
                <Separator className="w-12" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t('footer.description')}
            </p>
            <div className="flex items-center gap-2 pt-2">
              <Heart className="h-3.5 w-3.5 text-primary fill-primary" />
              <span className="text-xs text-muted-foreground">{t('footer.madeWithLove')}</span>
            </div>
          </div>

          {/* Navigation */}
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

          {/* Resources */}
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

          {/* Contacts */}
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

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            {t('footer.copyright', { year: currentYear })}
          </p>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <span>{t('footer.poweredBy')}</span>
            <span className="font-medium text-foreground">{t('footer.passion')}</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
