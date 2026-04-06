import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router'
import {
  WarningCircle,
  Crown,
  Calendar,
  CircleNotch,
  ArrowClockwise,
  Rocket,
  Sparkle,
  XCircle,
  ArrowCounterClockwise,
} from '@phosphor-icons/react'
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
import { toast } from 'sonner'
import { useTranslation } from '@/hooks/useTranslation'
import { useSubscription } from '@/hooks/useSubscription'
import { cancelSubscription, reactivateSubscription } from '@/api/subscription'
import { useAdminRole } from '@/hooks/useAdminRole'
export function BillingSettings() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { subscription, payments, isVoyager, isLoading, error, fetchSubscription } =
    useSubscription()
  const [processingAction, setProcessingAction] = useState<'cancel' | 'reactivate' | null>(null)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const { isAdmin } = useAdminRole()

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
              onClick={() => navigate('/auth?redirect=' + encodeURIComponent('/settings/billing'))}
              className="min-h-[44px] px-6"
            >
              {t('auth.signIn')}
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/settings')}
              className="min-h-[44px] px-6"
            >
              {t('common.back')}
            </Button>
          </div>
        </main>
      </div>
    )
  }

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
      toast.success(t('settings.billing.cancelSuccess'))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('settings.billing.error'))
    } finally {
      setProcessingAction(null)
    }
  }

  const handleReactivate = async () => {
    setProcessingAction('reactivate')
    try {
      await reactivateSubscription()
      await fetchSubscription(undefined, true) // force refresh after action
      toast.success(t('settings.billing.reactivateSuccess'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('settings.billing.error'))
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

  if (isLoading) {
    return (
      <div className="space-y-6">
        <SettingsSection>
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
        <WarningCircle size={24} className="text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{t('settings.billing.loadError')}</p>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => fetchSubscription(undefined, true)}
        >
          <ArrowClockwise size={14} />
          {t('settings.billing.retry')}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Current Plan */}
      <SettingsSection>
        <div className="space-y-4">
          <div className="rounded-[var(--radius-md)] border-0 shadow-none bg-surface-subtle p-4 sm:p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {isVoyager ? (
                    <Rocket className="h-4 w-4 text-primary shrink-0" />
                  ) : (
                    <Sparkle size={16} className="text-muted-foreground shrink-0" />
                  )}
                  <span className="text-sm font-semibold">
                    {isVoyager
                      ? t('settings.billing.planVoyager')
                      : t('settings.billing.planFree')}
                  </span>
                </div>
                {/* Intentionally no extra description here — details are visible in subscription info below. */}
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
                  <Calendar size={12} className="shrink-0" />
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
                      variant="ghost"
                      size="sm"
                      className="gap-2 rounded-[var(--radius-sm)] bg-primary/5 text-primary font-semibold border border-transparent hover:bg-primary/10 hover:text-primary focus-visible:ring-primary/40"
                      onClick={handleReactivate}
                      disabled={processingAction !== null}
                    >
                      {processingAction === 'reactivate' ? (
                        <>
                          <CircleNotch size={14} className="animate-spin" />
                          {t('settings.billing.processing')}
                        </>
                      ) : (
                        <>
                          <ArrowCounterClockwise size={14} />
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
                          <CircleNotch size={14} className="animate-spin" />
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
          <div className="rounded-[var(--radius-md)] border-0 shadow-none bg-surface-subtle p-4 sm:p-5 text-center space-y-1.5">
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
                className="rounded-[var(--radius-md)] border-0 shadow-none bg-surface-subtle p-3 sm:p-4"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">
                      {payment.description || billingPeriodLabel(payment.billing_period)}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDate(payment.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground sm:justify-end">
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
                  <CircleNotch size={14} className="animate-spin" />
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
