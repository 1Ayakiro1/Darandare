import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Megaphone, Plus, Pause, Play, ChartBar, Eye, CursorClick, ArrowLeft, Wallet, CircleNotch } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { toast } from 'sonner'
import {
  registerAdvertiser,
  getAdvertiserProfile,
  getMyAdCampaigns,
  toggleAdCampaign,
  getAdCampaignStats,
  topUpAdvertiserBalance,
} from '@/api/ads'
import type { AdCampaign } from '@/types/ad'
import { AD_STATUS_LABEL_KEYS, AD_STATUS_COLORS, AD_TYPE_LABEL_KEYS, AD_PRICING_LABEL_KEYS } from '@/types/ad'
import { AdCampaignForm } from './AdCampaignForm'
import { AdCampaignStatsView } from './AdCampaignStatsView'
import { useTranslation } from '@/hooks/useTranslation'

export function AdvertisingSettings() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<AdCampaign | null>(null)
  const [viewingStats, setViewingStats] = useState<string | null>(null)
  const [showTopUp, setShowTopUp] = useState(false)
  const [topUpAmount, setTopUpAmount] = useState('')
  const [topUpLoading, setTopUpLoading] = useState(false)

  // Fetch advertiser profile
  const advertiserQuery = useQuery({
    queryKey: ['advertiser-profile'],
    queryFn: getAdvertiserProfile,
  })

  // Fetch campaigns
  const campaignsQuery = useQuery({
    queryKey: ['my-ad-campaigns'],
    queryFn: getMyAdCampaigns,
    enabled: !!advertiserQuery.data,
    staleTime: 0,
    refetchOnMount: 'always',
  })

  // Fetch stats for selected campaign
  const statsQuery = useQuery({
    queryKey: ['ad-campaign-stats', viewingStats],
    queryFn: () => getAdCampaignStats(viewingStats!),
    enabled: !!viewingStats,
  })

  // Register as advertiser
  const registerMutation = useMutation({
    mutationFn: (data: { companyName: string; websiteUrl?: string }) =>
      registerAdvertiser(data.companyName, data.websiteUrl),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['advertiser-profile'] })
      toast.success(t('settings.advertising.toasts.registered'))
    },
    onError: () => toast.error(t('settings.advertising.toasts.registerError')),
  })

  // Toggle campaign
  const toggleMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'pause' | 'resume' }) =>
      toggleAdCampaign(id, action),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-ad-campaigns'] })
    },
    onError: () => toast.error(t('settings.advertising.toasts.toggleError')),
  })

  const advertiser = advertiserQuery.data
  const campaigns = campaignsQuery.data ?? []

  // Not registered yet — show registration form
  if (!advertiserQuery.isLoading && !advertiser) {
    return <AdvertiserRegistration onRegister={(data) => registerMutation.mutate(data)} isLoading={registerMutation.isPending} />
  }

  // Stats view
  if (viewingStats && statsQuery.data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => setViewingStats(null)}>
          <ArrowLeft size={16} className="mr-1" /> {t('common.back')}
        </Button>
        <AdCampaignStatsView stats={statsQuery.data} />
      </div>
    )
  }

  // Create/edit form
  if (showForm) {
    return (
      <AdCampaignForm
        campaign={editingCampaign}
        onClose={() => { setShowForm(false); setEditingCampaign(null) }}
        onCreated={() => {
          setShowForm(false)
          setEditingCampaign(null)
          queryClient.invalidateQueries({ queryKey: ['my-ad-campaigns'] })
        }}
      />
    )
  }

  return (
    <div className="space-y-6">
      <SettingsSection title={t('settings.advertising.title')} description={t('settings.advertising.description')}>
        {/* Balance card */}
        <Card className="border-0 bg-surface-subtle shadow-none rounded-[var(--radius-md)]">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">{t('settings.advertising.balance')}</p>
              <p className="text-2xl font-bold">{advertiser?.balance.toLocaleString('ru-RU')} ₽</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-right">
                <p className="text-xs text-muted-foreground">{advertiser?.companyName}</p>
                {advertiser?.isVerified && (
                  <Badge variant="secondary" className="text-[10px] mt-1">{t('settings.advertising.verified')}</Badge>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowTopUp(true)}
                className="h-8 rounded-[var(--radius-md)]"
              >
                <Wallet size={16} className="mr-1.5" /> {t('settings.advertising.topUpBalance')}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Create button */}
        <Button onClick={() => setShowForm(true)} className="w-full rounded-[var(--radius-md)]">
          <Plus size={16} className="mr-2" /> {t('settings.advertising.createCampaign')}
        </Button>
      </SettingsSection>

      {/* Campaigns list */}
      <SettingsSection title={t('settings.advertising.myCampaigns')}>
        {campaignsQuery.isLoading && (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-[var(--radius-md)]" />
            ))}
          </div>
        )}

        {campaigns.length === 0 && !campaignsQuery.isLoading && (
          <Card className="border-0 bg-surface-subtle shadow-none rounded-[var(--radius-md)]">
            <CardContent className="p-6 text-center">
              <Megaphone size={32} className="mx-auto mb-2 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">{t('settings.advertising.noCampaigns')}</p>
            </CardContent>
          </Card>
        )}

        <div className="space-y-3">
          {campaigns.map((campaign) => (
            <CampaignCard
              key={campaign.id}
              campaign={campaign}
              onToggle={(id, action) => toggleMutation.mutate({ id, action })}
              onViewStats={(id) => setViewingStats(id)}
            />
          ))}
        </div>
      </SettingsSection>

      {/* Top-up dialog */}
      {showTopUp && (
        <Card className="border-0 bg-surface-subtle shadow-none rounded-[var(--radius-md)]">
          <CardContent className="p-4 space-y-4">
            <h3 className="text-sm font-semibold">{t('settings.advertising.topUpBalance')}</h3>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                {t('settings.advertising.topUpAmountLabel')}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={100}
                  max={500000}
                  step={100}
                  value={topUpAmount}
                  onChange={(e) => setTopUpAmount(e.target.value)}
                  placeholder="1000"
                  className="flex-1 rounded-[var(--radius-md)] border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
                <span className="text-sm text-muted-foreground">₽</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {t('settings.advertising.topUpMinAmount')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={async () => {
                  const amount = Number(topUpAmount)
                  if (!amount || amount < 100) {
                    toast.error(t('settings.advertising.topUpMinAmount'))
                    return
                  }
                  setTopUpLoading(true)
                  try {
                    const returnUrl = `${window.location.origin}/community/settings/advertising`
                    const result = await topUpAdvertiserBalance(amount, returnUrl)
                    window.location.href = result.confirmation_url
                  } catch (error) {
                    const message = error instanceof Error ? error.message : t('settings.advertising.topUpError')
                    toast.error(message)
                    setTopUpLoading(false)
                  }
                }}
                disabled={topUpLoading || !topUpAmount || Number(topUpAmount) < 100}
                className="flex-1 rounded-[var(--radius-md)]"
              >
                {topUpLoading ? (
                  <><CircleNotch size={16} className="mr-1.5 animate-spin" /> {t('settings.advertising.topUpProcessing')}</>
                ) : (
                  <><Wallet size={16} className="mr-1.5" /> {t('settings.advertising.topUpPay')}</>
                )}
              </Button>
              <Button
                variant="ghost"
                onClick={() => { setShowTopUp(false); setTopUpAmount('') }}
                disabled={topUpLoading}
                className="rounded-[var(--radius-md)]"
              >
                {t('common.cancel')}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ─── Sub-components ────────────────────────────────────────

function AdvertiserRegistration({
  onRegister,
  isLoading,
}: {
  onRegister: (data: { companyName: string; websiteUrl?: string }) => void
  isLoading: boolean
}) {
  const { t } = useTranslation()
  const [companyName, setCompanyName] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')

  return (
    <div className="space-y-6">
      <SettingsSection title={t('settings.advertising.becomeAdvertiser')} description={t('settings.advertising.becomeAdvertiserDesc')}>
        <Card className="border-0 bg-surface-subtle shadow-none rounded-[var(--radius-md)]">
          <CardContent className="p-4 space-y-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">{t('settings.advertising.companyName')} *</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder={t('settings.advertising.companyNamePlaceholder')}
                className="w-full rounded-[var(--radius-md)] border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">{t('settings.advertising.websiteUrl')}</label>
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full rounded-[var(--radius-md)] border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <Button
              onClick={() => onRegister({ companyName, websiteUrl: websiteUrl || undefined })}
              disabled={!companyName.trim() || isLoading}
              className="w-full rounded-[var(--radius-md)]"
            >
              {t('settings.advertising.register')}
            </Button>
          </CardContent>
        </Card>

        {/* Pricing info */}
        <Card className="border-0 bg-surface-subtle shadow-none rounded-[var(--radius-md)]">
          <CardContent className="p-4 space-y-3">
            <h3 className="text-sm font-semibold">{t('settings.advertising.pricingInfo')}</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-1.5 border-b border-border/50">
                <span>{t('settings.advertising.types.notification')} (1)</span>
                <span className="font-medium">5 000 ₽</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/50">
                <span>{t('settings.advertising.types.feedArticle')} (1 {t('settings.advertising.day')})</span>
                <span className="font-medium">4 000 ₽/{t('settings.advertising.day')}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span>{t('settings.advertising.types.feedDiscussion')} (1 {t('settings.advertising.day')})</span>
                <span className="font-medium">4 000 ₽/{t('settings.advertising.day')}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </SettingsSection>
    </div>
  )
}

function CampaignCard({
  campaign,
  onToggle,
  onViewStats,
}: {
  campaign: AdCampaign
  onToggle: (id: string, action: 'pause' | 'resume') => void
  onViewStats: (id: string) => void
}) {
  const { t } = useTranslation()
  const canToggle = campaign.status === 'active' || campaign.status === 'paused'

  return (
    <Card className="border-0 bg-surface-subtle shadow-none rounded-[var(--radius-md)]">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-sm font-semibold truncate">{campaign.title}</h3>
              <Badge className={`text-[10px] px-1.5 py-0 ${AD_STATUS_COLORS[campaign.status]}`}>
                {t(AD_STATUS_LABEL_KEYS[campaign.status])}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {t(AD_TYPE_LABEL_KEYS[campaign.type] ?? `settings.advertising.types.${campaign.type}`)} · {t(AD_PRICING_LABEL_KEYS[campaign.pricingModel])}
              {campaign.pricingModel === 'daily' ? ` · ${campaign.price.toLocaleString('ru-RU')} ₽/${t('settings.advertising.day')}` : ` · ${campaign.price.toLocaleString('ru-RU')} ₽`}
            </p>
          </div>
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Eye size={14} />
            <span>{campaign.impressions.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1">
            <CursorClick size={14} />
            <span>{campaign.clicks.toLocaleString()}</span>
          </div>
          {campaign.impressions > 0 && (
            <span className="text-primary font-medium">
              CTR {(campaign.clicks / campaign.impressions * 100).toFixed(1)}%
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          {canToggle && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onToggle(campaign.id, campaign.status === 'active' ? 'pause' : 'resume')}
              className="h-7 text-xs rounded-[var(--radius-md)]"
            >
              {campaign.status === 'active' ? (
                <><Pause size={14} className="mr-1" /> {t('settings.advertising.pause')}</>
              ) : (
                <><Play size={14} className="mr-1" /> {t('settings.advertising.resume')}</>
              )}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onViewStats(campaign.id)}
            className="h-7 text-xs rounded-[var(--radius-md)]"
          >
            <ChartBar size={14} className="mr-1" /> {t('settings.advertising.stats')}
          </Button>
        </div>

        {campaign.rejectionReason && (
          <p className="text-xs text-destructive">{t('settings.advertising.rejectionReason')}: {campaign.rejectionReason}</p>
        )}
      </CardContent>
    </Card>
  )
}
