import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, Sparkles, Rocket, Crown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from '@/components/ThemeToggle'
import { AccountSheet } from '@/components/AccountSheet'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { cn } from '@/lib/utils'
import { motion } from 'motion/react'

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
  useDocumentTitle(t('pricing.pageTitle'))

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

      <main className="container px-4 pb-12 pt-6 sm:px-6 sm:pb-16 sm:pt-8 md:px-6 lg:px-8 lg:pb-20 lg:pt-10">
        {/* Hero */}
        <section className="mx-auto max-w-3xl space-y-4 text-center">
          <Badge variant="secondary" className="text-xs">
            {t('pricing.chooseYourPath')}
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl md:text-4xl">
            {t('pricing.title')}{' '}
            <span className="text-primary">{t('pricing.forEveryone')}</span>
          </h2>
          <p className="text-sm text-muted-foreground sm:text-base">
            {t('pricing.subtitle')}
          </p>

          {/* Billing period — компактные кнопки */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {billingOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setBillingPeriod(opt.value)}
                className={cn(
                  'inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                  billingPeriod === opt.value
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border/60 bg-muted/30 text-muted-foreground hover:border-border hover:bg-muted/50 hover:text-foreground'
                )}
              >
                <span>{opt.label}</span>
                {opt.discount && (
                  <span className="text-xs text-muted-foreground">({opt.discount})</span>
                )}
              </button>
            ))}
          </div>
        </section>

        {/* Pricing cards */}
        <section className="mt-10 sm:mt-14 lg:mt-16">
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
                      'relative flex h-full flex-col border-2 transition-shadow',
                      plan.popular
                        ? 'border-primary/50 shadow-lg shadow-primary/5 lg:scale-[1.02]'
                        : 'border-border/40'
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
                          {t(`pricing.plans.${plan.id}.name`)}
                        </CardTitle>
                        <CardDescription className="mt-0.5 text-sm">
                          {t(`pricing.plans.${plan.id}.description`)}
                        </CardDescription>
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span
                          className={cn(
                            'text-2xl font-bold sm:text-3xl',
                            plan.popular ? 'text-primary' : 'text-foreground'
                          )}
                        >
                          {price}
                        </span>
                        <span className="text-sm text-muted-foreground">/{period}</span>
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col pt-0">
                      <Button
                        size="lg"
                        className={cn(
                          'mb-4 h-11 w-full min-h-[44px] sm:mb-5 sm:h-12',
                          plan.popular && 'bg-primary hover:bg-primary/90'
                        )}
                        onClick={() => navigate('/auth')}
                      >
                        {t(`pricing.plans.${plan.id}.cta`)}
                      </Button>
                      <Separator className="mb-4" />
                      <div className="relative min-h-[140px]">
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
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        </section>

        {/* FAQ */}
        <section className="mt-12 space-y-4 sm:mt-16 sm:space-y-6">
          <h2 className="text-center text-lg font-bold tracking-tight text-foreground sm:text-xl md:text-2xl">
            {t('pricing.faq.title')}
          </h2>
          <Accordion
            type="single"
            collapsible
            className="mx-auto max-w-2xl space-y-2 px-0 sm:px-4"
          >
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

        {/* CTA */}
        <section className="mt-12 rounded-2xl border border-border/40 bg-muted/10 px-4 py-8 text-center sm:mt-16 sm:px-6 sm:py-10 md:px-8">
          <h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl md:text-2xl">
            {t('pricing.cta.title')}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {t('pricing.cta.subtitle')}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center sm:gap-4">
            <Button
              size="lg"
              className="min-h-[44px] w-full sm:w-auto sm:px-8"
              onClick={() => navigate('/auth')}
            >
              {t('pricing.cta.startFree')}
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="min-h-[44px] w-full sm:w-auto sm:px-8"
              onClick={() => navigate('/forum')}
            >
              {t('pricing.cta.viewForum')}
            </Button>
          </div>
        </section>
      </main>
    </div>
  )
}
