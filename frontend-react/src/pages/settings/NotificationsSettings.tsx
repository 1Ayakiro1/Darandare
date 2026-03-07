import { useEffect, useMemo, useRef, useState } from 'react'
import { CircleNotch } from '@phosphor-icons/react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsRow } from '@/components/settings/SettingsRow'
import { toast } from 'sonner'
import { useTranslation } from '@/hooks/useTranslation'
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  type NotificationPreferences,
} from '@/api/notifications'
import { queryKeys } from '@/lib/queryConstants'

type NotificationState = {
  pushComments: boolean
  pushReactions: boolean
  pushAddToCollection: boolean
}

function toState(prefs: NotificationPreferences): NotificationState {
  return {
    pushComments: prefs.push_comments,
    pushReactions: prefs.push_reactions,
    pushAddToCollection: prefs.push_add_to_collection,
  }
}

export function NotificationsSettings() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [preferences, setPreferences] = useState<NotificationState | null>(null)
  const initialRef = useRef<NotificationState | null>(null)

  const { data: serverPrefs, isLoading, error } = useQuery({
    queryKey: queryKeys.notificationPreferences(),
    queryFn: getNotificationPreferences,
    staleTime: 2 * 60 * 1000,
  })

  useEffect(() => {
    if (serverPrefs) {
      const state = toState(serverPrefs)
      setPreferences(state)
      initialRef.current = state
    }
  }, [serverPrefs])

  const saveMutation = useMutation({
    mutationFn: (prefs: NotificationState) =>
      updateNotificationPreferences({
        push_comments: prefs.pushComments,
        push_reactions: prefs.pushReactions,
        push_add_to_collection: prefs.pushAddToCollection,
      }),
    onSuccess: (_, variables) => {
      initialRef.current = variables
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationPreferences() })
      toast.success(t('settings.notifications.preferencesSaved'))
    },
    onError: () => {
      toast.error(t('common.error') || 'Ошибка сохранения')
    },
  })

  const hasChanges = useMemo(() => {
    if (preferences === null || initialRef.current === null) return false
    return (
      preferences.pushComments !== initialRef.current.pushComments ||
      preferences.pushReactions !== initialRef.current.pushReactions ||
      preferences.pushAddToCollection !== initialRef.current.pushAddToCollection
    )
  }, [preferences])

  const handleToggle = (key: keyof NotificationState) => (next: boolean) => {
    setPreferences((prev) => (prev ? { ...prev, [key]: next } : null))
  }

  const handleReset = () => {
    if (initialRef.current) {
      setPreferences(initialRef.current)
    }
  }

  const handleSave = () => {
    if (preferences) {
      saveMutation.mutate(preferences)
    }
  }

  const saving = saveMutation.isPending
  const disabled = isLoading || saving || preferences === null

  if (error) {
    return (
      <div className="space-y-6">
        <p className="text-sm text-destructive">
          {t('common.error') || 'Не удалось загрузить настройки.'}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <SettingsSection>
        <div className="space-y-1">
          <SettingsRow
            label={t('settings.notifications.commentsOnArticles')}
            toggle={{
              value: preferences?.pushComments ?? true,
              onChange: handleToggle('pushComments'),
              disabled,
            }}
            separator
          />
          <SettingsRow
            label={t('settings.notifications.reactions')}
            toggle={{
              value: preferences?.pushReactions ?? true,
              onChange: handleToggle('pushReactions'),
              disabled,
            }}
            separator
          />
          <SettingsRow
            label={t('settings.notifications.addToCollection')}
            toggle={{
              value: preferences?.pushAddToCollection ?? true,
              onChange: handleToggle('pushAddToCollection'),
              disabled,
            }}
          />
        </div>
      </SettingsSection>

      <div className="flex gap-2 justify-end">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleReset}
          disabled={!hasChanges || disabled}
        >
          {t('common.reset')}
        </Button>
        <Button
          size="sm"
          onClick={handleSave}
          disabled={!hasChanges || disabled}
          className="gap-2"
        >
          {saving && <CircleNotch size={14} className="animate-spin" />}
          {t('common.save')}
        </Button>
      </div>
    </div>
  )
}
