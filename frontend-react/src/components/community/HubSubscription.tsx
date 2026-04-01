import { useTranslation } from '@/hooks/useTranslation'
import { Sparkle, ArrowRight, CheckCircle } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { Link } from 'react-router'
import { useAuthStore } from '@/stores/authStore'
import { useSubscription } from '@/hooks/useSubscription'

export function HubSubscription() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const { isVoyager } = useSubscription()
  
  if (!user) return null

  return (
    <section 
      className={cn(
        "flex flex-col justify-between h-full rounded-[var(--radius-lg)] border p-4 transition-all duration-300",
        isVoyager 
          ? "border-primary/40 bg-primary/10 shadow-[0_0_20px_-12px_rgba(var(--primary-rgb),0.3)]" 
          : "border-primary/20 bg-primary/5 hover:bg-primary/10",
        "relative overflow-hidden group"
      )}
      aria-label="Subscription"
    >
      <div className={cn(
        "absolute -right-4 -top-4 transition-all duration-500",
        isVoyager ? "opacity-20 scale-110 rotate-12" : "opacity-10 group-hover:opacity-20"
      )}>
        <Sparkle size={80} weight="duotone" className="text-primary" />
      </div>

      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-2">
          <div className={cn(
            "flex h-7 w-7 items-center justify-center rounded-[var(--radius-md)] text-primary",
            isVoyager ? "bg-primary/30" : "bg-primary/20"
          )}>
            {isVoyager ? (
              <CheckCircle weight="fill" className="h-4 w-4" />
            ) : (
              <Sparkle weight="fill" className="h-4 w-4" />
            )}
          </div>
          <h3 className="text-sm font-bold text-foreground">
            {t('communityHub.widgets.subscription.title', { defaultValue: 'Premium' })}
          </h3>
        </div>
        <p className="text-xs text-muted-foreground mt-2 max-w-[90%] leading-relaxed">
          {isVoyager 
            ? t('communityHub.widgets.subscription.active', { defaultValue: 'Ваша подписка активна. Спасибо за поддержку!' })
            : t('communityHub.widgets.subscription.promo', { defaultValue: 'Unlock exclusive features and support the platform.' })}
        </p>
      </div>

      {isVoyager ? (
        <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
          <Sparkle weight="fill" size={14} className="animate-pulse" />
          Voyager Member
        </div>
      ) : (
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
