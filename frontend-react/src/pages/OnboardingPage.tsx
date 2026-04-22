import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/authStore'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { supabase as supabaseClient } from '@/lib/supabase'
import { uploadImage } from '@/lib/upload'
import { getCurrentUser } from '@/api/auth'
import { updateProfile } from '@/api/profile'
import { logger } from '@/lib/logger'
import { getHubGroupsWithHubs, setHubSubscriptions, hubsQueryOptions } from '@/api/hubs'
import { queryKeys } from '@/lib/queryConstants'
import { useTranslation } from '@/hooks/useTranslation'
import { HubSubscriptionList } from '@/components/community/HubSubscriptionList'
import { Skeleton } from '@/components/ui/skeleton'
import { useRealmsQuery } from '@/hooks/useRealm'
import { REALMS, setLastRealmSlug, type RealmSlug } from '@/lib/realms'
import { USERNAME_MIN_LENGTH, USERNAME_MAX_LENGTH, PROFILE_TAG_MIN_LENGTH, PROFILE_TAG_MAX_LENGTH } from '@/lib/profile-constants'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { DiceFive } from '@phosphor-icons/react'
import { OnboardingHubsSelector } from '@/components/onboarding/OnboardingHubsSelector'
import { OnboardingProfileImages } from '@/components/onboarding/OnboardingProfileImages'

type Step = 0 | 1 | 2 | 3

export default function OnboardingPage() {
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const { t } = useTranslation()
  const setUser = useAuthStore((s) => s.setUser)
  const authUser = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const { data: realms } = useRealmsQuery()

  /** Step 0: selected realm (IT / Science / Life); null until user picks one (blocks "Далее"). */
  const [selectedRealmSlug, setSelectedRealmSlug] = useState<RealmSlug | null>(null)
  const [step, setStep] = useState<Step>(0)
  const [username, setUsername] = useState('')
  const [tag, setTag] = useState('')
  const [bio, setBio] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [coverUrl, setCoverUrl] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  /** Step 2: selected hub IDs */
  const [selectedHubIds, setSelectedHubIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!authUser) {
      navigate('/auth', { replace: true })
    }
  }, [authUser, navigate])

  const tagRegex = useMemo(() => new RegExp(`^[a-zA-Z0-9_]{${PROFILE_TAG_MIN_LENGTH},${PROFILE_TAG_MAX_LENGTH}}$`), [])

  const isValid = useMemo(() => {
    const trimmedTag = tag.trim()
    return username.trim().length >= USERNAME_MIN_LENGTH && tagRegex.test(trimmedTag)
  }, [username, tag, tagRegex])

  const generateTag = useCallback(async () => {
    try {
      const adjectives = ['cool', 'fast', 'wild', 'dark', 'star', 'moon', 'fire', 'ice', 'sky', 'sun', 'red', 'neo', 'pro', 'top', 'new', 'zen', 'arc', 'hex', 'vox', 'nova']
      const nouns = ['wolf', 'fox', 'cat', 'bear', 'hawk', 'lion', 'rune', 'byte', 'node', 'wave', 'flux', 'echo', 'mist', 'bolt', 'dash', 'fury', 'glow', 'haze', 'jade', 'kite']
      for (let attempt = 0; attempt < 20; attempt++) {
        const adj = adjectives[Math.floor(Math.random() * adjectives.length)]
        const noun = nouns[Math.floor(Math.random() * nouns.length)]
        const num = Math.floor(Math.random() * 100)
        const candidate = `${adj}${noun}${num}`
        if (candidate.length >= PROFILE_TAG_MIN_LENGTH && candidate.length <= PROFILE_TAG_MAX_LENGTH) {
          const { data } = await supabaseClient
            .from('profiles')
            .select('id')
            .eq('tag', candidate)
            .maybeSingle()
          if (!data) {
            setTag(candidate)
            return
          }
        }
      }
      // Fallback: uuid-based
      const { data: { session } } = await supabaseClient.auth.getSession()
      const uid = session?.user?.id || ''
      const fallback = `user_${uid.slice(0, 8)}`
      setTag(fallback)
    } catch {
      // fallback silent
    }
  }, [])

  const uploadIfNeeded = async (file: File | null, bucket: 'avatars' | 'covers') => {
    if (!file) return null
    const { url } = await uploadImage(file, bucket)
    return url
  }

  const handleSubmitProfile = async () => {
    if (!isValid) {
      toast.error(t('onboarding.fillRequiredFields'))
      return
    }

    const usernameTrimmed = username.trim()
    if (usernameTrimmed.length > USERNAME_MAX_LENGTH) {
      toast.error(t('settings.profile.usernameTooLong'))
      return
    }

    setIsSubmitting(true)
    try {
      const tagTrimmed = tag.trim()
      if (!tagRegex.test(tagTrimmed)) {
        toast.error(t('settings.profile.tagValidationError'))
        setIsSubmitting(false)
        return
      }
      const bioValue = bio.trim()
      const realmId = realms?.find((r) => r.slug === (selectedRealmSlug ?? 'it'))?.id ?? null

      await updateProfile(
        {
          username: usernameTrimmed,
          bio: bioValue || undefined,
          tag: tagTrimmed,
        },
        authUser?.uuid || (authUser as any)?.id,
        realmId ?? undefined
      )

      const currentUser = await getCurrentUser()
      if (currentUser) {
        setUser(currentUser)
      }

      toast.success(t('onboarding.profileSaved'))
      setStep(2)
    } catch (error: any) {
      logger.error('Onboarding submit profile failed', error)
      const code = error?.code
      if (code === 'TAG_VALIDATION') {
        toast.error(t('settings.profile.tagValidationError'))
      } else if (code === 'TAG_TAKEN') {
        toast.error(t('settings.profile.tagTaken'))
      } else {
        toast.error(error?.message || t('onboarding.failedToSaveProfile'))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmitImages = async () => {
    setIsSubmitting(true)
    try {
      let finalAvatarUrl: string | undefined
      let finalCoverUrl: string | undefined

      if (avatarFile) {
        const { url } = await uploadImage(avatarFile, 'avatars')
        finalAvatarUrl = url
      } else if (avatarUrl || (avatarPreview?.startsWith('http') && avatarPreview)) {
        finalAvatarUrl = avatarUrl || avatarPreview!
      }

      if (coverFile) {
        const { url } = await uploadImage(coverFile, 'covers')
        finalCoverUrl = url
      } else if (coverUrl || (coverPreview?.startsWith('http') && coverPreview)) {
        finalCoverUrl = coverUrl || coverPreview!
      }

      if (finalAvatarUrl !== undefined || finalCoverUrl !== undefined) {
        const realmId = realms?.find((r) => r.slug === (selectedRealmSlug ?? 'it'))?.id ?? null
        await updateProfile(
          {
            avatar: finalAvatarUrl,
            coverImage: finalCoverUrl,
          },
          authUser?.uuid || (authUser as any)?.id,
          realmId ?? undefined
        )
      }

      const currentUser = await getCurrentUser()
      if (currentUser) {
        setUser(currentUser)
      }

      toast.success(t('onboarding.profileSaved'))
      setStep(3)
    } catch (error: any) {
      logger.error('Onboarding submit images failed', error)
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
    setLastRealmSlug(selectedRealmSlug ?? 'it')
    navigate(`/${selectedRealmSlug ?? 'it'}/community/articles`, { replace: true })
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

  const effectiveRealmSlug = selectedRealmSlug ?? 'it'
  const realmIdForHubs = realms?.find((r) => r.slug === effectiveRealmSlug)?.id ?? null
  const { data: hubGroups = [], isLoading: hubsLoading } = useQuery({
    queryKey: queryKeys.hubGroupsWithHubs(effectiveRealmSlug),
    queryFn: () => getHubGroupsWithHubs(realmIdForHubs ?? undefined),
    ...hubsQueryOptions,
    enabled: step === 3 && realmIdForHubs != null,
  })

  const toggleHub = (hubId: string) => {
    setSelectedHubIds((prev) => {
      const next = new Set(prev)
      if (next.has(hubId)) next.delete(hubId)
      else next.add(hubId)
      return next
    })
  }

  const totalSteps = 4

  if (step === 0) {
    return (
      <OnboardingLayout
        stepIndex={0}
        totalSteps={totalSteps}
        title={t('realmPicker.title')}
        subtitle={t('realmPicker.subtitle')}
        footer={(
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => selectedRealmSlug != null && setStep(1)}
              disabled={selectedRealmSlug === null}
            >
              {t('common.next')}
            </Button>
          </div>
        )}
      >
        <div className="grid gap-4 w-full sm:grid-cols-3">
          {REALMS.map((realm) => {
            const isSelected = selectedRealmSlug === realm.slug
            return (
              <button
                key={realm.slug}
                type="button"
                className={`flex flex-col justify-between rounded-[var(--radius-lg)] border-2 px-5 py-5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[120px] ${
                  isSelected
                    ? 'border-primary bg-primary/10 shadow-sm'
                    : 'border-border/70 bg-surface-subtle/80 hover:border-border hover:bg-surface-hover/80'
                }`}
                onClick={() => setSelectedRealmSlug(realm.slug)}
              >
                <h3 className="text-base font-semibold text-foreground mb-2">
                  {t(`realms.${realm.slug}`)}
                </h3>
                <p className="text-sm text-muted-foreground leading-snug">
                  {t(`forumLanding.realms.${realm.slug}.description`)}
                </p>
              </button>
            )
          })}
        </div>
      </OnboardingLayout>
    )
  }

  if (step === 2) {
    return (
      <OnboardingLayout
        stepIndex={2}
        totalSteps={totalSteps}
        title={t('onboarding.profileImages')}
        subtitle={t('onboarding.profileImagesDescription')}
        footer={(
          <div className="flex flex-wrap gap-3 justify-between sm:justify-end">
            <div className="flex flex-wrap gap-3">
              <Button
                variant="ghost"
                type="button"
                onClick={() => setStep(1)}
                disabled={isSubmitting}
              >
                {t('common.back')}
              </Button>
              <Button
                variant="outline"
                type="button"
                onClick={() => setStep(3)}
                disabled={isSubmitting}
              >
                {t('onboarding.later')}
              </Button>
            </div>
            <Button onClick={handleSubmitImages} disabled={isSubmitting}>
              {isSubmitting ? t('common.saving') : t('common.saveAndContinue')}
            </Button>
          </div>
        )}
      >
        <OnboardingProfileImages
          nickname={nickname}
          avatarPreview={avatarPreview}
          coverPreview={coverPreview}
          onAvatarChange={(file, previewOrUrl) => {
            setAvatarFile(file)
            setAvatarPreview(previewOrUrl)
            setAvatarUrl(previewOrUrl?.startsWith('http') ? previewOrUrl : null)
          }}
          onCoverChange={(file, previewOrUrl) => {
            setCoverFile(file)
            setCoverPreview(previewOrUrl)
            setCoverUrl(previewOrUrl?.startsWith('http') ? previewOrUrl : null)
          }}
          disabled={isSubmitting}
          t={t}
        />
      </OnboardingLayout>
    )
  }

  if (step === 3) {
    return (
      <OnboardingLayout
        stepIndex={3}
        totalSteps={totalSteps}
        title={t('onboarding.chooseTopics')}
        subtitle={t('feedSettings.description')}
        footer={(
          <div className="flex flex-wrap gap-3 justify-between sm:justify-end">
            <div className="flex flex-wrap gap-3">
              <Button
                variant="ghost"
                type="button"
                onClick={() => setStep(2)}
                disabled={isSubmitting}
              >
                {t('common.back')}
              </Button>
              <Button
                variant="outline"
                type="button"
                onClick={handleLater}
                disabled={isSubmitting}
              >
                {t('onboarding.later')}
              </Button>
            </div>
            <Button onClick={handleSaveHubs} disabled={isSubmitting}>
              {isSubmitting ? t('common.saving') : t('common.save')}
            </Button>
          </div>
        )}
      >
        {hubsLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : (
          <OnboardingHubsSelector
            groups={hubGroups}
            selectedHubIds={selectedHubIds}
            onToggle={toggleHub}
            disabled={isSubmitting}
          />
        )}
      </OnboardingLayout>
    )
  }

  return (
    <OnboardingLayout
      stepIndex={1}
      totalSteps={totalSteps}
      title={t('onboarding.welcome')}
      subtitle={t('onboarding.welcomeDescription')}
      footer={(
        <div className="flex flex-wrap gap-3 justify-between sm:justify-end">
          <div className="flex flex-wrap gap-3">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setStep(0)}
              disabled={isSubmitting}
            >
              {t('common.back')}
            </Button>
            <Button
              variant="outline"
              type="button"
              onClick={handleLater}
              disabled={isSubmitting}
            >
              {t('onboarding.later')}
            </Button>
          </div>
          <Button onClick={handleSubmitProfile} disabled={!isValid || isSubmitting}>
            {isSubmitting ? t('common.saving') : t('common.saveAndContinue')}
          </Button>
        </div>
      )}
    >
      <div className="space-y-4">
        <section className="space-y-2">
          <Label htmlFor="onboarding-username" className="text-xs text-muted-foreground">{t('settings.profile.username')}</Label>
          <Input
            id="onboarding-username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={t('settings.profile.usernamePlaceholder')}
            maxLength={USERNAME_MAX_LENGTH}
            className="h-10"
          />
        </section>

        <section className="space-y-2">
          <Label htmlFor="onboarding-tag" className="text-xs text-muted-foreground">
            {t('settings.profile.tag')} <span className="text-destructive">*</span>
          </Label>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground shrink-0">@</span>
            <Input
              id="onboarding-tag"
              value={tag}
              onChange={(e) => setTag(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
              placeholder={t('settings.profile.tagPlaceholder')}
              maxLength={PROFILE_TAG_MAX_LENGTH}
              className="h-10 flex-1 min-w-0"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10 shrink-0"
              onClick={generateTag}
              title={t('onboarding.generateTag')}
            >
              <DiceFive className="h-4 w-4" weight="bold" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">{t('settings.profile.tagHint')}</p>
        </section>

        <section className="space-y-2">
          <Label htmlFor="onboarding-bio" className="text-xs text-muted-foreground">{t('settings.profile.bio')}</Label>
          <Textarea
            id="onboarding-bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={t('settings.profile.bioPlaceholder')}
            rows={4}
            className="min-h-[100px] sm:min-h-[120px] resize-none"
          />
        </section>
      </div>
    </OnboardingLayout>
  )
}

