import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  User,
  Users,
  Briefcase,
  Envelope,
  Globe,
  Sliders,
  CircleNotch,
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/authStore'
import { useProfileDetailsStore, type PreferredContactMethod } from '@/stores/profileDetailsStore'
import { updateUserProfile, getProfileHeader } from '@/api/profile'
import { getCurrentUser } from '@/api/auth'
import { useRealmSlugOrDefault } from '@/hooks/useRealm'
import { useRealmsQuery } from '@/hooks/useRealm'
import { REALMS, type RealmSlug } from '@/lib/realms'
import { uploadImage } from '@/lib/upload'
import { supabase } from '@/lib/supabase'
import { normalizeR2Url, getR2ImageSrc } from '@/lib/r2-url-helper'
import { logger } from '@/lib/logger'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import { ProfilePreviewCard } from '@/components/settings/ProfilePreviewCard'
import { EditProfileModal } from '@/components/settings/EditProfileModal'
import { SocialLinksModal } from '@/components/settings/SocialLinksModal'
import { ProfessionalDetailsModal } from '@/components/settings/ProfessionalDetailsModal'
import { USERNAME_MAX_LENGTH } from '@/lib/profile-constants'

const BIO_LIMIT = 280
const MAX_IMAGE_SIZE = 2 * 1024 * 1024 // 2 МБ

export function ProfileSettings() {
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const realmSlugFromUrl = useRealmSlugOrDefault()
  const { data: realms } = useRealmsQuery()
  const { user, setUser } = useAuthStore((state) => ({
    user: state.user,
    setUser: state.setUser,
  }))
  const { details: profileDetails, setDetails: setProfileDetails } = useProfileDetailsStore((state) => ({
    details: state.details,
    setDetails: state.setDetails,
  }))

  /** Realm whose profile is being edited; user can switch via tabs. */
  const [editingRealmSlug, setEditingRealmSlug] = useState<RealmSlug>(() => realmSlugFromUrl)
  const editingRealmId = realms?.find((r) => r.slug === editingRealmSlug)?.id ?? null

  const { data: profileByRealm } = useQuery({
    queryKey: ['profile', user?.uuid, editingRealmId ?? ''],
    queryFn: () => getProfileHeader(user!.uuid, editingRealmId ?? undefined),
    enabled: !!user?.uuid,
  })

  // Sync form from realm-scoped profile when user switches realm or data loads
  useEffect(() => {
    if (!profileByRealm?.user) return
    const u = profileByRealm.user
    const av = u.avatarUrl ?? null
    const cov = u.coverImageUrl ?? null
    setNickname(u.username ?? '')
    setBio(u.bio ?? '')
    setTag((u as { tag?: string }).tag ?? '')
    if (editingRealmId) {
      setAvatarPreview((prev) => {
        const next = av ? normalizeR2Url(av) || av : (user?.avatar ? normalizeR2Url(user.avatar) || user.avatar : null)
        if (!next && prev) return prev
        return next
      })
    } else {
      setAvatarPreview(av ? normalizeR2Url(av) || av : null)
    }
    setCoverPreview(cov ? normalizeR2Url(cov) || cov : null)
    setAvatarLoadError(false)
  }, [editingRealmSlug, editingRealmId, profileByRealm, user?.avatar])

  // When user navigates to settings in another realm, switch the editing tab to match URL
  useEffect(() => {
    setEditingRealmSlug(realmSlugFromUrl)
  }, [realmSlugFromUrl])

  // Detect mobile
  const [isMobileView, setIsMobileView] = useState(false)
  
  useEffect(() => {
    const checkMobile = () => setIsMobileView(window.innerWidth < 768)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Modal states
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false)
  const [isSocialLinksOpen, setIsSocialLinksOpen] = useState(false)
  const [isProfessionalOpen, setIsProfessionalOpen] = useState(false)

  // Basic profile state
  const [nickname, setNickname] = useState(user?.username ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [tag, setTag] = useState((user as any)?.tag ?? '')
  const [avatarPreview, setAvatarPreview] = useState<string | null>(user?.avatar ?? null)
  const [coverPreview, setCoverPreview] = useState<string | null>(user?.coverImage ?? null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [avatarRemoved, setAvatarRemoved] = useState(false)
  const [coverRemoved, setCoverRemoved] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [coverUrl, setCoverUrl] = useState<string | null>(null)
  const [avatarLoadError, setAvatarLoadError] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Contact & Social state
  const [firstName, setFirstName] = useState(user?.firstName ?? '')
  const [lastName, setLastName] = useState(user?.lastName ?? '')
  const [contactEmail, setContactEmail] = useState(profileDetails.contactEmail || '')
  const [website, setWebsite] = useState(profileDetails.website || user?.website || '')
  const [locationValue, setLocationValue] = useState(profileDetails.location || user?.location || '')
  const [discordHandle, setDiscordHandle] = useState(profileDetails.social.discord ?? '')
  const [telegramHandle, setTelegramHandle] = useState(profileDetails.social.telegram ?? '')
  const [twitterHandle, setTwitterHandle] = useState(profileDetails.social.twitter ?? '')
  const [githubHandle, setGithubHandle] = useState(profileDetails.social.github ?? '')
  const [vkHandle, setVkHandle] = useState(profileDetails.social.vk ?? '')
  const [whatsappHandle, setWhatsappHandle] = useState(profileDetails.social.whatsapp ?? '')
  const [contactSaving, setContactSaving] = useState(false)

  // Professional state
  const [headline, setHeadline] = useState(profileDetails.headline)
  const [availability, setAvailability] = useState(profileDetails.availability)
  const [currentRole, setCurrentRole] = useState(profileDetails.currentRole)
  const [currentCompany, setCurrentCompany] = useState(profileDetails.currentCompany)
  const [experienceLevel, setExperienceLevel] = useState(profileDetails.yearsExperience)
  const [timezone, setTimezone] = useState(profileDetails.timezone)
  const [pronouns, setPronouns] = useState(profileDetails.pronouns)
  const [languages, setLanguages] = useState(profileDetails.languages)
  const [focusAreas, setFocusAreas] = useState(profileDetails.focusAreas)
  const [currentlyLearning, setCurrentlyLearning] = useState(profileDetails.currentlyLearning)
  const [openToMentoring, setOpenToMentoring] = useState(profileDetails.openToMentoring)
  const [openToConsulting, setOpenToConsulting] = useState(profileDetails.openToConsulting)
  const [openToSpeaking, setOpenToSpeaking] = useState(profileDetails.openToSpeaking)
  const [preferredContactMethod, setPreferredContactMethod] = useState<PreferredContactMethod>(profileDetails.preferredContactMethod)
  const [newsletterName, setNewsletterName] = useState(profileDetails.newsletterName)
  const [newsletterUrl, setNewsletterUrl] = useState(profileDetails.newsletterUrl)
  const [officeHours, setOfficeHours] = useState(profileDetails.officeHours)
  const [collaborationNotes, setCollaborationNotes] = useState(profileDetails.collaborationNotes)
  const [professionalSaving, setProfessionalSaving] = useState(false)

  // Initial values refs
  const initialNickname = user?.username ?? ''
  const initialBio = user?.bio ?? ''
  const initialTag = (user as any)?.tag ?? ''
  
  const contactInitialRef = useRef({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    contactEmail: profileDetails.contactEmail || '',
    website: profileDetails.website || user?.website || '',
    location: profileDetails.location || user?.location || '',
  })
  
  const socialInitialRef = useRef({
    discordHandle: profileDetails.social.discord ?? '',
    telegramHandle: profileDetails.social.telegram ?? '',
    twitterHandle: profileDetails.social.twitter ?? '',
    githubHandle: profileDetails.social.github ?? '',
    vkHandle: profileDetails.social.vk ?? '',
    whatsappHandle: profileDetails.social.whatsapp ?? '',
  })
  
  const professionalInitialRef = useRef({
    headline: profileDetails.headline,
    availability: profileDetails.availability,
    currentRole: profileDetails.currentRole,
    currentCompany: profileDetails.currentCompany,
    experienceLevel: profileDetails.yearsExperience,
    timezone: profileDetails.timezone,
    pronouns: profileDetails.pronouns,
    languages: profileDetails.languages,
    focusAreas: profileDetails.focusAreas,
    currentlyLearning: profileDetails.currentlyLearning,
    openToMentoring: profileDetails.openToMentoring,
    openToConsulting: profileDetails.openToConsulting,
    openToSpeaking: profileDetails.openToSpeaking,
    preferredContactMethod: profileDetails.preferredContactMethod,
    newsletterName: profileDetails.newsletterName,
    newsletterUrl: profileDetails.newsletterUrl,
    officeHours: profileDetails.officeHours,
    collaborationNotes: profileDetails.collaborationNotes,
  })

  // Profile images are synced from profileByRealm in the effect above

  // Get avatar color
  const getAvatarColor = (nickname: string) => {
    const colors = [
      'bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-rose-500',
      'bg-indigo-500', 'bg-red-500', 'bg-amber-500', 'bg-teal-500',
      'bg-orange-500', 'bg-cyan-500', 'bg-violet-500', 'bg-lime-500',
      'bg-pink-500', 'bg-sky-500', 'bg-fuchsia-500',
    ]
    if (!nickname || nickname.trim() === '') return colors[0]
    const trimmed = nickname.trim().toLowerCase()
    let hash = 0
    for (let i = 0; i < trimmed.length; i++) {
      const char = trimmed.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash
    }
    hash += trimmed.length * 31
    const index = Math.abs(hash) % colors.length
    return colors[index]
  }

  // Upload image helper — avatars use unified uploadImage, covers go to Supabase Storage directly
  const uploadProfileImage = async (file: File, folder: 'avatars' | 'covers' = 'avatars'): Promise<string> => {
    if (folder === 'covers') {
      const userId = user?.uuid || ''
      const filePath = `covers/${userId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${file.name.split('.').pop() || 'jpg'}`
      const { error: uploadError } = await supabase.storage
        .from('aetheris_banner')
        .upload(filePath, file, { cacheControl: '3600', upsert: false })
      if (uploadError) throw uploadError
      const { data: urlData } = supabase.storage.from('aetheris_banner').getPublicUrl(filePath)
      if (!urlData?.publicUrl) throw new Error('Failed to get public URL')
      return urlData.publicUrl
    }
    let lastError: any = null
    const maxRetries = 3
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const result = await uploadImage(file, folder)
        return result.url
      } catch (error: any) {
        lastError = error
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt))
        }
      }
    }
    throw lastError || new Error('Failed to upload image')
  }

  // Save basic profile
  const handleSaveBasicProfile = async () => {
    if (!user) return

    // Avoid saving to global profiles when in realm context but realms not loaded yet (race)
    const isRealmTab = REALMS.some((r) => r.slug === editingRealmSlug)
    if (isRealmTab && realms === undefined) {
      toast.info(t('settings.profile.waitForRealms'))
      return
    }

    const trimmedNickname = nickname.trim()
    if (trimmedNickname.length < 3) {
      toast.error(t('settings.profile.nicknameTooShort'))
      return
    }
    if (trimmedNickname.length > USERNAME_MAX_LENGTH) {
      toast.error(t('settings.profile.nicknameTooLong'))
      return
    }

    const trimmedTag = tag.trim()
    if (trimmedTag.length > 0 && !/^[a-zA-Z0-9_]{3,24}$/.test(trimmedTag)) {
      toast.error(t('settings.profile.tagValidationError'))
      return
    }

    if (bio.length > BIO_LIMIT) {
      toast.error(t('settings.profile.bioTooLong'))
      return
    }

    setIsSaving(true)

    try {
      let finalAvatarUrl: string | undefined
      let finalCoverImageUrl: string | undefined

      if (avatarFile) {
        finalAvatarUrl = await uploadProfileImage(avatarFile, 'avatars')
      } else if (avatarUrl) {
        finalAvatarUrl = avatarUrl
      } else if (avatarRemoved) {
        finalAvatarUrl = undefined
      } else if (avatarPreview && avatarPreview.startsWith('http')) {
        finalAvatarUrl = avatarPreview
      }

      if (coverFile) {
        finalCoverImageUrl = await uploadProfileImage(coverFile, 'covers')
      } else if (coverUrl) {
        finalCoverImageUrl = coverUrl
      } else if (coverRemoved) {
        finalCoverImageUrl = undefined
      } else if (coverPreview && (coverPreview.startsWith('http') || coverPreview.startsWith('data:'))) {
        finalCoverImageUrl = coverPreview
      }

      await updateUserProfile(
        {
          username: trimmedNickname,
          bio: bio.trim() || undefined,
          avatar: finalAvatarUrl,
          coverImage: finalCoverImageUrl,
          tag: trimmedTag || undefined,
        },
        editingRealmId
      )

      const currentUser = await getCurrentUser()
      if (currentUser) {
        setUser(currentUser)
      }

      if (currentUser) {
        setAvatarFile(null)
        setCoverFile(null)
        setAvatarRemoved(false)
        setCoverRemoved(false)
        setNickname(currentUser.username)
        setBio(currentUser.bio ?? '')
        setAvatarPreview(currentUser.avatar ?? null)
        setCoverPreview(currentUser.coverImage ?? null)
      }

      if (user.uuid) {
        await queryClient.invalidateQueries({ queryKey: ['profile', user.uuid, editingRealmId ?? ''] })
      }

      toast.success(t('settings.profile.profileUpdated'))
      
      setIsEditProfileOpen(false)
    } catch (error: unknown) {
      logger.error('Failed to update profile', error)
      const code = (error as { code?: string })?.code
      if (code === 'TAG_VALIDATION') {
        toast.error(t('settings.profile.tagValidationError'))
      } else if (code === 'TAG_TAKEN') {
        toast.error(t('settings.profile.tagTaken'))
      } else {
        toast.error(t('settings.profile.profileUpdateFailed'))
      }
    } finally {
      setIsSaving(false)
    }
  }

  // Save contact & social
  const handleSaveContactAndSocial = async () => {
    setContactSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 500))
    
    contactInitialRef.current = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      contactEmail: contactEmail.trim(),
      website: website.trim(),
      location: locationValue.trim(),
    }
    
    socialInitialRef.current = {
      discordHandle: discordHandle.trim(),
      telegramHandle: telegramHandle.trim(),
      twitterHandle: twitterHandle.trim(),
      githubHandle: githubHandle.trim(),
      vkHandle: vkHandle.trim(),
      whatsappHandle: whatsappHandle.trim(),
    }
    
    setProfileDetails({
      contactEmail: contactInitialRef.current.contactEmail,
      website: contactInitialRef.current.website,
      location: contactInitialRef.current.location,
      social: {
        discord: socialInitialRef.current.discordHandle,
        telegram: socialInitialRef.current.telegramHandle,
        twitter: socialInitialRef.current.twitterHandle,
        github: socialInitialRef.current.githubHandle,
        vk: socialInitialRef.current.vkHandle,
        whatsapp: socialInitialRef.current.whatsappHandle,
      },
    })
    
    setContactSaving(false)
    toast.success(t('settings.profile.contactDetailsSaved'))
    setIsSocialLinksOpen(false)
  }

  // Save professional
  const handleSaveProfessional = async () => {
    setProfessionalSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 500))
    
    professionalInitialRef.current = {
      headline: headline.trim(),
      availability: availability.trim(),
      currentRole: currentRole.trim(),
      currentCompany: currentCompany.trim(),
      experienceLevel: experienceLevel.trim(),
      timezone: timezone.trim(),
      pronouns: pronouns.trim(),
      languages: languages.trim(),
      focusAreas: focusAreas.trim(),
      currentlyLearning: currentlyLearning.trim(),
      openToMentoring,
      openToConsulting,
      openToSpeaking,
      preferredContactMethod,
      newsletterName: newsletterName.trim(),
      newsletterUrl: newsletterUrl.trim(),
      officeHours: officeHours.trim(),
      collaborationNotes: collaborationNotes.trim(),
    }
    
    setProfileDetails({
      headline: professionalInitialRef.current.headline,
      availability: professionalInitialRef.current.availability,
      currentRole: professionalInitialRef.current.currentRole,
      currentCompany: professionalInitialRef.current.currentCompany,
      yearsExperience: professionalInitialRef.current.experienceLevel,
      timezone: professionalInitialRef.current.timezone,
      pronouns: professionalInitialRef.current.pronouns,
      languages: professionalInitialRef.current.languages,
      focusAreas: professionalInitialRef.current.focusAreas,
      currentlyLearning: professionalInitialRef.current.currentlyLearning,
      openToMentoring: professionalInitialRef.current.openToMentoring,
      openToConsulting: professionalInitialRef.current.openToConsulting,
      openToSpeaking: professionalInitialRef.current.openToSpeaking,
      preferredContactMethod: professionalInitialRef.current.preferredContactMethod,
      newsletterName: professionalInitialRef.current.newsletterName,
      newsletterUrl: professionalInitialRef.current.newsletterUrl,
      officeHours: professionalInitialRef.current.officeHours,
      collaborationNotes: professionalInitialRef.current.collaborationNotes,
    })
    
    setProfessionalSaving(false)
    toast.success(t('settings.profile.professionalProfileSaved'))
    setIsProfessionalOpen(false)
  }

  // Reset handlers
  const handleResetContact = () => {
    setFirstName(contactInitialRef.current.firstName)
    setLastName(contactInitialRef.current.lastName)
    setContactEmail(contactInitialRef.current.contactEmail)
    setWebsite(contactInitialRef.current.website)
    setLocationValue(contactInitialRef.current.location)
    setDiscordHandle(socialInitialRef.current.discordHandle)
    setTelegramHandle(socialInitialRef.current.telegramHandle)
    setTwitterHandle(socialInitialRef.current.twitterHandle)
    setGithubHandle(socialInitialRef.current.githubHandle)
    setVkHandle(socialInitialRef.current.vkHandle)
    setWhatsappHandle(socialInitialRef.current.whatsappHandle)
  }

  const handleResetProfessional = () => {
    setHeadline(professionalInitialRef.current.headline)
    setAvailability(professionalInitialRef.current.availability)
    setCurrentRole(professionalInitialRef.current.currentRole)
    setCurrentCompany(professionalInitialRef.current.currentCompany)
    setExperienceLevel(professionalInitialRef.current.experienceLevel)
    setTimezone(professionalInitialRef.current.timezone)
    setPronouns(professionalInitialRef.current.pronouns)
    setLanguages(professionalInitialRef.current.languages)
    setFocusAreas(professionalInitialRef.current.focusAreas)
    setCurrentlyLearning(professionalInitialRef.current.currentlyLearning)
    setOpenToMentoring(professionalInitialRef.current.openToMentoring)
    setOpenToConsulting(professionalInitialRef.current.openToConsulting)
    setOpenToSpeaking(professionalInitialRef.current.openToSpeaking)
    setPreferredContactMethod(professionalInitialRef.current.preferredContactMethod)
    setNewsletterName(professionalInitialRef.current.newsletterName)
    setNewsletterUrl(professionalInitialRef.current.newsletterUrl)
    setOfficeHours(professionalInitialRef.current.officeHours)
    setCollaborationNotes(professionalInitialRef.current.collaborationNotes)
  }

  // Check for changes
  const contactHasChanges =
    firstName.trim() !== contactInitialRef.current.firstName ||
    lastName.trim() !== contactInitialRef.current.lastName ||
    contactEmail.trim() !== contactInitialRef.current.contactEmail ||
    website.trim() !== contactInitialRef.current.website ||
    locationValue.trim() !== contactInitialRef.current.location ||
    discordHandle.trim() !== socialInitialRef.current.discordHandle ||
    telegramHandle.trim() !== socialInitialRef.current.telegramHandle ||
    twitterHandle.trim() !== socialInitialRef.current.twitterHandle ||
    githubHandle.trim() !== socialInitialRef.current.githubHandle ||
    vkHandle.trim() !== socialInitialRef.current.vkHandle ||
    whatsappHandle.trim() !== socialInitialRef.current.whatsappHandle

  const professionalHasChanges =
    headline.trim() !== professionalInitialRef.current.headline ||
    availability.trim() !== professionalInitialRef.current.availability ||
    currentRole.trim() !== professionalInitialRef.current.currentRole ||
    currentCompany.trim() !== professionalInitialRef.current.currentCompany ||
    experienceLevel.trim() !== professionalInitialRef.current.experienceLevel ||
    timezone.trim() !== professionalInitialRef.current.timezone ||
    pronouns.trim() !== professionalInitialRef.current.pronouns ||
    languages.trim() !== professionalInitialRef.current.languages ||
    focusAreas.trim() !== professionalInitialRef.current.focusAreas ||
    currentlyLearning.trim() !== professionalInitialRef.current.currentlyLearning ||
    openToMentoring !== professionalInitialRef.current.openToMentoring ||
    openToConsulting !== professionalInitialRef.current.openToConsulting ||
    openToSpeaking !== professionalInitialRef.current.openToSpeaking ||
    preferredContactMethod !== professionalInitialRef.current.preferredContactMethod ||
    newsletterName.trim() !== professionalInitialRef.current.newsletterName ||
    newsletterUrl.trim() !== professionalInitialRef.current.newsletterUrl ||
    officeHours.trim() !== professionalInitialRef.current.officeHours ||
    collaborationNotes.trim() !== professionalInitialRef.current.collaborationNotes

  const colorClass = avatarPreview ? 'bg-muted/60' : getAvatarColor(nickname || user?.username || 'A')

  // Get profile summary for tooltip
  const profileSummary = useMemo(() => {
    const parts: string[] = []
    if (headline) parts.push(headline)
    if (currentRole) parts.push(currentRole)
    if (currentCompany) parts.push(`@ ${currentCompany}`)
    if (locationValue) parts.push(locationValue)
    return parts.join(' · ')
  }, [headline, currentRole, currentCompany, locationValue])

  return (
    <div className="space-y-6">
      {/* Realm switcher: edit profile per realm */}
      <section className="space-y-2">
        <Label className="text-sm font-semibold">{t('settings.profile.realmSwitcher')}</Label>
        <nav
          className="flex items-stretch gap-1 min-w-[196px] max-w-[260px]"
          aria-label={t('settings.profile.realmSwitcher')}
        >
          {REALMS.map((r) => {
            const isActive = r.slug === editingRealmSlug
            return (
              <button
                key={r.slug}
                type="button"
                onClick={() => setEditingRealmSlug(r.slug)}
                className={cn(
                  'flex min-h-[28px] min-w-0 flex-1 items-center justify-center rounded-[var(--radius-md)] px-2 py-1 text-center text-sm font-medium transition-colors hover:bg-surface-hover active:bg-muted/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                  isActive
                    ? 'bg-surface-hover text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {t(`realms.${r.slug}`)}
              </button>
            )
          })}
        </nav>
      </section>

      {/* Section 1: Profile Preview */}
      <section className="space-y-3">
        <Label className="text-sm font-semibold">{t('settings.profile.yourProfile')}</Label>
        
        <div className="flex items-center gap-3 p-3 rounded-[var(--radius-md)] border-0 shadow-none bg-surface-subtle">
          {/* Avatar preview — как в EditProfileModal: rounded-[var(--radius-lg)] border-2, размер w-12 h-12 */}
          <div className={cn('relative w-12 h-12 shrink-0 overflow-hidden rounded-[var(--radius-lg)] border-2 border-border', !avatarPreview && !avatarLoadError && colorClass)}>
            {avatarPreview && !avatarLoadError ? (
              <img
                loading="lazy"
                src={getR2ImageSrc(avatarPreview) ?? avatarPreview}
                alt={nickname}
                className="h-full w-full object-cover"
                onError={() => setAvatarLoadError(true)}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-base font-semibold text-white">
                {(nickname || user?.username || 'A').charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          
          {/* Profile info */}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">
              {nickname || user?.username || t('settings.profile.noNickname')}
            </p>
            <Tooltip delayDuration={300}>
              <TooltipTrigger asChild>
                <div className="text-xs text-muted-foreground truncate cursor-help">
                  <span className="underline decoration-dotted decoration-muted-foreground/50 underline-offset-2">
                    {bio ? bio.slice(0, 50) + (bio.length > 50 ? '...' : '') : t('settings.profile.noBio')}
                  </span>
                </div>
              </TooltipTrigger>
              <TooltipContent side="bottom" align="start" className="max-w-xs">
                <div className="space-y-1 text-xs">
                  {bio && <p className="font-medium">{bio}</p>}
                  {profileSummary && <p className="text-muted-foreground">{profileSummary}</p>}
                  {!bio && !profileSummary && (
                    <p className="text-muted-foreground">{t('settings.profile.noDetailsYet')}</p>
              )}
            </div>
              </TooltipContent>
            </Tooltip>
          </div>
          
          {/* Edit button */}
          <div className="flex gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
              className="gap-1.5 h-8 bg-transparent" 
              onClick={() => setIsEditProfileOpen(true)}
            >
              <User className="h-3.5 w-3.5" />
              <span className="hidden min-[500px]:inline">{t('settings.profile.edit')}</span>
                    </Button>
            </div>
          </div>
        </section>

      <Separator />

      {/* Section 2: Contact & Social */}
      <section className="space-y-3">
        <Label className="text-sm font-semibold">{t('settings.profile.contactAndSocial')}</Label>
        
        <div className="flex items-center gap-3 p-3 rounded-[var(--radius-md)] border-0 shadow-none bg-surface-subtle">
          {/* Icon */}
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted/30 shrink-0">
            <Envelope size={20} className="text-foreground/70" />
                </div>
          
          {/* Info */}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">
              {contactEmail || website || t('settings.profile.noContactInfo')}
            </p>
            <Tooltip delayDuration={300}>
              <TooltipTrigger asChild>
                <div className="text-xs text-muted-foreground truncate cursor-help">
                  <span className="underline decoration-dotted decoration-muted-foreground/50 underline-offset-2">
                    {[
                      discordHandle && 'Discord',
                      telegramHandle && 'Telegram',
                      twitterHandle && 'Twitter',
                      githubHandle && 'GitHub',
                      vkHandle && 'VK',
                      whatsappHandle && 'WhatsApp',
                    ].filter(Boolean).join(', ') || t('settings.profile.noSocialLinks')}
              </span>
            </div>
              </TooltipTrigger>
              <TooltipContent side="bottom" align="start" className="max-w-xs">
                <div className="space-y-1 text-xs">
                  {firstName && <div><strong>{t('settings.profile.name')}:</strong> {firstName} {lastName}</div>}
                  {contactEmail && <div><strong>Email:</strong> {contactEmail}</div>}
                  {website && <div><strong>{t('settings.profile.website')}:</strong> {website}</div>}
                  {locationValue && <div><strong>{t('settings.profile.location')}:</strong> {locationValue}</div>}
                  {!firstName && !contactEmail && !website && !locationValue && (
                    <p className="text-muted-foreground">{t('settings.profile.noContactDetailsYet')}</p>
                  )}
        </div>
              </TooltipContent>
            </Tooltip>
          </div>

          {/* Edit button */}
          <div className="flex gap-2 shrink-0">
            <Button
              variant="outline" 
              size="sm"
              className="gap-1.5 h-8 bg-transparent" 
              onClick={() => setIsSocialLinksOpen(true)}
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="hidden min-[500px]:inline">{t('settings.profile.edit')}</span>
            </Button>
          </div>
              </div>
            </section>

            <Separator />

      {/* Section 3: Professional */}
      <section className="space-y-3">
        <Label className="text-sm font-semibold">{t('settings.profile.professionalProfile')}</Label>
        
        <div className="flex items-center gap-3 p-3 rounded-[var(--radius-md)] border-0 shadow-none bg-surface-subtle">
          {/* Icon */}
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted/30 shrink-0">
            <Briefcase className="h-5 w-5 text-foreground/70" />
            </div>

          {/* Info */}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">
              {headline || currentRole || t('settings.profile.noProfessionalInfo')}
            </p>
            <Tooltip delayDuration={300}>
              <TooltipTrigger asChild>
                <div className="text-xs text-muted-foreground truncate cursor-help">
                  <span className="underline decoration-dotted decoration-muted-foreground/50 underline-offset-2">
                    {[
                      openToMentoring && t('settings.profile.mentoring'),
                      openToConsulting && t('settings.profile.consulting'),
                      openToSpeaking && t('settings.profile.speaking'),
                    ].filter(Boolean).join(', ') || t('settings.profile.viewDetails')}
                              </span>
                            </div>
                        </TooltipTrigger>
              <TooltipContent side="bottom" align="start" className="max-w-xs">
                <div className="space-y-1 text-xs">
                  {headline && <div><strong>{t('settings.profile.headline')}:</strong> {headline}</div>}
                  {currentRole && <div><strong>{t('settings.profile.currentRole')}:</strong> {currentRole}</div>}
                  {currentCompany && <div><strong>{t('settings.profile.currentCompany')}:</strong> {currentCompany}</div>}
                  {experienceLevel && <div><strong>{t('settings.profile.experience')}:</strong> {experienceLevel}</div>}
                  {focusAreas && <div><strong>{t('settings.profile.focusAreas')}:</strong> {focusAreas}</div>}
                  {!headline && !currentRole && !currentCompany && !experienceLevel && !focusAreas && (
                    <p className="text-muted-foreground">{t('settings.profile.noProfessionalDetailsYet')}</p>
                  )}
                          </div>
                        </TooltipContent>
                      </Tooltip>
            </div>

          {/* Edit button */}
          <div className="flex gap-2 shrink-0">
            <Button
              variant="outline" 
              size="sm"
              className="gap-1.5 h-8 bg-transparent" 
              onClick={() => setIsProfessionalOpen(true)}
            >
              <Sliders className="h-3.5 w-3.5" />
              <span className="hidden min-[500px]:inline">{t('settings.profile.edit')}</span>
            </Button>
          </div>
          </div>
            </section>

      {/* Modals */}
      <EditProfileModal
        open={isEditProfileOpen}
        onOpenChange={setIsEditProfileOpen}
        isMobile={isMobileView}
        nickname={nickname}
        bio={bio}
        tag={tag}
        avatarPreview={avatarPreview}
        coverPreview={coverPreview}
        onNicknameChange={setNickname}
        onBioChange={setBio}
        onTagChange={setTag}
        onAvatarChange={(file, removed) => {
          setAvatarFile(file)
          setAvatarRemoved(removed)
          if (file || removed) setAvatarUrl(null)
          if (removed) {
            setAvatarPreview(null)
            setAvatarLoadError(false)
          }
        }}
        onCoverChange={(file, removed) => {
          setCoverFile(file)
          setCoverRemoved(removed)
          if (file || removed) setCoverUrl(null)
          if (removed) setCoverPreview(null)
        }}
        onAvatarUrlChange={(url) => {
          setAvatarUrl(url)
          setAvatarPreview(url)
          setAvatarFile(null)
          setAvatarRemoved(false)
        }}
        onCoverUrlChange={(url) => {
          setCoverUrl(url)
          setCoverPreview(url)
          setCoverFile(null)
          setCoverRemoved(false)
        }}
        onSave={handleSaveBasicProfile}
        isSaving={isSaving}
        t={t}
      />

      <SocialLinksModal
        open={isSocialLinksOpen}
        onOpenChange={setIsSocialLinksOpen}
        isMobile={isMobileView}
        firstName={firstName}
        lastName={lastName}
        contactEmail={contactEmail}
        website={website}
        location={locationValue}
        discordHandle={discordHandle}
        telegramHandle={telegramHandle}
        twitterHandle={twitterHandle}
        githubHandle={githubHandle}
        vkHandle={vkHandle}
        whatsappHandle={whatsappHandle}
        onFirstNameChange={setFirstName}
        onLastNameChange={setLastName}
        onContactEmailChange={setContactEmail}
        onWebsiteChange={setWebsite}
        onLocationChange={setLocationValue}
        onDiscordChange={setDiscordHandle}
        onTelegramChange={setTelegramHandle}
        onTwitterChange={setTwitterHandle}
        onGithubChange={setGithubHandle}
        onVkChange={setVkHandle}
        onWhatsappChange={setWhatsappHandle}
        onSave={handleSaveContactAndSocial}
        onReset={handleResetContact}
        isSaving={contactSaving}
        hasChanges={contactHasChanges}
        t={t}
      />

      <ProfessionalDetailsModal
        open={isProfessionalOpen}
        onOpenChange={setIsProfessionalOpen}
        isMobile={isMobileView}
        headline={headline}
        availability={availability}
        currentRole={currentRole}
        currentCompany={currentCompany}
        experienceLevel={experienceLevel}
        timezone={timezone}
        pronouns={pronouns}
        languages={languages}
        focusAreas={focusAreas}
        currentlyLearning={currentlyLearning}
        openToMentoring={openToMentoring}
        openToConsulting={openToConsulting}
        openToSpeaking={openToSpeaking}
        preferredContactMethod={preferredContactMethod}
        newsletterName={newsletterName}
        newsletterUrl={newsletterUrl}
        officeHours={officeHours}
        collaborationNotes={collaborationNotes}
        onHeadlineChange={setHeadline}
        onAvailabilityChange={setAvailability}
        onCurrentRoleChange={setCurrentRole}
        onCurrentCompanyChange={setCurrentCompany}
        onExperienceLevelChange={setExperienceLevel}
        onTimezoneChange={setTimezone}
        onPronounsChange={setPronouns}
        onLanguagesChange={setLanguages}
        onFocusAreasChange={setFocusAreas}
        onCurrentlyLearningChange={setCurrentlyLearning}
        onOpenToMentoringChange={setOpenToMentoring}
        onOpenToConsultingChange={setOpenToConsulting}
        onOpenToSpeakingChange={setOpenToSpeaking}
        onPreferredContactMethodChange={setPreferredContactMethod}
        onNewsletterNameChange={setNewsletterName}
        onNewsletterUrlChange={setNewsletterUrl}
        onOfficeHoursChange={setOfficeHours}
        onCollaborationNotesChange={setCollaborationNotes}
        onSave={handleSaveProfessional}
        onReset={handleResetProfessional}
        isSaving={professionalSaving}
        hasChanges={professionalHasChanges}
        t={t}
      />
    </div>
  )
}
