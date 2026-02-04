import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, ChevronDown, Sparkles, Rocket, Crown } from 'lucide-react'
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
    mainFeatureKeys: ['forum', 'achievements', 'articles', 'stats', 'clans', 'reading'],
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

const FAQ_KEYS = ['changePlan', 'cancel', 'student', 'yearly'] as const

function formatPrice(amount: number, currency: string): string {
  return currency === '$' ? `${currency}${amount}` : `${amount}${currency}`
}

export default function PricingPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('month')
  const [benefitsOpen, setBenefitsOpen] = useState<Record<string, boolean>>({})
  useDocumentTitle(t('pricing.pageTitle'))

  const toggleBenefits = (planId: string) => {
    setBenefitsOpen((prev) => ({ ...prev, [planId]: !prev[planId] }))
  }

  const currency = t('pricing.currency')

  const getPriceDisplay = (planId: PlanId): { price: string; period: string } => {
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
      const total = Math.round(priceMonth * 3 * 0.8)
      return {
        price: formatPrice(total, currency),
        period: t('pricing.billing.periodQuarter'),
      }
    }
    const total = Math.round(priceMonth * 12 * 0.7)
    return {
      price: formatPrice(total, currency),
      period: t('pricing.billing.periodYear'),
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
              className="h-9 min-h-[44px] gap-1.5 px-3 sm:gap-2 sm:px-4"
              aria-label={t('common.back')}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{t('common.back')}</span>
            </Button>
            <Separator orientation="vertical" className="hidden h-5 sm:block" />
            <h1 className="truncate text-base font-semibold text-foreground sm:text-lg">
              {t('pricing.pageTitle')}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <AccountSheet />
          </div>
        </div>
      </header>

      <main className="container px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        {/* Hero */}
        <section className="mx-auto max-w-3xl space-y-4 text-center">
          <Badge variant="secondary" className="text-xs">
            <SplittingText split="words" staggerDelay={0.04} delayUntilInView={false}>
              {t('pricing.chooseYourPath')}
            </SplittingText>
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl md:text-4xl">
            <SplittingText as="span" split="words" staggerDelay={0.05} delayUntilInView={false}>
              {t('pricing.title')}{' '}
            </SplittingText>
            <SplittingText as="span" split="words" staggerDelay={0.05} delayUntilInView={false} className="text-primary">
              {t('pricing.forEveryone')}
            </SplittingText>
          </h2>

          {/* Billing period */}
          <div className="relative flex flex-wrap items-center justify-center gap-2 pt-2">
            <div className="flex gap-2 rounded-xl border border-border/60 bg-muted/20 p-1">
              {billingOptions.map((opt) => (
                <motion.button
                  key={opt.value}
                  type="button"
                  onClick={() => setBillingPeriod(opt.value)}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: 0.15 }}
                  className={cn(
                    'relative z-10 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                    billingPeriod === opt.value
                      ? 'text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {billingPeriod === opt.value && (
                    <motion.span
                      layoutId="billing-pill"
                      className="absolute inset-0 z-0 rounded-lg bg-primary/15"
                      transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                    />
                  )}
                  <span className="relative z-[1]">{opt.label}</span>
                  {opt.discount && (
                    <span className={cn(
                      'relative z-[1] text-xs',
                      billingPeriod === opt.value ? 'text-primary/80' : 'text-muted-foreground'
                    )}>
                      ({opt.discount})
                    </span>
                  )}
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing cards */}
        <section className="mt-8 sm:mt-10 lg:mt-12">
          <div className="grid gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {PLANS.map((plan, idx) => {
              const Icon = plan.icon
              const badge = plan.badgeKey ? t(plan.badgeKey) : null
              const { price, period } = getPriceDisplay(plan.id)
              const isPaid = plan.id !== 'free'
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
                    {badge && (
                      <div className="absolute -top-2.5 left-0 right-0 flex justify-center">
                        <Badge className="bg-primary text-primary-foreground text-xs">
                          {badge}
                        </Badge>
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
                      <div className="flex items-baseline gap-1 overflow-hidden">
                        <AnimatePresence mode="wait">
                          <motion.span
                            key={`${plan.id}-price-${billingPeriod}`}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.3, ease: [0.25, 0.4, 0.25, 1] }}
                            className={cn(
                              'inline-block text-2xl font-bold sm:text-3xl',
                              plan.popular ? 'text-primary' : 'text-foreground'
                            )}
                          >
                            {price}
                            <span className="text-sm font-normal text-muted-foreground">/{period}</span>
                          </motion.span>
                        </AnimatePresence>
                      </div>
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

                      {/* Desktop: benefits always visible */}
                      <div className="relative min-h-[140px] hidden md:block">
                        {isPaid ? (
                          <>
                            <ul className="pointer-events-none select-none space-y-2 blur-md">
                              {plan.mainFeatureKeys.slice(0, 4).map((key) => (
                                <li key={key} className="flex items-start gap-2">
                                  <div className="mt-0.5 h-4 w-4 shrink-0 rounded-full bg-primary/10" />
                                  <span className="text-sm text-foreground/70">
                                    {t(`pricing.plans.${plan.id}.mainFeatures.${key}`)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                            <div className="absolute inset-0 flex items-center justify-center">
                              <Badge variant="secondary" className="text-sm">
                                {t('pricing.featuresInDevelopment')}
                              </Badge>
                            </div>
                          </>
                        ) : (
                          <ul className="space-y-2">
                            {plan.mainFeatureKeys.map((key) => (
                              <li key={key} className="flex items-start gap-2.5">
                                <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10">
                                  <Check className="h-3 w-3 text-primary" />
                                </div>
                                <span className="text-sm text-foreground/90">
                                  {t(`pricing.plans.${plan.id}.mainFeatures.${key}`)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* Mobile: compact expandable benefits */}
                      <div className="md:hidden">
                        <button
                          type="button"
                          onClick={() => toggleBenefits(plan.id)}
                          className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-border/50 bg-muted/30 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          aria-expanded={benefitsOpen[plan.id]}
                        >
                          {t('pricing.subscriptionBenefits')}
                          <ChevronDown
                            className={cn(
                              'h-3.5 w-3.5 transition-transform duration-200',
                              benefitsOpen[plan.id] && 'rotate-180'
                            )}
                          />
                        </button>
                        <AnimatePresence>
                          {benefitsOpen[plan.id] && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2, ease: [0.25, 0.4, 0.25, 1] }}
                              className="overflow-hidden"
                            >
                              <div className="relative min-h-[80px] pt-3">
                                {isPaid ? (
                                  <>
                                    <ul className="pointer-events-none select-none space-y-2 blur-md">
                                      {plan.mainFeatureKeys.slice(0, 4).map((key) => (
                                        <li key={key} className="flex items-start gap-2">
                                          <div className="mt-0.5 h-4 w-4 shrink-0 rounded-full bg-primary/10" />
                                          <span className="text-sm text-foreground/70">
                                            {t(`pricing.plans.${plan.id}.mainFeatures.${key}`)}
                                          </span>
                                        </li>
                                      ))}
                                    </ul>
                                    <div className="absolute inset-0 flex items-center justify-center pt-3">
                                      <Badge variant="secondary" className="text-sm">
                                        {t('pricing.featuresInDevelopment')}
                                      </Badge>
                                    </div>
                                  </>
                                ) : (
                                  <ul className="space-y-2">
                                    {plan.mainFeatureKeys.map((key) => (
                                      <li key={key} className="flex items-start gap-2.5">
                                        <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10">
                                          <Check className="h-3 w-3 text-primary" />
                                        </div>
                                        <span className="text-sm text-foreground/90">
                                          {t(`pricing.plans.${plan.id}.mainFeatures.${key}`)}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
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
                <AccordionTrigger className="min-h-[52px] py-4 text-left text-sm font-medium hover:no-underline sm:text-base [&[data-state=open]]:border-b [&[data-state=open]]:pb-4">
                  {t(`pricing.faq.${key}.question`)}
                </AccordionTrigger>
                <AccordionContent className="pb-4 text-sm text-muted-foreground">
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
