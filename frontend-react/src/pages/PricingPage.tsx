import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { Sparkle, Rocket, Check, CircleNotch, WarningCircle } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { SplittingText } from '@/components/SplittingText'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { cn } from '@/lib/utils'
import { motion, AnimatePresence } from 'motion/react'
import { PillsGroup } from '@/components/ui/pills-group'
import { useAuthStore } from '@/stores/authStore'
import { useSubscription } from '@/hooks/useSubscription'
import { createPayment } from '@/api/subscription'
import { useSubscriptionStore } from '@/stores/subscriptionStore'
import { toast } from 'sonner'
import { useAdminRole } from '@/hooks/useAdminRole'
import type { BillingPeriod } from '@/types/subscription'

type PlanId = 'free' | 'voyager'

const PLANS: Array<{
  id: PlanId
  icon: typeof Sparkle
  mainFeatureKeys: string[]
  popular?: boolean
  badgeKey?: string
}> = [
  {
    id: 'free',
    icon: Sparkle,
    mainFeatureKeys: [
      'forum',
      'achievements',
      'articlesCreate',
      'stats',
    ],
  },
  {
    id: 'voyager',
    icon: Rocket,
    mainFeatureKeys: [
      'allFree',
      'analytics',
      'exclusive',
      'early',
    ],
    popular: true,
    badgeKey: 'pricing.plans.voyager.badge',
  },
]

const FAQ_KEYS = ['changePlan', 'cancel', 'yearly'] as const

function formatPrice(amount: number, currency: string): string {
  return currency === '$' ? `${currency}${amount}` : `${amount}${currency}`
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export default function PricingPage() {
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const [searchParams, setSearchParams] = useSearchParams()
  const { t } = useTranslation()
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('year')
  const [purchasing, setPurchasing] = useState(false)
  const [awaitingPayment, setAwaitingPayment] = useState(false)
  useDocumentTitle(t('pricing.pageTitle'))

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const { isVoyager, subscription, fetchSubscription } = useSubscription()
  
  // Проверяем роль администратора только если пользователь авторизован
  const { isAdmin } = useAdminRole()

  // Если пользователь не авторизован, перенаправляем на страницу авторизации
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] text-center">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-6">
            <WarningCircle size={32} className="text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground mb-2">
            {t('common.pageInDevelopment')}
          </h1>
          <p className="text-lg text-muted-foreground mb-4">
            {t('common.inDevelopment')}
          </p>
          <p className="text-muted-foreground mb-6 max-w-md">
            {t('common.developmentDescription')}
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={() => navigate('/auth?redirect=' + encodeURIComponent('/pricing'))}
              className="min-h-[44px] px-6"
            >
              {t('auth.signIn')}
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/community')}
              className="min-h-[44px] px-6"
            >
              {t('common.goToCommunity')}
            </Button>
          </div>
        </main>
      </div>
    )
  }

  // Если пользователь не администратор, показываем уведомление о разработке
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] text-center">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-6">
            <WarningCircle size={32} className="text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground mb-2">
            {t('common.pageInDevelopment')}
          </h1>
          <p className="text-lg text-muted-foreground mb-4">
            {t('common.inDevelopment')}
          </p>
          <p className="text-muted-foreground mb-6 max-w-md">
            {t('common.developmentDescription')}
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={() => navigate('/community')}
              className="min-h-[44px] px-6"
            >
              {t('common.goToCommunity')}
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate(-1)}
              className="min-h-[44px] px-6"
            >
              {t('common.back')}
            </Button>
          </div>
        </main>
      </div>
    )
  }

  const currency = t('pricing.currency')

  // --- Handle return from YooKassa ---
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const paymentStatus = searchParams.get('payment_status')
  const paymentId = searchParams.get('payment_id')

  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current)
      pollingRef.current = null
    }
  }, [])

  useEffect(() => {
    if (paymentStatus === 'pending' && paymentId) {
      setAwaitingPayment(true)
      let pollCount = 0
      // Poll every 3 seconds to check if payment succeeded
      // Uses verify_payment fallback to check YooKassa API directly
      // if the webhook hasn't arrived yet
      pollingRef.current = setInterval(async () => {
        pollCount++
        // On every 3rd poll (every ~9 seconds), use fallback verification
        const shouldVerify = pollCount % 3 === 0
        await fetchSubscription(shouldVerify ? paymentId : undefined)
        const sub = useSubscriptionStore.getState().subscription
        if (sub && sub.status === 'active') {
          stopPolling()
          setAwaitingPayment(false)
          // Clean URL params
          setSearchParams({}, { replace: true })
          toast.success(t('pricing.paymentSuccess'))
        }
      }, 3000)

      // Stop polling after 2 minutes
      const timeout = setTimeout(() => {
        stopPolling()
        setAwaitingPayment(false)
      }, 120_000)

      return () => {
        stopPolling()
        clearTimeout(timeout)
      }
    }
  }, [paymentStatus, paymentId, fetchSubscription, stopPolling, setSearchParams, t])

  // --- Price calculations ---
  const getDiscountForPlan = (planId: PlanId): string | null => {
    if (planId === 'free') return null
    if (billingPeriod === 'quarter') return t('pricing.billing.discountQuarter')
    if (billingPeriod === 'year') return t('pricing.billing.discountYear')
    return null
  }

  const getPriceDisplay = (
    planId: PlanId
  ): { price: string; period: string; originalPrice?: string } => {
    if (planId === 'free') {
      return { price: formatPrice(0, currency), period: t('pricing.plans.free.period') }
    }
    const priceMonth = parseInt(t(`pricing.plans.${planId}.priceMonth`), 10) || 0
    if (billingPeriod === 'month') {
      return {
        price: formatPrice(priceMonth, currency),
        period: t('pricing.billing.periodMonth'),
      }
    }
    if (billingPeriod === 'quarter') {
      const original = priceMonth * 3
      const total = Math.round(original * 0.8)
      return {
        price: formatPrice(total, currency),
        period: t('pricing.billing.periodQuarter'),
        originalPrice: formatPrice(original, currency),
      }
    }
    const original = priceMonth * 12
    const total = Math.round(original * 0.7)
    return {
      price: formatPrice(total, currency),
      period: t('pricing.billing.periodYear'),
      originalPrice: formatPrice(original, currency),
    }
  }

  const priceMonth = parseInt(t('pricing.plans.voyager.priceMonth'), 10) || 0
  const savedYearAmount =
    priceMonth > 0 ? formatPrice(Math.round(priceMonth * 12 * 0.3), currency) : null
  const savedQuarterAmount =
    priceMonth > 0 ? formatPrice(Math.round(priceMonth * 3 * 0.2), currency) : null

  const billingOptions: Array<{
    value: BillingPeriod
    label: string
    discount?: string
    saveSuffix?: string
  }> = [
    { value: 'month', label: t('pricing.billing.periodMonth') },
    {
      value: 'quarter',
      label: t('pricing.billing.periodQuarter'),
      discount: t('pricing.billing.discountQuarter'),
      saveSuffix:
        savedQuarterAmount != null
          ? t('pricing.billing.saveQuarter', { amount: savedQuarterAmount })
          : undefined,
    },
    {
      value: 'year',
      label: t('pricing.billing.periodYear'),
      discount: t('pricing.billing.discountYear'),
      saveSuffix:
        savedYearAmount != null
          ? t('pricing.billing.saveYear', { amount: savedYearAmount })
          : undefined,
    },
  ]

  // --- CTA handler ---
  const handleCta = async (planId: PlanId) => {
    if (planId === 'free') {
      navigate('/forum')
      return
    }

    // Must be authenticated to purchase
    if (!isAuthenticated) {
      navigate(`/auth?redirect=${encodeURIComponent('/pricing')}`)
      return
    }

    // Already subscribed
    if (isVoyager) {
      navigate(`${communityBase}/settings/billing`)
      return
    }

    // Create payment
    setPurchasing(true)
    try {
      const returnUrl = `${window.location.origin}/pricing`
      const result = await createPayment('voyager', billingPeriod, returnUrl)
      // Redirect to YooKassa payment page
      window.location.href = result.confirmation_url
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Payment error'
      toast.error(message || t('pricing.paymentError'))
      setPurchasing(false)
    }
  }

  // --- CTA label ---
  const getCtaLabel = (planId: PlanId): string => {
    if (planId === 'free') return t('pricing.plans.free.cta')
    if (isVoyager) return t('pricing.currentPlan')
    if (purchasing) return t('pricing.processing')
    return t('pricing.plans.voyager.cta')
  }

  return (
    <div className="min-h-full bg-background">
      <main className="container mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <div className="space-y-8 sm:space-y-10 lg:space-y-12 pb-20 sm:pb-24 lg:pb-12">
          {/* Payment awaiting banner */}
          {awaitingPayment && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mx-auto flex max-w-xl items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4 sm:p-5"
              role="status"
              aria-live="polite"
            >
              <CircleNotch size={20} className="shrink-0 animate-spin text-primary" aria-hidden />
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">{t('pricing.awaitingPayment')}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{t('pricing.awaitingPaymentDescription')}</p>
              </div>
            </motion.div>
          )}

          {/* Hero + pricing cards: tighter internal spacing between pills and grid */}
          <div className="space-y-6 sm:space-y-7">
            <section
              className="mx-auto max-w-3xl text-center space-y-4 sm:space-y-5"
              aria-labelledby="pricing-hero-heading"
            >
              <h2
                id="pricing-hero-heading"
                className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl md:text-4xl"
              >
                <SplittingText as="span" split="words" staggerDelay={0.05} delayUntilInView={false}>
                  {t('pricing.heroHeading')}
                </SplittingText>
              </h2>
              <PillsGroup
                layoutId="billing-pill"
                value={billingPeriod}
                onChange={setBillingPeriod}
                unselectedVariant="card"
                options={billingOptions.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                  suffix:
                    opt.discount || opt.saveSuffix
                      ? [opt.discount && `(${opt.discount})`, opt.saveSuffix].filter(Boolean).join(' · ')
                      : undefined,
                }))}
              />
            </section>

            <section id="plans" className="scroll-mt-6" aria-labelledby="pricing-plans-heading">
              <h2 id="pricing-plans-heading" className="sr-only">
                {t('pricing.title')}
              </h2>
              <div className="mx-auto grid max-w-4xl gap-4 sm:gap-6 md:grid-cols-2 lg:gap-8">
            {PLANS.map((plan, idx) => {
              const badge = plan.badgeKey ? t(plan.badgeKey) : null
              const { price, period, originalPrice } = getPriceDisplay(plan.id)
              const cardDiscount = getDiscountForPlan(plan.id)
              const isCurrentPlan = plan.id === 'voyager' && isVoyager
              const isFreeCurrent = plan.id === 'free' && !isVoyager
              return (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: idx * 0.08,
                    ease: [0.25, 0.4, 0.25, 1],
                  }}
                >
                  <Card
                    className={cn(
                      'border-0 shadow-none bg-surface-subtle group/card relative flex h-full flex-col transition-all duration-300',
                      plan.popular
                        ? 'hover:bg-primary/5 hover:scale-[1.02]'
                        : 'hover:bg-surface-hover hover:scale-[1.02]'
                    )}
                  >
                    {(badge || cardDiscount) && (
                      <motion.div
                        layout
                        className="absolute -top-2.5 left-0 right-0 flex flex-wrap justify-center items-center gap-1.5"
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      >
                        {badge && (
                          <motion.div
                            layout="position"
                            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                            className="shrink-0"
                          >
                            <Badge className="flex h-7 items-center justify-center bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                              {badge}
                            </Badge>
                          </motion.div>
                        )}
                        {cardDiscount && (
                          <motion.div
                            layout="position"
                            key={`${plan.id}-discount-${billingPeriod}`}
                            initial={{ opacity: 0, scale: 0.5, rotate: -8 }}
                            animate={{ opacity: 1, scale: 1, rotate: 0 }}
                            transition={{
                              type: 'spring',
                              stiffness: 500,
                              damping: 18,
                              delay: 0.12 + idx * 0.045,
                            }}
                            className="shrink-0 origin-center"
                          >
                            <Badge
                              variant="secondary"
                              className="flex h-7 items-center justify-center px-2.5 py-1.5 text-xs font-semibold"
                            >
                              {cardDiscount}
                            </Badge>
                          </motion.div>
                        )}
                      </motion.div>
                    )}
                    <CardHeader className="space-y-3 pb-3 pt-5 sm:pt-6 sm:pb-4">
                      <div>
                        <CardTitle className="text-lg font-bold sm:text-xl">
                          <SplittingText
                            as="span"
                            split="words"
                            staggerDelay={0.05}
                            delayUntilInView={true}
                          >
                            {t(`pricing.plans.${plan.id}.name`)}
                          </SplittingText>
                        </CardTitle>
                        <CardDescription className="mt-0.5 text-sm">
                          {t(`pricing.plans.${plan.id}.description`)}
                        </CardDescription>
                      </div>
                      {plan.id === 'free' ? (
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 overflow-hidden">
                          <span
                            className={cn(
                              'text-2xl font-bold sm:text-3xl',
                              plan.popular ? 'text-primary' : 'text-foreground'
                            )}
                          >
                            {price}
                            <span className="text-sm font-normal text-muted-foreground">
                              /{period}
                            </span>
                          </span>
                        </div>
                      ) : (
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={`${plan.id}-price-${billingPeriod}`}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{
                              duration: 0.3,
                              ease: [0.25, 0.4, 0.25, 1],
                              delay: idx * 0.045,
                            }}
                            className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 overflow-hidden"
                          >
                            {originalPrice && (
                              <span className="text-base font-medium text-muted-foreground line-through sm:text-lg">
                                {originalPrice}
                              </span>
                            )}
                            <span
                              className={cn(
                                'text-2xl font-bold sm:text-3xl',
                                plan.popular ? 'text-primary' : 'text-foreground'
                              )}
                            >
                              {price}
                              <span className="text-sm font-normal text-muted-foreground">
                                /{period}
                              </span>
                            </span>
                          </motion.div>
                        </AnimatePresence>
                      )}
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col pt-0">
                      {plan.id === 'voyager' && isCurrentPlan && subscription && !awaitingPayment ? (
                        <div className="space-y-3 mb-4 sm:mb-5">
                          <p className="text-sm text-muted-foreground">
                            {t('pricing.statusCard.expiresOn', {
                              date: formatDate(subscription.current_period_end),
                            })}
                          </p>
                          {subscription.cancel_at_period_end && (
                            <p className="text-sm text-muted-foreground">
                              {t('pricing.statusCard.willNotRenewExplanation', {
                                date: formatDate(subscription.current_period_end),
                              })}
                            </p>
                          )}
                          <Button
                            size="lg"
                            className="mb-4 h-11 w-full min-h-[44px] sm:mb-5 sm:h-12 bg-primary/10 text-primary hover:bg-primary/15"
                            disabled
                            aria-label={t('pricing.currentPlan')}
                          >
                            {t('pricing.currentPlan')}
                          </Button>
                        </div>
                      ) : isFreeCurrent ? (
                        <div className="space-y-3 mb-4 sm:mb-5">
                          <Button
                            size="lg"
                            className="mb-4 h-11 w-full min-h-[44px] sm:mb-5 sm:h-12 bg-primary/10 text-primary hover:bg-primary/15"
                            disabled
                            aria-label={t('pricing.currentPlan')}
                          >
                            {t('pricing.currentPlan')}
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="lg"
                          className={cn(
                            'mb-4 h-11 w-full min-h-[44px] sm:mb-5 sm:h-12 transition-all duration-200 hover:scale-[1.02] hover:shadow-lg active:scale-[0.98]',
                            plan.popular && !isCurrentPlan &&
                              'bg-primary hover:bg-primary/90 hover:shadow-primary/30',
                            isCurrentPlan && 'bg-primary/10 text-primary hover:bg-primary/15'
                          )}
                          onClick={() => handleCta(plan.id)}
                          disabled={purchasing || awaitingPayment || isCurrentPlan}
                        >
                          {purchasing && plan.id === 'voyager' ? (
                            <>
                              <CircleNotch size={16} className="mr-2 animate-spin" />
                              {t('pricing.processing')}
                            </>
                          ) : isCurrentPlan ? (
                            <>
                              <Check className="mr-2 h-4 w-4" />
                              {t('pricing.currentPlan')}
                            </>
                          ) : (
                            getCtaLabel(plan.id)
                          )}
                        </Button>
                      )}
                      <Separator className="mt-2 mb-3" />

                      {/* Features list */}
                      <div className="relative flex flex-1 flex-col">
                        <ul className="space-y-2">
                          {plan.mainFeatureKeys.map((key) => (
                            <li key={key} className="flex items-center gap-3">
                              <span
                                className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70"
                                aria-hidden
                              />
                              <span className="text-sm text-foreground/90">
                                {t(`pricing.plans.${plan.id}.mainFeatures.${key}`)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
              </div>
            </section>
          </div>

          {/* FAQ */}
          <section className="space-y-4 sm:space-y-5" aria-labelledby="pricing-faq-heading">
            <h2 id="pricing-faq-heading" className="text-center text-lg font-bold tracking-tight text-foreground sm:text-xl md:text-2xl">
              <SplittingText as="span" split="words" staggerDelay={0.04} delayUntilInView={true}>
                {t('pricing.faq.title')}
              </SplittingText>
            </h2>
            <Accordion type="single" collapsible className="mx-auto max-w-2xl space-y-2">
              {FAQ_KEYS.map((key) => (
                <AccordionItem
                  key={key}
                  value={key}
                  className="rounded-[var(--radius-lg)] border border-border/50 px-4"
                >
                  <AccordionTrigger className="hover:no-underline [&[data-state=open]]:border-b [&[data-state=open]]:border-border/60 [&[data-state=open]]:pb-3">
                    {t(`pricing.faq.${key}.question`)}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                    {t(`pricing.faq.${key}.answer`)}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        </div>
      </main>
    </div>
  )
}
