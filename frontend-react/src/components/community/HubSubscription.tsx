import { useTranslation } from '@/hooks/useTranslation'
import { Sparkle, ArrowRight } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { Link } from 'react-router'
import { useAuthStore } from '@/stores/authStore'

export function HubSubscription() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  
  if (!user) return null

  // Check if subscribed, logic is currently placeholder
  const isSubscribed = false

  return (
    <section 
      className={cn(
        "flex flex-col justify-between h-full rounded-[var(--radius-lg)] border border-primary/20 bg-primary/5 p-4 transition-colors hover:bg-primary/10",
        "relative overflow-hidden group"
      )}
      aria-label="Subscription"
    >
      <div className="absolute -right-4 -top-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <Sparkle size={80} weight="duotone" className="text-primary" />
      </div>

      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-md)] bg-primary/20 text-primary">
            <Sparkle weight="fill" className="h-4 w-4" aria-hidden />
          </div>
          <h3 className="text-sm font-bold text-foreground">
            {t('communityHub.widgets.subscription.title', { defaultValue: 'Premium' })}
          </h3>
        </div>
        <p className="text-xs text-muted-foreground mt-2 max-w-[90%]">
          {isSubscribed 
            ? t('communityHub.widgets.subscription.active', { defaultValue: 'You are a premium member.' })
            : t('communityHub.widgets.subscription.promo', { defaultValue: 'Unlock exclusive features and support the platform.' })}
        </p>
      </div>

      {!isSubscribed && (
        <Link
          to="/settings/subscription"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-[var(--radius-sm)] w-fit relative z-10"
        >
          {t('common.subscribe', { defaultValue: 'Subscribe' })}
          <ArrowRight size={14} />
        </Link>
      )}
    </section>
  )
}
