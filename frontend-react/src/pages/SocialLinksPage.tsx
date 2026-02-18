import { MessageCircle, Send } from 'lucide-react'
import { useTranslation } from '@/hooks/useTranslation'
import { communityLinks } from '@/lib/community-links'
import { cn } from '@/lib/utils'

const iconByKey: Record<string, typeof MessageCircle> = {
  discord: MessageCircle,
  telegram: Send,
}

export default function SocialLinksPage() {
  const { t } = useTranslation()

  return (
    <div className="min-h-screen bg-background">
      <main id="main" className="container max-w-2xl mx-auto space-y-6 px-4 sm:px-6 py-6 sm:py-8">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t('header.socialNetworks')}</h1>
          <p className="text-sm text-muted-foreground">{t('header.socialNetworksDescription')}</p>
        </div>
        <div className="flex flex-wrap gap-4">
          {communityLinks.map((link) => {
            const Icon = iconByKey[link.key] ?? MessageCircle
            return (
              <a
                key={link.key}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  'flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border border-border p-6 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                )}
              >
                <Icon className="h-8 w-8 shrink-0" aria-hidden />
                <span className="text-sm font-medium">{t(`header.${link.key}`)}</span>
              </a>
            )
          })}
        </div>
      </main>
    </div>
  )
}
