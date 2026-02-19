import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Crown,
  CalendarClock,
  Loader2,
  RefreshCw,
  Rocket,
  Sparkles,
  XCircle,
  RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'
import { useSubscription } from '@/hooks/useSubscription'
import { cancelSubscription, reactivateSubscription } from '@/api/subscription'
export function BillingSettings() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const navigate = useNavigate()
  const { subscription, payments, isVoyager, isLoading, error, fetchSubscription } =
    useSubscription()
  const [processingAction, setProcessingAction] = useState<'cancel' | 'reactivate' | null>(null)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)

  // Fetch subscription on mount — uses staleTime cache (5 min) to avoid unnecessary requests
  useEffect(() => {
    fetchSubscription()
  }, [fetchSubscription])

  const handleCancel = async () => {
    setCancelDialogOpen(false)
    setProcessingAction('cancel')
    try {
      await cancelSubscription()
      await fetchSubscription(undefined, true) // force refresh after action
      toast({
        title: t('settings.billing.cancelSuccess'),
        description: t('settings.billing.cancelSuccessDescription'),
      })
    } catch (err) {
      toast({
        title: t('settings.billing.error'),
        description: err instanceof Error ? err.message : t('settings.billing.errorGeneric'),
        variant: 'destructive',
      })
    } finally {
      setProcessingAction(null)
    }
  }

  const handleReactivate = async () => {
    setProcessingAction('reactivate')
    try {
      await reactivateSubscription()
      await fetchSubscription(undefined, true) // force refresh after action
      toast({
        title: t('settings.billing.reactivateSuccess'),
        description: t('settings.billing.reactivateSuccessDescription'),
      })
    } catch (error) {
      toast({
        title: t('settings.billing.error'),
        description: error instanceof Error ? error.message : t('settings.billing.errorGeneric'),
        variant: 'destructive',
      })
    } finally {
      setProcessingAction(null)
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const formatAmount = (amount: number, currency: string) => {
    return `${amount.toLocaleString()} ${currency === 'RUB' ? '\u20BD' : currency}`
  }

  const billingPeriodLabel = (period: string) => {
    switch (period) {
      case 'month':
        return t('settings.billing.periodMonth')
      case 'quarter':
        return t('settings.billing.periodQuarter')
      case 'year':
        return t('settings.billing.periodYear')
      default:
        return period
    }
  }

  const paymentStatusBadge = (status: string) => {
    switch (status) {
      case 'succeeded':
        return (
          <Badge variant="secondary" className="text-[10px] uppercase tracking-wide">
            {t('settings.billing.status.paid')}
          </Badge>
        )
      case 'refunded':
        return (
          <Badge variant="outline" className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {t('settings.billing.status.refunded')}
          </Badge>
        )
      case 'pending':
        return (
          <Badge variant="outline" className="text-[10px] uppercase tracking-wide text-yellow-600 dark:text-yellow-400">
            {t('settings.billing.status.pending')}
          </Badge>
        )
      case 'canceled':
        return (
          <Badge variant="outline" className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {t('settings.billing.status.canceled')}
          </Badge>
        )
      default:
        return null
    }
  }

  const supportEmail =
    import.meta.env.VITE_BILLING_SUPPORT_EMAIL ?? 'billing@aetheris.dev'

  if (isLoading) {
    return (
      <div className="space-y-6">
        <SettingsSection
          title={t('settings.billing.title')}
          description={t('settings.billing.description')}
        >
          <div className="rounded-lg border border-border/60 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-4 shrink-0 rounded" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-3 w-full max-w-[280px]" />
              </div>
              <Skeleton className="h-5 w-14 rounded-full shrink-0" />
            </div>
            <div className="flex gap-3 pt-1">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-3 w-20" />
            </div>
            <div className="pt-2">
              <Skeleton className="h-8 w-32 rounded-md" />
            </div>
          </div>
        </SettingsSection>
        <SettingsSection title={t('settings.billing.paymentHistory')}>
          <div className="rounded-lg border border-border/60 p-3 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
        </SettingsSection>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <AlertCircle className="h-6 w-6 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{t('settings.billing.loadError')}</p>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => fetchSubscription(undefined, true)}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t('settings.billing.retry')}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Current Plan */}
      <SettingsSection
        title={t('settings.billing.title')}
        description={t('settings.billing.description')}
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-border/60 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {isVoyager ? (
                    <Rocket className="h-4 w-4 text-primary shrink-0" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                  <span className="text-sm font-semibold">
                    {isVoyager
                      ? t('settings.billing.planVoyager')
                      : t('settings.billing.planFree')}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {isVoyager
                    ? t('settings.billing.planVoyagerDescription')
                    : t('settings.billing.planFreeDescription')}
                </p>
              </div>
              {isVoyager && (
                <Badge variant="secondary" className="text-xs shrink-0">
                  {t('settings.billing.active')}
                </Badge>
              )}
            </div>

            {isVoyager && subscription && (
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <CalendarClock className="h-3 w-3 shrink-0" />
                  {t('settings.billing.expiresOn', {
                    date: formatDate(subscription.current_period_end),
                  })}
                </span>
                <span className="flex items-center gap-1">
                  <Crown className="h-3 w-3 shrink-0" />
                  {billingPeriodLabel(subscription.billing_period)}
                </span>
                {subscription.cancel_at_period_end && (
                  <span className="flex items-center gap-1 text-destructive">
                    <XCircle className="h-3 w-3 shrink-0" />
                    {t('settings.billing.willNotRenew')}
                  </span>
                )}
                {subscription.source === 'admin_grant' && (
                  <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                    {t('settings.billing.grantedByAdmin')}
                  </span>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              {isVoyager ? (
                <>
                  {subscription?.cancel_at_period_end ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={handleReactivate}
                      disabled={processingAction !== null}
                    >
                      {processingAction === 'reactivate' ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          {t('settings.billing.processing')}
                        </>
                      ) : (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          {t('settings.billing.reactivate')}
                        </>
                      )}
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-2 text-destructive hover:text-destructive"
                      onClick={() => setCancelDialogOpen(true)}
                      disabled={processingAction !== null}
                    >
                      {processingAction === 'cancel' ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          {t('settings.billing.processing')}
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" />
                          {t('settings.billing.cancelSubscription')}
                        </>
                      )}
                    </Button>
                  )}
                </>
              ) : (
                <Button
                  size="sm"
                  className="gap-2"
                  onClick={() => navigate('/pricing')}
                >
                  <Rocket className="h-3.5 w-3.5" />
                  {t('settings.billing.upgrade')}
                </Button>
              )}
            </div>
          </div>
        </div>
      </SettingsSection>

      {/* Payment History — always visible */}
      <SettingsSection title={t('settings.billing.paymentHistory')}>
        {payments.length === 0 ? (
          <div className="rounded-lg border border-border/60 p-4 text-center">
            <p className="text-sm text-muted-foreground">{t('settings.billing.noPaymentsYet')}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {t('settings.billing.noPaymentsHint')}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {payments.map((payment) => (
              <div
                key={payment.id}
                className="flex flex-col gap-2 rounded-lg border border-border/60 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="text-sm font-medium">
                    {payment.description || billingPeriodLabel(payment.billing_period)}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{formatDate(payment.created_at)}</span>
                    <span className="font-medium text-foreground">
                      {formatAmount(payment.amount, payment.currency)}
                    </span>
                    {paymentStatusBadge(payment.status)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </SettingsSection>

      <div className="rounded-lg border border-border/50 bg-muted/20 p-4">
        <p className="text-sm font-medium">{t('settings.billing.needHelp')}</p>
        <p className="text-xs text-muted-foreground mt-1">
          {t('settings.billing.needHelpDescription')}
        </p>
        <Button variant="link" size="sm" className="h-auto p-0 mt-2 font-medium" asChild>
          <a href={`mailto:${supportEmail}`}>{t('settings.billing.needHelpCta')}</a>
        </Button>
      </div>

      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('settings.billing.cancelConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('settings.billing.cancelConfirmDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('settings.billing.keepSubscription')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleCancel}
              disabled={processingAction !== null}
            >
              {processingAction === 'cancel' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {t('settings.billing.processing')}
                </>
              ) : (
                t('settings.billing.confirmCancel')
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
