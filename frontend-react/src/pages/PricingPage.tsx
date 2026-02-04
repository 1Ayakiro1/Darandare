import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, Sparkles, Rocket, Crown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from '@/components/ThemeToggle'
import { AccountSheet } from '@/components/AccountSheet'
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

type PlanId = 'free' | 'voyager' | 'architect'
type BillingPeriod = 'month' | 'quarter' | 'year'

const PLANS: Array<{
  id: PlanId
  icon: typeof Sparkles
  mainFeatureKeys: string[]
  popular?: boolean
  badgeKey?: string
}> = [
  {
    id: 'free',
    icon: Sparkles,
    mainFeatureKeys: ['forum', 'achievements', 'articlesCreate', 'stats', 'clans', 'reading'],
  },
  {
    id: 'voyager',
    icon: Rocket,
    mainFeatureKeys: ['allFree', 'unlimited', 'analytics', 'support', 'exclusive', 'early', 'monetization', 'themes'],
    popular: true,
    badgeKey: 'pricing.plans.voyager.badge',
  },
  {
    id: 'architect',
    icon: Crown,
    mainFeatureKeys: ['allVoyager', 'privateClans', 'advanced', 'manager', 'events', 'api', 'badges', 'whitelabel'],
    badgeKey: 'pricing.plans.architect.badge',
  },
]

const FAQ_KEYS = ['changePlan', 'cancel', 'yearly'] as const

function formatPrice(amount: number, currency: string): string {
  return currency === '$' ? `${currency}${amount}` : `${amount}${currency}`
}

export default function PricingPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('month')
  useDocumentTitle(t('pricing.pageTitle'))

  const currency = t('pricing.currency')

  const getDiscountForPlan = (planId: PlanId): string | null => {
    if (planId === 'free') return null
    if (billingPeriod === 'quarter') return t('pricing.billing.discountQuarter')
    if (billingPeriod === 'year') return t('pricing.billing.discountYear')
    return null
  }

  const getPriceDisplay = (planId: PlanId): { price: string; period: string; originalPrice?: string } => {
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

  const billingOptions: Array<{ value: BillingPeriod; label: string; discount?: string }> = [
    { value: 'month', label: t('pricing.billing.periodMonth') },
    { value: 'quarter', label: t('pricing.billing.periodQuarter'), discount: t('pricing.billing.discountQuarter') },
    { value: 'year', label: t('pricing.billing.periodYear'), discount: t('pricing.billing.discountYear') },
  ]

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all duration-500 ease-out">
        <div className="container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(-1)}
              className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3"
              aria-label={t('common.back')}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{t('common.back')}</span>
            </Button>
            <Separator orientation="vertical" className="hidden h-5 sm:block" />
            <h1 className="truncate text-base font-semibold text-foreground">
              {t('pricing.pageTitle')}
            </h1>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <ThemeToggle />
            <AccountSheet />
          </div>
        </div>
      </header>

      <main className="container px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        {/* Hero */}
        <section className="mx-auto max-w-3xl space-y-4 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl md:text-4xl">
            <SplittingText as="span" split="words" staggerDelay={0.05} delayUntilInView={false}>
              {t('pricing.title')}{' '}
            </SplittingText>
            <SplittingText as="span" split="words" staggerDelay={0.05} delayUntilInView={false} className="text-primary">
              {t('pricing.forEveryone')}
            </SplittingText>
          </h2>

          {/* Billing period — Achievements-style pills with animated indicator */}
          <div className="relative -mx-2 mb-6 flex justify-center gap-2 overflow-x-auto px-2 pb-1 scrollbar-hide sm:mx-0 sm:mb-8 sm:flex-wrap sm:px-0 pt-2">
            {billingOptions.map((opt) => (
              <motion.button
                key={opt.value}
                type="button"
                onClick={() => setBillingPeriod(opt.value)}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                className={cn(
                  'relative shrink-0 rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-medium min-h-[40px] transition-colors duration-200',
                  billingPeriod === opt.value
                    ? 'z-10 text-primary-foreground'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                )}
              >
                {billingPeriod === opt.value && (
                  <motion.span
                    layoutId="billing-pill"
                    className="absolute inset-0 z-0 rounded-[var(--radius-md)] bg-primary"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    aria-hidden
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {opt.label}
                  {opt.discount && (
                    <span className={cn(
                      'text-xs',
                      billingPeriod === opt.value ? 'opacity-90' : 'opacity-70'
                    )}>
                      ({opt.discount})
                    </span>
                  )}
                </span>
              </motion.button>
            ))}
          </div>
        </section>

        {/* Pricing cards */}
        <section className="mt-8 sm:mt-10 lg:mt-12">
          <div className="grid gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {PLANS.map((plan, idx) => {
              const Icon = plan.icon
              const badge = plan.badgeKey ? t(plan.badgeKey) : null
              const { price, period, originalPrice } = getPriceDisplay(plan.id)
              const isPaid = plan.id !== 'free'
              const cardDiscount = getDiscountForPlan(plan.id)
              return (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.08, ease: [0.25, 0.4, 0.25, 1] }}
                >
                  <Card
                    className={cn(
                      'group/card relative flex h-full flex-col border-2 transition-all duration-300',
                      plan.popular
                        ? 'border-primary/50 shadow-lg shadow-primary/5 lg:scale-[1.02] hover:border-primary/70 hover:shadow-xl hover:shadow-primary/10 hover:bg-primary/5 hover:scale-[1.03]'
                        : 'border-border/40 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10 hover:bg-muted/25 hover:scale-[1.02]'
                    )}
                  >
                    {(badge || cardDiscount) && (
                      <div className="absolute -top-2.5 left-0 right-0 flex flex-wrap justify-center gap-1.5">
                        {badge && (
                          <Badge className="bg-primary text-primary-foreground text-xs">
                            {badge}
                          </Badge>
                        )}
                        {cardDiscount && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.25, ease: [0.25, 0.4, 0.25, 1] }}
                          >
                            <Badge variant="secondary" className="text-xs">
                              {cardDiscount}
                            </Badge>
                          </motion.div>
                        )}
                      </div>
                    )}
                    <CardHeader className="space-y-3 pb-3 pt-5 sm:pt-6 sm:pb-4">
                      <div
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg sm:h-11 sm:w-11',
                          plan.popular ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
                        )}
                      >
                        <Icon className="h-5 w-5 sm:h-5 sm:w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-lg font-bold sm:text-xl">
                          <SplittingText
                            as="span"
                            split="chars"
                            staggerDelay={0.04}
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
                            <span className="text-sm font-normal text-muted-foreground">/{period}</span>
                          </span>
                        </div>
                      ) : (
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={`${plan.id}-price-${billingPeriod}`}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.3, ease: [0.25, 0.4, 0.25, 1] }}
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
                              <span className="text-sm font-normal text-muted-foreground">/{period}</span>
                            </span>
                          </motion.div>
                        </AnimatePresence>
                      )}
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col pt-0">
                      <Button
                        size="lg"
                        className={cn(
                          'mb-4 h-11 w-full min-h-[44px] sm:mb-5 sm:h-12 transition-all duration-200 hover:scale-[1.02] hover:shadow-lg active:scale-[0.98]',
                          plan.popular && 'bg-primary hover:bg-primary/90 hover:shadow-primary/30'
                        )}
                        onClick={() => navigate('/auth')}
                      >
                        {t(`pricing.plans.${plan.id}.cta`)}
                      </Button>
                      <Separator className="mb-4" />

                      {/* Benefits — desktop: always visible; mobile: always visible (no expand) */}
                      <div className={cn(
                        'relative flex flex-1 flex-col',
                        isPaid ? 'min-h-[100px]' : ''
                      )}>
                        {isPaid ? (
                          <div className="flex min-h-[80px] flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-border/50 bg-muted/10 px-4 py-4 md:min-h-[140px]">
                            <p className="text-center text-sm font-medium text-muted-foreground">
                              {t('pricing.featuresInDevelopment')}
                            </p>
                          </div>
                        ) : (
                          <ul className="space-y-2">
                            {plan.mainFeatureKeys.map((key) => (
                              <li key={key} className="flex items-center gap-2">
                                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-primary/40 bg-primary/5">
                                  <Check className="h-2.5 w-2.5 text-primary" strokeWidth={3} />
                                </span>
                                <span className="text-sm text-foreground/90">
                                  {t(`pricing.plans.${plan.id}.mainFeatures.${key}`)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        </section>

        {/* FAQ */}
        <section className="mt-10 space-y-4 sm:mt-12 lg:mt-14">
          <h2 className="text-center text-lg font-bold tracking-tight text-foreground sm:text-xl md:text-2xl">
            <SplittingText as="span" split="words" staggerDelay={0.04} delayUntilInView={true}>
              {t('pricing.faq.title')}
            </SplittingText>
          </h2>
          <Accordion type="single" collapsible className="mx-auto max-w-2xl space-y-2">
            {FAQ_KEYS.map((key) => (
              <AccordionItem
                key={key}
                value={key}
                className="rounded-xl border border-border/40 px-4"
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

      </main>
    </div>
  )
}
