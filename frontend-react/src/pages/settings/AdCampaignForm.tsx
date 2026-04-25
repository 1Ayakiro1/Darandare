import { useState, useRef } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { toast } from 'sonner'
import { createAdCampaign } from '@/api/ads'
import type { AdCampaignType, AdPricingModel, CreateAdCampaignInput, AdCampaign, BannerSize } from '@/types/ad'
import { AD_TYPE_LABEL_KEYS, AD_PRICING_LABEL_KEYS, BANNER_SIZE_LABEL_KEYS } from '@/types/ad'
import { useTranslation } from '@/hooks/useTranslation'
import { uploadImage } from '@/lib/upload'
import { UploadSimple, X } from '@phosphor-icons/react'

const CAMPAIGN_TYPES: AdCampaignType[] = ['notification', 'feed_article', 'feed_discussion', 'profile_banner', 'home_banner']
const PRICING_MODELS: AdPricingModel[] = ['fixed', 'daily']

const DEFAULT_PRICES: Record<AdCampaignType, { fixed: number; daily: number }> = {
  notification: { fixed: 5000, daily: 0 },
  feed_article: { fixed: 0, daily: 4000 },
  feed_discussion: { fixed: 0, daily: 4000 },
  profile_banner: { fixed: 0, daily: 3000 },
  home_banner: { fixed: 0, daily: 3000 },
}

interface AdCampaignFormProps {
  campaign?: AdCampaign | null
  onClose: () => void
  onCreated: () => void
}

export function AdCampaignForm({ campaign, onClose, onCreated }: AdCampaignFormProps) {
  const { t } = useTranslation()
  const isEdit = !!campaign

  const [type, setType] = useState<AdCampaignType>(campaign?.type ?? 'feed_article')
  const [title, setTitle] = useState(campaign?.title ?? '')
  const [content, setContent] = useState(campaign?.content ?? '')
  const [linkUrl, setLinkUrl] = useState(campaign?.linkUrl ?? '')
  const [imageUrl, setImageUrl] = useState(campaign?.imageUrl ?? '')
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [bannerSize, setBannerSize] = useState<BannerSize>(campaign?.bannerSize ?? 'medium')
  const [pricingModel, setPricingModel] = useState<AdPricingModel>(campaign?.pricingModel ?? 'daily')
  const [price, setPrice] = useState(campaign?.price ?? (DEFAULT_PRICES[type][pricingModel] || 0))

  const createMutation = useMutation({
    mutationFn: (input: CreateAdCampaignInput) => createAdCampaign(input),
    onSuccess: () => {
      toast.success(t('settings.advertising.toasts.campaignCreated'))
      onCreated()
    },
    onError: () => toast.error(t('settings.advertising.toasts.campaignError')),
  })

  const handleTypeChange = (newType: AdCampaignType) => {
    setType(newType)
    // Auto-set pricing model based on type
    const autoModel = newType === 'notification' ? 'fixed' : 'daily'
    setPricingModel(autoModel)
    setPrice(DEFAULT_PRICES[newType][autoModel] || 0)
  }

  const handleSubmit = () => {
    if (!title.trim() || !content.trim()) {
      toast.error(t('settings.advertising.toasts.requiredFields'))
      return
    }

    createMutation.mutate({
      type,
      title: title.trim(),
      content: content.trim(),
      linkUrl: linkUrl.trim() || null,
      imageUrl: imageUrl.trim() || null,
      bannerSize,
      pricingModel,
      price,
    })
  }

  return (
    <div className="space-y-6">
      <SettingsSection title={isEdit ? t('settings.advertising.editCampaign') : t('settings.advertising.newCampaign')}>
        <Card className="border-0 bg-surface-subtle shadow-none rounded-[var(--radius-md)]">
          <CardContent className="p-4 space-y-4">
            {/* Type */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{t('settings.advertising.placementType')} *</label>
              <div className="grid grid-cols-2 gap-2">
                {CAMPAIGN_TYPES.map((typeKey) => (
                  <button
                    key={typeKey}
                    type="button"
                    onClick={() => handleTypeChange(typeKey)}
                    className={`px-3 py-2 rounded-[var(--radius-md)] text-xs text-left transition-colors border ${
                      type === typeKey
                        ? 'border-primary bg-primary/5 text-primary font-medium'
                        : 'border-border bg-background text-foreground hover:bg-surface-hover'
                    }`}
                  >
                    {t(AD_TYPE_LABEL_KEYS[typeKey])}
                  </button>
                ))}
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">{t('settings.advertising.titleLabel')} *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('settings.advertising.titlePlaceholder')}
                className="w-full rounded-[var(--radius-md)] border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            {/* Content */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">{t('settings.advertising.contentLabel')} *</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={t('settings.advertising.contentPlaceholder')}
                rows={3}
                className="w-full rounded-[var(--radius-md)] border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
              />
            </div>

            {/* Link URL */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">{t('settings.advertising.linkUrl')}</label>
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full rounded-[var(--radius-md)] border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            {/* Banner image upload */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">{t('settings.advertising.bannerImage')}</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  if (file.size > 5 * 1024 * 1024) {
                    toast.error(t('settings.advertising.toasts.fileTooLarge'))
                    return
                  }
                  try {
                    setIsUploading(true)
                    const result = await uploadImage(file, 'profile-ads')
                    setImageUrl(result.url)
                    toast.success(t('settings.advertising.toasts.imageUploaded'))
                  } catch (err) {
                    toast.error(t('settings.advertising.toasts.uploadError'))
                  } finally {
                    setIsUploading(false)
                  }
                }}
              />
              {imageUrl ? (
                <div className="relative rounded-[var(--radius-md)] overflow-hidden border border-border">
                  <img src={imageUrl} alt="Banner" className="w-full h-32 object-cover" />
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="absolute top-2 right-2 p-1 rounded-full bg-background/80 text-foreground hover:bg-destructive hover:text-destructive-foreground transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="w-full h-32 rounded-[var(--radius-md)] border-2 border-dashed border-border hover:border-primary/40 bg-surface-subtle flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary transition-colors"
                >
                  {isUploading ? (
                    <span className="text-xs">{t('settings.advertising.uploading')}</span>
                  ) : (
                    <>
                      <UploadSimple size={24} />
                      <span className="text-xs">{t('settings.advertising.uploadBanner')}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Banner size */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{t('settings.advertising.bannerSizeLabel')}</label>
              <div className="grid grid-cols-3 gap-2">
                {(['small', 'medium', 'large'] as BannerSize[]).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setBannerSize(size)}
                    className={`px-3 py-2 rounded-[var(--radius-md)] text-xs text-center transition-colors border ${
                      bannerSize === size
                        ? 'border-primary bg-primary/5 text-primary font-medium'
                        : 'border-border bg-background text-foreground hover:bg-surface-hover'
                    }`}
                  >
                    {t(BANNER_SIZE_LABEL_KEYS[size])}
                  </button>
                ))}
              </div>
            </div>

            {/* Pricing */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">{t('settings.advertising.pricingModel')}</label>
                <select
                  value={pricingModel}
                  onChange={(e) => {
                    const model = e.target.value as AdPricingModel
                    setPricingModel(model)
                    setPrice(DEFAULT_PRICES[type][model] || 0)
                  }}
                  className="w-full rounded-[var(--radius-md)] border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  {PRICING_MODELS.map((m) => (
                    <option key={m} value={m}>{t(AD_PRICING_LABEL_KEYS[m])}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">{t('settings.advertising.price')} (₽)</label>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  min={0}
                  className="w-full rounded-[var(--radius-md)] border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <Button variant="ghost" onClick={onClose} className="rounded-[var(--radius-md)]">
                {t('common.cancel')}
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={createMutation.isPending || !title.trim() || !content.trim()}
                className="flex-1 rounded-[var(--radius-md)]"
              >
                {createMutation.isPending ? t('settings.advertising.creating') : t('settings.advertising.createCampaign')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </SettingsSection>
    </div>
  )
}
