import { useMemo, useState } from 'react'
import { Crown, CalendarClock, ShieldCheck, CreditCard, Loader2, Wallet, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'

type Invoice = {
  id: string
  period: string
  amount: string
  status: 'Paid' | 'Refunded' | 'Pending'
  downloadUrl: string
}

export function BillingSettings() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const [processingAction, setProcessingAction] = useState<'manage' | 'payment' | null>(null)

  const invoices: Invoice[] = useMemo(
    () => {
      const monthMap: Record<string, string> = {
        November: t('settings.billing.months.november'),
        October: t('settings.billing.months.october'),
        September: t('settings.billing.months.september'),
        December: t('settings.billing.months.december'),
      }
      return [
        {
          id: 'INV-2025-003',
          period: `${monthMap['November']} 2025`,
          amount: '$18.00',
          status: 'Paid',
          downloadUrl: '#',
        },
        {
          id: 'INV-2025-002',
          period: `${monthMap['October']} 2025`,
          amount: '$18.00',
          status: 'Paid',
          downloadUrl: '#',
        },
        {
          id: 'INV-2025-001',
          period: `${monthMap['September']} 2025`,
          amount: '$12.00',
          status: 'Refunded',
          downloadUrl: '#',
        },
      ]
    },
    [t]
  )

  const handlePlanAction = async (type: 'manage' | 'payment') => {
    setProcessingAction(type)
    await new Promise((resolve) => setTimeout(resolve, 600))
    setProcessingAction(null)
    toast({
      title: type === 'manage' ? t('settings.billing.subscriptionPortal') : t('settings.billing.paymentMethod'),
      description: t('settings.billing.actionDescription'),
    })
  }

  return (
    <div className="space-y-6">
      {/* Subscription Info */}
      <SettingsSection
        title={t('settings.billing.title')}
        description={t('settings.billing.description')}
      >
        <div className="space-y-4">
          {/* Current Plan */}
          <div className="rounded-lg border border-border/60 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Crown className="h-4 w-4 text-primary shrink-0" />
                  <span className="text-sm font-semibold">{t('settings.billing.creatorPro')}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t('settings.billing.creatorProDescription')}
                </p>
              </div>
              <Badge variant="secondary" className="text-xs shrink-0">
                {t('settings.billing.active', { amount: '$18' })}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <CalendarClock className="h-3 w-3 shrink-0" />
                {t('settings.billing.nextInvoice', { date: `${t('settings.billing.months.december')} 10, 2025` })}
              </span>
              <span className="flex items-center gap-1 text-primary">
                <ShieldCheck className="h-3 w-3 shrink-0" />
                {t('settings.billing.trialCreditsApplied')}
              </span>
            </div>
            <div className="pt-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => handlePlanAction('manage')}
                disabled={processingAction !== null}
              >
                {processingAction === 'manage' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {t('settings.billing.openingPortal')}
                  </>
                ) : (
                  <>
                    <Crown className="h-3.5 w-3.5" />
                    {t('settings.billing.manageSubscription')}
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Payment Method */}
          <div className="rounded-lg border border-border/60 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-sm font-medium">{t('settings.billing.paymentMethod')}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t('settings.billing.paymentMethodDescription')}
                </p>
              </div>
              <Badge variant="outline" className="text-[10px] uppercase tracking-wide shrink-0">
                {t('settings.billing.primary')}
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="gap-2"
              onClick={() => handlePlanAction('payment')}
              disabled={processingAction !== null}
            >
              {processingAction === 'payment' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {t('settings.billing.updating')}
                </>
              ) : (
                <>
                  <Wallet className="h-3.5 w-3.5" />
                  {t('settings.billing.updatePaymentMethod')}
                </>
              )}
            </Button>
          </div>
        </div>
      </SettingsSection>

      {/* Invoices */}
      <SettingsSection title={t('settings.billing.invoices')}>
        <div className="flex items-center justify-between mb-3">
          <Badge variant="secondary" className="text-[10px] uppercase tracking-wide">
            {t('settings.billing.latest12Months')}
          </Badge>
        </div>
        <div className="space-y-2">
          {invoices.map((invoice) => (
            <div
              key={invoice.id}
              className="flex flex-col gap-2 rounded-lg border border-border/60 p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="text-sm font-medium">{invoice.period}</div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>{invoice.id}</span>
                  <span className="font-medium text-foreground">{invoice.amount}</span>
                  <Badge
                    variant={invoice.status === 'Paid' ? 'secondary' : 'outline'}
                    className={cn(
                      'text-[10px] uppercase tracking-wide',
                      invoice.status === 'Refunded' && 'text-muted-foreground'
                    )}
                  >
                    {t(`settings.billing.status.${invoice.status.toLowerCase()}`)}
                  </Badge>
                </div>
              </div>
              <Button variant="outline" size="sm" className="gap-2 w-full sm:w-auto">
                <Download className="h-3.5 w-3.5" />
                {t('settings.billing.downloadPDF')}
              </Button>
            </div>
          ))}
        </div>
      </SettingsSection>

      <div className="rounded-lg border border-border/50 bg-muted/20 p-4">
        <p className="text-sm font-medium">{t('settings.billing.needHelp')}</p>
        <p className="text-xs text-muted-foreground mt-1">{t('settings.billing.needHelpDescription')}</p>
      </div>
    </div>
  )
}
