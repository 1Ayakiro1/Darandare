import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Clock,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsRow } from '@/components/settings/SettingsRow'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'

type NotificationState = {
  emailMentions: boolean
  emailFollows: boolean
  emailDigest: boolean
  pushComments: boolean
  pushReactions: boolean
  productAnnouncements: boolean
  securityAlerts: boolean
  digestFrequency: 'daily' | 'weekly' | 'monthly'
}

export function NotificationsSettings() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const baseState = useMemo<NotificationState>(
    () => ({
      emailMentions: true,
      emailFollows: true,
      emailDigest: true,
      pushComments: true,
      pushReactions: true,
      productAnnouncements: false,
      securityAlerts: true,
      digestFrequency: 'weekly',
    }),
    []
  )
  const [preferences, setPreferences] = useState<NotificationState>(baseState)
  const initialRef = useRef(baseState)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    initialRef.current = baseState
    setPreferences(baseState)
  }, [baseState])

  const hasChanges = useMemo(
    () =>
      (Object.keys(preferences) as Array<keyof NotificationState>).some(
        (key) => preferences[key] !== initialRef.current[key]
      ),
    [preferences]
  )

  const handleToggle = (key: keyof NotificationState) => (next: boolean) => {
    setPreferences((prev) => ({ ...prev, [key]: next }))
  }

  const handleDigestChange = (frequency: NotificationState['digestFrequency']) => {
    setPreferences((prev) => ({ ...prev, digestFrequency: frequency }))
  }

  const handleReset = () => setPreferences(initialRef.current)

  const handleSave = async () => {
    setSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 500))
    initialRef.current = preferences
    setSaving(false)
    toast({
      title: t('settings.notifications.preferencesSaved'),
      description: t('settings.notifications.preferencesSavedDescription'),
    })
  }

  const frequencies: NotificationState['digestFrequency'][] = ['daily', 'weekly', 'monthly']

  return (
    <div className="space-y-6">
      {/* Email Updates */}
      <SettingsSection
        title={t('settings.notifications.emailUpdates')}
      >
        <div className="space-y-1">
          <SettingsRow
            label={t('settings.notifications.mentionsReplies')}
            description={t('settings.notifications.mentionsRepliesDescription')}
            toggle={{
              value: preferences.emailMentions,
              onChange: handleToggle('emailMentions'),
            }}
            separator
          />
          <SettingsRow
            label={t('settings.notifications.newFollowers')}
            description={t('settings.notifications.newFollowersDescription')}
            toggle={{
              value: preferences.emailFollows,
              onChange: handleToggle('emailFollows'),
            }}
            separator
          />
          <SettingsRow
            label={t('settings.notifications.digestSummary')}
            description={t('settings.notifications.digestSummaryDescription')}
            toggle={{
              value: preferences.emailDigest,
              onChange: handleToggle('emailDigest'),
            }}
          />
          {preferences.emailDigest && (
            <div className="flex gap-1.5 pt-2 pl-0 sm:pl-12">
              {frequencies.map((freq) => (
                <Button
                  key={freq}
                  type="button"
                  variant={preferences.digestFrequency === freq ? 'default' : 'outline'}
                  size="sm"
                  className="h-7 px-3 text-xs capitalize"
                  onClick={() => handleDigestChange(freq)}
                >
                  {t(`settings.notifications.frequency.${freq}`)}
                </Button>
              ))}
            </div>
          )}
        </div>
      </SettingsSection>

      {/* Push Notifications */}
      <SettingsSection
        title={t('settings.notifications.pushNotifications')}
      >
        <div className="space-y-1">
          <SettingsRow
            label={t('settings.notifications.commentsOnArticles')}
            description={t('settings.notifications.commentsOnArticlesDescription')}
            toggle={{
              value: preferences.pushComments,
              onChange: handleToggle('pushComments'),
            }}
            separator
          />
          <SettingsRow
            label={t('settings.notifications.reactionsBookmarks')}
            description={t('settings.notifications.reactionsBookmarksDescription')}
            toggle={{
              value: preferences.pushReactions,
              onChange: handleToggle('pushReactions'),
            }}
            separator
          />
          <SettingsRow
            label={t('settings.notifications.productAnnouncements')}
            description={t('settings.notifications.productAnnouncementsDescription')}
            toggle={{
              value: preferences.productAnnouncements,
              onChange: handleToggle('productAnnouncements'),
            }}
            separator
          />
          <SettingsRow
            label={t('settings.notifications.securityAlerts')}
            description={t('settings.notifications.securityAlertsDescription')}
            toggle={{
              value: preferences.securityAlerts,
              onChange: handleToggle('securityAlerts'),
            }}
          >
            <Badge variant="outline" className="text-[10px] border-primary/30 text-primary bg-primary/5">
              {t('settings.privacy.recommended')}
            </Badge>
          </SettingsRow>
        </div>
      </SettingsSection>

      {/* Quiet Hours */}
      <div className="flex items-start gap-3 rounded-lg border border-border/50 bg-muted/20 p-4">
        <Clock className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
        <div className="space-y-2 flex-1">
          <p className="text-sm font-medium">{t('settings.notifications.quietHours')}</p>
          <p className="text-xs text-muted-foreground">
            {t('settings.notifications.quietHoursDescription')}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="gap-2 h-8"
            onClick={() =>
              toast({
                title: t('settings.notifications.quietHoursUpdated'),
                description: t('settings.notifications.quietHoursUpdatedDescription'),
              })
            }
          >
            <Clock className="h-3.5 w-3.5" />
            {t('settings.notifications.adjustQuietHours')}
          </Button>
        </div>
      </div>

      <div className="flex gap-2 justify-end">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleReset}
          disabled={!hasChanges || saving}
        >
          {t('common.reset')}
        </Button>
        <Button
          size="sm"
          onClick={handleSave}
          disabled={!hasChanges || saving}
          className="gap-2"
        >
          {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {t('settings.notifications.saveSettings')}
        </Button>
      </div>
    </div>
  )
}
