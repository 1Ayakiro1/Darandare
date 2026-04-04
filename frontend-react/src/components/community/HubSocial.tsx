import { useTranslation } from '@/hooks/useTranslation'
import { DiscordLogo, TwitterLogo, GithubLogo, TelegramLogo } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'

export function HubSocial() {
  const { t } = useTranslation()

  const socials = [
    { id: 'telegram', icon: TelegramLogo, url: 'https://t.me/Darandare', label: 'Telegram' },
    { id: 'discord', icon: DiscordLogo, url: 'https://discord.gg/aetheris', label: 'Discord' },
    { id: 'twitter', icon: TwitterLogo, url: 'https://twitter.com/aetheris', label: 'Twitter' },
    { id: 'github', icon: GithubLogo, url: 'https://github.com/aetheris', label: 'GitHub' },
  ]

  return (
    <section 
      className={cn(
        "flex flex-col h-full rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle p-4 transition-all duration-200",
        "hover:border-primary/50 hover:bg-surface-hover/40 relative overflow-hidden shadow-sm"
      )}
      aria-label="Social Media"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground leading-tight">
          {t('communityHub.widgets.social.title', { defaultValue: 'Join our community' })}
        </h3>
      </div>

      <div className="flex-1 flex items-center justify-start gap-3 flex-wrap">
        {socials.map((social) => (
          <a
            key={social.id}
            href={social.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-full)] bg-background border border-border/50 text-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            aria-label={social.label}
          >
            <social.icon weight="fill" className="h-5 w-5" />
          </a>
        ))}
      </div>
    </section>
  )
}
