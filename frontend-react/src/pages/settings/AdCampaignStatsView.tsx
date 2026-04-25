import { Eye, CursorClick } from '@phosphor-icons/react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { SettingsSection } from '@/components/settings/SettingsSection'
import type { AdCampaignStats } from '@/types/ad'
import { AD_TYPE_LABEL_KEYS, AD_STATUS_LABEL_KEYS, AD_STATUS_COLORS } from '@/types/ad'
import { useTranslation } from '@/hooks/useTranslation'

interface AdCampaignStatsViewProps {
  stats: AdCampaignStats
}

export function AdCampaignStatsView({ stats }: AdCampaignStatsViewProps) {
  const { t } = useTranslation()
  const dailyStats = stats.dailyStats ?? []
  const maxImpressions = Math.max(...dailyStats.map((d) => d.impressions), 1)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div>
          <h2 className="text-lg font-semibold">{stats.campaignTitle}</h2>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs text-muted-foreground">{t(AD_TYPE_LABEL_KEYS[stats.campaignType] ?? `settings.advertising.types.${stats.campaignType}`)}</span>
            <Badge className={`text-[10px] px-1.5 py-0 ${AD_STATUS_COLORS[stats.campaignStatus]}`}>
              {t(AD_STATUS_LABEL_KEYS[stats.campaignStatus])}
            </Badge>
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <SettingsSection title={t('settings.advertising.overallStats')}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard
            icon={<Eye size={18} />}
            label={t('settings.advertising.impressions')}
            value={stats.totalImpressions.toLocaleString('ru-RU')}
          />
          <StatCard
            icon={<CursorClick size={18} />}
            label={t('settings.advertising.clicks')}
            value={stats.totalClicks.toLocaleString('ru-RU')}
          />
          <StatCard
            icon={<TrendingUpIcon />}
            label="CTR"
            value={`${stats.ctr}%`}
          />
          <StatCard
            icon={<Eye size={18} />}
            label={t('settings.advertising.impressionsToday')}
            value={stats.impressionsToday.toLocaleString('ru-RU')}
          />
        </div>
      </SettingsSection>

      {/* 7-day summary */}
      <SettingsSection title={t('settings.advertising.last7days')}>
        <div className="grid grid-cols-2 gap-3">
          <Card className="border-0 bg-surface-subtle shadow-none rounded-[var(--radius-md)]">
            <CardContent className="p-3 text-center">
              <p className="text-xs text-muted-foreground">{t('settings.advertising.impressions')}</p>
              <p className="text-xl font-bold">{stats.impressionsLast7d.toLocaleString('ru-RU')}</p>
            </CardContent>
          </Card>
          <Card className="border-0 bg-surface-subtle shadow-none rounded-[var(--radius-md)]">
            <CardContent className="p-3 text-center">
              <p className="text-xs text-muted-foreground">{t('settings.advertising.clicks')}</p>
              <p className="text-xl font-bold">{stats.clicksLast7d.toLocaleString('ru-RU')}</p>
            </CardContent>
          </Card>
        </div>
      </SettingsSection>

      {/* Daily chart (simple bar chart) */}
      <SettingsSection title={t('settings.advertising.impressions30days')}>
        <Card className="border-0 bg-surface-subtle shadow-none rounded-[var(--radius-md)]">
          <CardContent className="p-4">
            {dailyStats.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">{t('settings.advertising.noDataYet')}</p>
            ) : (
              <div className="flex items-end gap-1 h-32">
                {dailyStats.map((day) => {
                  const height = Math.max((day.impressions / maxImpressions) * 100, 2)
                  const hasClicks = day.clicks > 0
                  return (
                    <div key={day.date} className="flex-1 flex flex-col items-center gap-0.5">
                      <span className="text-[9px] text-muted-foreground">{day.impressions > 0 ? day.impressions : ''}</span>
                      <div
                        className={`w-full rounded-t-sm transition-all ${
                          hasClicks ? 'bg-primary/70' : 'bg-primary/25'
                        }`}
                        style={{ height: `${height}%`, minHeight: '2px' }}
                        title={`${day.date}: ${day.impressions} показов, ${day.clicks} кликов`}
                      />
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </SettingsSection>
    </div>
  )
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card className="border-0 bg-surface-subtle shadow-none rounded-[var(--radius-md)]">
      <CardContent className="p-3 flex items-center gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary/10 text-primary">
          {icon}
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-sm font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function TrendingUpIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 256 256" fill="currentColor">
      <path d="M236 56a12 12 0 0 0-12 12v49.72L175.43 69.37a12 12 0 0 0-17 0L96 131.86 57.49 93.37a12 12 0 0 0-17 0l-44 44a12 12 0 0 0 17 17L49 101.52l38.51 38.49a12 12 0 0 0 17 0L167 77.52 207 117.52H160a12 12 0 0 0 0 24h64a12 12 0 0 0 12-12V68a12 12 0 0 0-12-12z" />
    </svg>
  )
}
