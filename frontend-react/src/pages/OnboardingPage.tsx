import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/authStore'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { toast } from 'sonner'
import { supabase as supabaseClient } from '@/lib/supabase'
import { uploadImage } from '@/lib/upload'
import { getCurrentUser } from '@/api/auth'
import { logger } from '@/lib/logger'
import { getHubGroupsWithHubs, setHubSubscriptions, hubsQueryOptions } from '@/api/hubs'
import { queryKeys } from '@/lib/queryConstants'
import { useTranslation } from '@/hooks/useTranslation'
import { HubSubscriptionList } from '@/components/community/HubSubscriptionList'
import { Skeleton } from '@/components/ui/skeleton'
import { useRealmsQuery } from '@/hooks/useRealm'
import { REALMS, setLastRealmSlug, type RealmSlug } from '@/lib/realms'
import { NICKNAME_MIN_LENGTH, NICKNAME_MAX_LENGTH, PROFILE_TAG_MAX_LENGTH } from '@/lib/profile-constants'
import { ArrowRight } from '@phosphor-icons/react'

type Step = 0 | 1 | 2

export default function OnboardingPage() {
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const { t } = useTranslation()
  const setUser = useAuthStore((s) => s.setUser)
  const authUser = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const { data: realms } = useRealmsQuery()

  /** Step 0: selected realm (IT / Science / Life); required before profile step. */
  const [selectedRealmSlug, setSelectedRealmSlug] = useState<RealmSlug>('it')
  const [step, setStep] = useState<Step>(0)
  const [nickname, setNickname] = useState('')
  const [tag, setTag] = useState('')
  const [bio, setBio] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  /** Step 2: selected hub IDs */
  const [selectedHubIds, setSelectedHubIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!authUser) {
      navigate('/auth', { replace: true })
    }
  }, [authUser, navigate])

  const isValid = useMemo(() => {
    // Разрешаем сохранить, если заполнен никнейм (тег опционален)
    return nickname.trim().length >= NICKNAME_MIN_LENGTH
  }, [nickname])

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setAvatarFile(file)
    if (file) {
      const url = URL.createObjectURL(file)
      setAvatarPreview(url)
    } else {
      setAvatarPreview(null)
    }
  }

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setCoverFile(file)
    if (file) {
      const url = URL.createObjectURL(file)
      setCoverPreview(url)
    } else {
      setCoverPreview(null)
    }
  }

  const uploadIfNeeded = async (file: File | null, bucket: 'avatars' | 'covers') => {
    if (!file) return null
    const { url } = await uploadImage(file, bucket)
    return url
  }

  const handleSubmit = async () => {
    if (!isValid) {
      toast.error(t('onboarding.fillRequiredFields'))
      return
    }

    const nicknameTrimmed = nickname.trim()
    if (nicknameTrimmed.length > NICKNAME_MAX_LENGTH) {
      toast.error(t('settings.profile.nicknameTooLong'))
      return
    }

    setIsSubmitting(true)
    try {
      const tagTrimmed = tag.trim()
      const bioValue = bio.trim()

      const [avatarUrl, coverUrl] = await Promise.all([
        uploadIfNeeded(avatarFile, 'avatars'),
        uploadIfNeeded(coverFile, 'covers'),
      ])

      const realmId = realms?.find((r) => r.slug === selectedRealmSlug)?.id ?? null
      await updateProfile(
        {
          username: nicknameTrimmed,
          bio: bioValue || undefined,
          avatar: avatarUrl || undefined,
          coverImage: coverUrl || undefined,
          tag: tagTrimmed,
        },
        authUser?.uuid || (authUser as any)?.id,
        realmId ?? undefined
      )

      // Do not set confirmed yet — wait for step 2 (hubs) or "Later"
      const currentUser = await getCurrentUser()
      if (currentUser) {
        setUser(currentUser)
      }

      toast.success(t('onboarding.profileSaved'))
      setStep(2)
    } catch (error: any) {
      logger.error('Onboarding submit failed', error)
      toast.error(error?.message || t('onboarding.failedToSaveProfile'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const markConfirmedAndNavigate = async () => {
    const profileId =
      authUser?.uuid || (authUser as any)?.id
    if (profileId) {
      await supabaseClient
        .from('profiles')
        .update({ confirmed: true })
        .eq('id', profileId)
    }
    const u = useAuthStore.getState().user
    if (u) setUser({ ...u, confirmed: true })
    
    try {
      await supabaseClient.auth.updateUser({ data: { onboarding_completed: true } })
    } catch (err) {
      logger.warn('Failed to set onboarding flag in user metadata', err)
    }
    queryClient.invalidateQueries({ queryKey: queryKeys.subscribedHubIdsPrefix() })
    queryClient.invalidateQueries({ queryKey: queryKeys.hubGroupsWithHubsPrefix() })
    setLastRealmSlug(selectedRealmSlug)
    navigate(`/${selectedRealmSlug}/community/articles`, { replace: true })
  }

  const handleLater = () => {
    markConfirmedAndNavigate()
  }

  const handleSaveHubs = async () => {
    setIsSubmitting(true)
    try {
      await setHubSubscriptions(Array.from(selectedHubIds))
      toast.success(t('onboarding.subscriptionsSaved'))
      await markConfirmedAndNavigate()
    } catch (err: any) {
      logger.error('Onboarding save hubs failed', err)
      toast.error(err?.message || t('onboarding.failedToSaveSubscriptions'))
    } finally {
      setIsSubmitting(false)
    }
  }

  // На онбординге намеренно показываем глобальный список хабов без привязки к конкретному реалму.
  // В отличие от страниц фида/редактора, здесь пользователь выбирает общие интересы.
  const { data: hubGroups = [], isLoading: hubsLoading } = useQuery({
    queryKey: queryKeys.hubGroupsWithHubs(undefined),
    queryFn: getHubGroupsWithHubs,
    ...hubsQueryOptions,
    enabled: step === 2,
  })

  const toggleHub = (hubId: string) => {
    setSelectedHubIds((prev) => {
      const next = new Set(prev)
      if (next.has(hubId)) next.delete(hubId)
      else next.add(hubId)
      return next
    })
  }

  if (step === 0) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-10">
        <h1 className="text-2xl font-semibold text-foreground mb-1">{t('realmPicker.title')}</h1>
        <p className="text-muted-foreground mb-8">{t('realmPicker.subtitle')}</p>
        <div className="grid gap-4 w-full max-w-md sm:grid-cols-3">
          {REALMS.map((realm) => (
            <button
              key={realm.slug}
              type="button"
              className="p-6 cursor-pointer transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring text-left rounded-xl border bg-card text-card-foreground shadow"
              onClick={() => {
                setSelectedRealmSlug(realm.slug)
                setStep(1)
              }}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">{t(`realms.${realm.slug}`)}</span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (step === 2) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-2xl">
          <Card className="p-6 sm:p-8 bg-muted/30 border-border">
            <h1 className="text-xl sm:text-2xl font-semibold mb-2">{t('onboarding.chooseTopics')}</h1>
            <p className="text-sm text-muted-foreground mb-6">{t('feedSettings.description')}</p>
            {hubsLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : (
              <HubSubscriptionList
                groups={hubGroups}
                getIsSubscribed={(hub) => selectedHubIds.has(hub.id)}
                onToggle={toggleHub}
                disabled={isSubmitting}
              />
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="outline" onClick={handleLater} disabled={isSubmitting}>
                {t('onboarding.later')}
              </Button>
              <Button onClick={handleSaveHubs} disabled={isSubmitting}>
                {isSubmitting ? t('common.saving') : t('common.save')}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-4xl">
        <Card className="p-6 sm:p-8 bg-muted/30 border-border">
          <h1 className="text-xl sm:text-2xl font-semibold mb-2">{t('onboarding.welcome')}</h1>
          <p className="text-sm text-muted-foreground mb-6">
            {t('onboarding.welcomeDescription')}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="onboarding-nickname">{t('settings.profile.nickname')}</Label>
                <Input
                  id="onboarding-nickname"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder={t('settings.profile.nicknamePlaceholder')}
                  maxLength={NICKNAME_MAX_LENGTH}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="onboarding-tag">{t('settings.profile.tag')}</Label>
                <Input
                  id="onboarding-tag"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder={t('settings.profile.tagPlaceholder')}
                  maxLength={PROFILE_TAG_MAX_LENGTH}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="onboarding-bio">{t('settings.profile.bio')}</Label>
                <Textarea
                  id="onboarding-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={t('settings.profile.bioPlaceholder')}
                  rows={4}
                />
              </div>

            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label>{t('settings.profile.avatar')}</Label>
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 aspect-square rounded-full border bg-muted flex items-center justify-center overflow-hidden shrink-0">
                      {avatarPreview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={avatarPreview}
                          alt="avatar preview"
                          className="h-full w-full object-cover rounded-full"
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground text-center leading-tight px-1">
                          {t('settings.profile.noAvatar')}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        disabled={isSubmitting}
                        className="cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label>{t('settings.profile.cover')}</Label>
                  <div className="w-full h-28 rounded-md border bg-muted overflow-hidden flex items-center justify-center">
                    {coverPreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={coverPreview} alt="cover preview" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-sm text-muted-foreground">{t('settings.profile.noCover')}</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleCoverChange}
                      disabled={isSubmitting}
                      className="cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <Button onClick={handleSubmit} disabled={!isValid || isSubmitting} className="w-full sm:w-auto">
              {isSubmitting ? t('common.saving') : t('common.saveAndContinue')}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}

