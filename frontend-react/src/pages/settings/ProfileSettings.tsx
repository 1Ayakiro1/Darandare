import { useEffect, useMemo, useRef, useState } from 'react'
import Cropper, { type Area } from 'react-easy-crop'
import { useQueryClient } from '@tanstack/react-query'
import {
  Briefcase,
  Camera,
  Check,
  Github,
  Globe,
  ImagePlus,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Twitter,
  User,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Slider } from '@/components/ui/slider'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { useAuthStore } from '@/stores/authStore'
import { useProfileDetailsStore, type PreferredContactMethod } from '@/stores/profileDetailsStore'
import { updateUserProfile, getUserProfile } from '@/api/profile'
import { uploadImage } from '@/lib/upload'
import { normalizeR2Url } from '@/lib/r2-url-helper'
import { createCroppedImageBlob } from '@/lib/image-crop'
import { logger } from '@/lib/logger'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'

const BIO_LIMIT = 280
const MAX_IMAGE_SIZE = 2 * 1024 * 1024 // 2 МБ

export function ProfileSettings() {
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { user, setUser } = useAuthStore((state) => ({
    user: state.user,
    setUser: state.setUser,
  }))
  const { details: profileDetails, setDetails: setProfileDetails } = useProfileDetailsStore((state) => ({
    details: state.details,
    setDetails: state.setDetails,
  }))

  const [nickname, setNickname] = useState(user?.nickname ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [firstName, setFirstName] = useState(user?.firstName ?? '')
  const [lastName, setLastName] = useState(user?.lastName ?? '')
  const [contactEmail, setContactEmail] = useState(profileDetails.contactEmail || '') // КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Не используем user?.email (он хеширован)
  const [website, setWebsite] = useState(profileDetails.website || user?.website || '')
  const [locationValue, setLocationValue] = useState(profileDetails.location || user?.location || '')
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
  const [preferredContactMethod, setPreferredContactMethod] = useState<PreferredContactMethod>(
    profileDetails.preferredContactMethod
  )
  const [newsletterName, setNewsletterName] = useState(profileDetails.newsletterName)
  const [newsletterUrl, setNewsletterUrl] = useState(profileDetails.newsletterUrl)
  const [officeHours, setOfficeHours] = useState(profileDetails.officeHours)
  const [collaborationNotes, setCollaborationNotes] = useState(profileDetails.collaborationNotes)
  const [discordHandle, setDiscordHandle] = useState(profileDetails.social.discord ?? '')
  const [telegramHandle, setTelegramHandle] = useState(profileDetails.social.telegram ?? '')
  const [twitterHandle, setTwitterHandle] = useState(profileDetails.social.twitter ?? '')
  const [githubHandle, setGithubHandle] = useState(profileDetails.social.github ?? '')
  const [vkHandle, setVkHandle] = useState(profileDetails.social.vk ?? '')
  const [whatsappHandle, setWhatsappHandle] = useState(profileDetails.social.whatsapp ?? '')
  const [contactSaving, setContactSaving] = useState(false)
  const [professionalSaving, setProfessionalSaving] = useState(false)
  const [insightsSaving, setInsightsSaving] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(user?.avatar ?? null)
  const [coverPreview, setCoverPreview] = useState<string | null>(user?.coverImage ?? null)
  const [fetchedAvatar, setFetchedAvatar] = useState<string | null>(null)
  const [fetchedCover, setFetchedCover] = useState<string | null>(null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [avatarRemoved, setAvatarRemoved] = useState(false)
  const [coverRemoved, setCoverRemoved] = useState(false)
  const [avatarUrlInput, setAvatarUrlInput] = useState('')
  const [coverUrlInput, setCoverUrlInput] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isAvatarProcessing, setIsAvatarProcessing] = useState(false)
  const [isCoverProcessing, setIsCoverProcessing] = useState(false)

  const avatarInputRef = useRef<HTMLInputElement | null>(null)
  const coverInputRef = useRef<HTMLInputElement | null>(null)

  const initialNickname = user?.nickname ?? ''
  const initialBio = user?.bio ?? ''
  const initialTag = (user as any)?.tag ?? ''
  const [tag, setTag] = useState(initialTag)
  const initialAvatar = fetchedAvatar ?? user?.avatar ?? null
  const initialCover = fetchedCover ?? user?.coverImage ?? null
  const initialFirstName = user?.firstName ?? ''
  const initialLastName = user?.lastName ?? ''
  const initialContactEmail = profileDetails.contactEmail || '' // КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Не используем user?.email (он хеширован)

  // Функция для генерации цвета аватарки на основе nickname
  const getAvatarColor = (nickname: string) => {
    console.log('[Avatar] getAvatarColor called with:', nickname)

    const colors = [
      'bg-blue-500',
      'bg-emerald-500',
      'bg-purple-500',
      'bg-rose-500',
      'bg-indigo-500',
      'bg-red-500',
      'bg-amber-500',
      'bg-teal-500',
      'bg-orange-500',
      'bg-cyan-500',
      'bg-violet-500',
      'bg-lime-500',
      'bg-pink-500',
      'bg-sky-500',
      'bg-fuchsia-500'
    ]

    if (!nickname || nickname.trim() === '') {
      console.log('[Avatar] Empty nickname, returning default color:', colors[0])
      return colors[0]
    }

    const trimmed = nickname.trim().toLowerCase()
    let hash = 0

    for (let i = 0; i < trimmed.length; i++) {
      const char = trimmed.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash
    }

    hash += trimmed.length * 31
    const index = Math.abs(hash) % colors.length
    const selectedColor = colors[index]

    console.log('[Avatar] Generated color for', nickname, ':', selectedColor, '(index:', index, ')')
    return selectedColor
  }
  const initialWebsite = profileDetails.website || user?.website || ''
  const initialLocation = profileDetails.location || user?.location || ''
  const initialHeadline = profileDetails.headline
  const initialAvailability = profileDetails.availability
  const initialCurrentRole = profileDetails.currentRole
  const initialCurrentCompany = profileDetails.currentCompany
  const initialExperienceLevel = profileDetails.yearsExperience
  const initialTimezone = profileDetails.timezone
  const initialPronouns = profileDetails.pronouns
  const initialLanguages = profileDetails.languages
  const initialFocusAreas = profileDetails.focusAreas
  const initialCurrentlyLearning = profileDetails.currentlyLearning
  const initialPreferredContact = profileDetails.preferredContactMethod
  const initialNewsletterName = profileDetails.newsletterName
  const initialNewsletterUrl = profileDetails.newsletterUrl
  const initialOfficeHours = profileDetails.officeHours
  const initialCollaborationNotes = profileDetails.collaborationNotes

  const [avatarCropSource, setAvatarCropSource] = useState<string | null>(null)
  const [coverCropSource, setCoverCropSource] = useState<string | null>(null)
  const [isAvatarCropOpen, setIsAvatarCropOpen] = useState(false)
  const [isCoverCropOpen, setIsCoverCropOpen] = useState(false)
  const [avatarCrop, setAvatarCrop] = useState({ x: 0, y: 0 })
  const [coverCrop, setCoverCrop] = useState({ x: 0, y: 0 })
  const [avatarZoom, setAvatarZoom] = useState(1)
  const [coverZoom, setCoverZoom] = useState(1)
  const [avatarCroppedArea, setAvatarCroppedArea] = useState<Area | null>(null)
  const [coverCroppedArea, setCoverCroppedArea] = useState<Area | null>(null)
  const contactInitialRef = useRef({
    firstName: initialFirstName,
    lastName: initialLastName,
    contactEmail: initialContactEmail,
    website: initialWebsite,
    location: initialLocation,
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
    headline: initialHeadline,
    availability: initialAvailability,
    currentRole: initialCurrentRole,
    currentCompany: initialCurrentCompany,
    experienceLevel: initialExperienceLevel,
    timezone: initialTimezone,
    pronouns: initialPronouns,
  })
  const insightsInitialRef = useRef({
    languages: initialLanguages,
    focusAreas: initialFocusAreas,
    currentlyLearning: initialCurrentlyLearning,
    openToMentoring: profileDetails.openToMentoring,
    openToConsulting: profileDetails.openToConsulting,
    openToSpeaking: profileDetails.openToSpeaking,
    preferredContactMethod: initialPreferredContact,
    newsletterName: initialNewsletterName,
    newsletterUrl: initialNewsletterUrl,
    officeHours: initialOfficeHours,
    collaborationNotes: initialCollaborationNotes,
  })

  const revokeObjectUrl = (url: string | null) => {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url)
    }
  }

  // Подтягиваем актуальные аватар и баннер из профиля при открытии настроек
  // КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Добавлена проверка на существование данных перед обновлением
  useEffect(() => {
    const uid = user?.uuid
    if (!uid) return
    const u = user!
    getUserProfile(uid)
      .then((profile) => {
        const av = profile.user.avatarUrl ?? null
        const cov = profile.user.coverImageUrl ?? null
        // Обновляем только если данные действительно есть в профиле
        if (av) {
          setFetchedAvatar(av)
          setAvatarPreview(prev => (prev?.startsWith('blob:')) ? prev : (normalizeR2Url(av) || av || null))
        }
        if (cov) {
          setFetchedCover(cov)
          setCoverPreview(prev => (prev?.startsWith('blob:')) ? prev : (normalizeR2Url(cov) || cov || null))
        }
        // Обновляем user только если данные из профиля отличаются от текущих
        if (av !== u.avatar || cov !== u.coverImage) {
          setUser({ ...u, avatar: av || undefined, coverImage: cov || undefined })
        }
      })
      .catch((err) => { 
        logger.warn('[ProfileSettings] Failed to load profile for settings', err)
        // Не обновляем данные при ошибке, чтобы не потерять текущие значения
      })
  }, [user?.uuid, setUser])

  useEffect(() => {
    setNickname(initialNickname)
    setBio(initialBio ?? '')
    setAvatarRemoved(false)
    setCoverRemoved(false)
    setAvatarFile(null)
    setCoverFile(null)

    contactInitialRef.current = {
      firstName: initialFirstName,
      lastName: initialLastName,
      contactEmail: initialContactEmail,
      website: initialWebsite,
      location: initialLocation,
    }
    socialInitialRef.current = {
      discordHandle: profileDetails.social.discord ?? '',
      telegramHandle: profileDetails.social.telegram ?? '',
      twitterHandle: profileDetails.social.twitter ?? '',
      githubHandle: profileDetails.social.github ?? '',
      vkHandle: profileDetails.social.vk ?? '',
      whatsappHandle: profileDetails.social.whatsapp ?? '',
    }
    professionalInitialRef.current = {
      headline: initialHeadline,
      availability: initialAvailability,
      currentRole: initialCurrentRole,
      currentCompany: initialCurrentCompany,
      experienceLevel: initialExperienceLevel,
      timezone: initialTimezone,
      pronouns: initialPronouns,
    }
    insightsInitialRef.current = {
      languages: initialLanguages,
      focusAreas: initialFocusAreas,
      currentlyLearning: initialCurrentlyLearning,
      openToMentoring: profileDetails.openToMentoring,
      openToConsulting: profileDetails.openToConsulting,
      openToSpeaking: profileDetails.openToSpeaking,
      preferredContactMethod: initialPreferredContact,
      newsletterName: initialNewsletterName,
      newsletterUrl: initialNewsletterUrl,
      officeHours: initialOfficeHours,
      collaborationNotes: initialCollaborationNotes,
    }

    setFirstName(contactInitialRef.current.firstName)
    setLastName(contactInitialRef.current.lastName)
    setContactEmail(contactInitialRef.current.contactEmail)
    setWebsite(contactInitialRef.current.website)
    setLocationValue(contactInitialRef.current.location)

    setHeadline(professionalInitialRef.current.headline)
    setAvailability(professionalInitialRef.current.availability)
    setCurrentRole(professionalInitialRef.current.currentRole)
    setCurrentCompany(professionalInitialRef.current.currentCompany)
    setExperienceLevel(professionalInitialRef.current.experienceLevel)
    setTimezone(professionalInitialRef.current.timezone)
    setPronouns(professionalInitialRef.current.pronouns)

    setLanguages(insightsInitialRef.current.languages)
    setFocusAreas(insightsInitialRef.current.focusAreas)
    setCurrentlyLearning(insightsInitialRef.current.currentlyLearning)
    setOpenToMentoring(insightsInitialRef.current.openToMentoring)
    setOpenToConsulting(insightsInitialRef.current.openToConsulting)
    setOpenToSpeaking(insightsInitialRef.current.openToSpeaking)
    setPreferredContactMethod(insightsInitialRef.current.preferredContactMethod)
    setNewsletterName(insightsInitialRef.current.newsletterName)
    setNewsletterUrl(insightsInitialRef.current.newsletterUrl)
    setOfficeHours(insightsInitialRef.current.officeHours)
    setCollaborationNotes(insightsInitialRef.current.collaborationNotes)

    setDiscordHandle(socialInitialRef.current.discordHandle)
    setTelegramHandle(socialInitialRef.current.telegramHandle)
    setTwitterHandle(socialInitialRef.current.twitterHandle)
    setGithubHandle(socialInitialRef.current.githubHandle)
    setVkHandle(socialInitialRef.current.vkHandle)
    setWhatsappHandle(socialInitialRef.current.whatsappHandle)

    setContactSaving(false)
    setProfessionalSaving(false)
    setInsightsSaving(false)

    setAvatarPreview((prev) => {
      if (prev && prev.startsWith('blob:')) {
        revokeObjectUrl(prev)
      }
      return initialAvatar
    })

    setCoverPreview((prev) => {
      if (prev && prev.startsWith('blob:')) {
        revokeObjectUrl(prev)
      }
      return initialCover
    })

    setAvatarCropSource((prev) => {
      if (prev && prev.startsWith('blob:')) {
        revokeObjectUrl(prev)
      }
      return null
    })
    setCoverCropSource((prev) => {
      if (prev && prev.startsWith('blob:')) {
        revokeObjectUrl(prev)
      }
      return null
    })
    setAvatarCrop({ x: 0, y: 0 })
    setCoverCrop({ x: 0, y: 0 })
    setAvatarZoom(1)
    setCoverZoom(1)
    setAvatarCroppedArea(null)
    setCoverCroppedArea(null)
  }, [
    initialNickname,
    initialBio,
    initialAvatar,
    initialCover,
    initialFirstName,
    initialLastName,
    initialContactEmail,
    initialWebsite,
    initialLocation,
    initialHeadline,
    initialAvailability,
    initialCurrentRole,
    initialCurrentCompany,
    initialExperienceLevel,
    initialTimezone,
    initialPronouns,
    initialLanguages,
    initialFocusAreas,
    initialCurrentlyLearning,
    initialPreferredContact,
    initialNewsletterName,
    initialNewsletterUrl,
    initialOfficeHours,
    initialCollaborationNotes,
    profileDetails.openToMentoring,
    profileDetails.openToConsulting,
    profileDetails.openToSpeaking,
    profileDetails.social.discord,
    profileDetails.social.telegram,
    profileDetails.social.twitter,
    profileDetails.social.github,
    profileDetails.social.vk,
    profileDetails.social.whatsapp,
  ])

  useEffect(() => {
    return () => {
      revokeObjectUrl(avatarPreview)
      revokeObjectUrl(coverPreview)
      revokeObjectUrl(avatarCropSource)
      revokeObjectUrl(coverCropSource)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Обработчик загрузки аватара
  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Проверка типа файла
    if (!file.type.startsWith('image/')) {
      toast({
        title: t('settings.profile.unsupportedFile') || 'Unsupported file type',
        description: t('settings.profile.unsupportedFileDescription') || 'Please select an image file.',
        variant: 'destructive',
      })
      event.target.value = ''
      return
    }

    // Валидация размера файла (2 МБ)
    if (file.size > MAX_IMAGE_SIZE) {
      toast({
        title: t('settings.profile.fileTooLarge') || 'File too large',
        description: t('settings.profile.fileTooLargeDescription') || `Maximum file size is 2 MB. Your file is ${(file.size / 1024 / 1024).toFixed(2)} MB.`,
        variant: 'destructive',
      })
      event.target.value = ''
      return
    }

    // Создаем preview URL и открываем диалог обрезки
    const url = URL.createObjectURL(file)
    setAvatarCropSource(url)
    setAvatarCrop({ x: 0, y: 0 })
    setAvatarZoom(1)
    setAvatarCroppedArea(null)
    setIsAvatarCropOpen(true)
    event.target.value = ''
  }

  // Обработчик загрузки обложки
  const handleCoverChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Проверка типа файла
    if (!file.type.startsWith('image/')) {
      toast({
        title: t('settings.profile.unsupportedFile') || 'Unsupported file type',
        description: t('settings.profile.unsupportedFileDescription') || 'Please select an image file.',
        variant: 'destructive',
      })
      event.target.value = ''
      return
    }

    // Валидация размера файла (2 МБ)
    if (file.size > MAX_IMAGE_SIZE) {
      toast({
        title: t('settings.profile.fileTooLarge') || 'File too large',
        description: t('settings.profile.fileTooLargeDescription') || `Maximum file size is 2 MB. Your file is ${(file.size / 1024 / 1024).toFixed(2)} MB.`,
        variant: 'destructive',
      })
      event.target.value = ''
      return
    }

    // Создаем preview URL и открываем диалог обрезки
    const url = URL.createObjectURL(file)
    setCoverCropSource(url)
    setCoverCrop({ x: 0, y: 0 })
    setCoverZoom(1)
    setCoverCroppedArea(null)
    setIsCoverCropOpen(true)
    event.target.value = ''
  }


  const handleCancelAvatarCrop = () => {
    setIsAvatarProcessing(false)
    setIsAvatarCropOpen(false)
    if (avatarCropSource && avatarCropSource !== avatarPreview) {
      revokeObjectUrl(avatarCropSource)
    }
    setAvatarCropSource(avatarPreview)
    setAvatarCrop({ x: 0, y: 0 })
    setAvatarZoom(1)
    setAvatarCroppedArea(null)
  }

  const handleCancelCoverCrop = () => {
    setIsCoverProcessing(false)
    setIsCoverCropOpen(false)
    if (coverCropSource && coverCropSource !== coverPreview) {
      revokeObjectUrl(coverCropSource)
    }
    setCoverCropSource(coverPreview)
    setCoverCrop({ x: 0, y: 0 })
    setCoverZoom(1)
    setCoverCroppedArea(null)
  }

  const handleAvatarCropComplete = (_: Area, cropped: Area) => {
    setAvatarCroppedArea(cropped)
  }

  const handleCoverCropComplete = (_: Area, cropped: Area) => {
    setCoverCroppedArea(cropped)
  }

  const handleConfirmAvatarCrop = async () => {
    if (!avatarCropSource || !avatarCroppedArea) return
    setIsAvatarProcessing(true)
    try {
      const blob = await createCroppedImageBlob(avatarCropSource, avatarCroppedArea)
      const file = new File([blob], `avatar-${Date.now()}.jpg`, { type: blob.type || 'image/jpeg' })
      const previewUrl = URL.createObjectURL(blob)

      if (avatarPreview && avatarPreview !== avatarCropSource) {
        revokeObjectUrl(avatarPreview)
      }
      if (avatarCropSource && avatarCropSource !== previewUrl) {
        revokeObjectUrl(avatarCropSource)
      }

      setAvatarPreview(previewUrl)
      setAvatarFile(file)
      setAvatarRemoved(false)
      setAvatarCropSource(previewUrl)
      setAvatarCrop({ x: 0, y: 0 })
      setAvatarZoom(1)
      setAvatarCroppedArea(null)
      setIsAvatarCropOpen(false)
    } catch (error: unknown) {
      console.error('Failed to crop avatar image', error)
      toast({
        title: t('settings.profile.imageProcessingFailed'),
        description: t('settings.profile.imageProcessingFailedDescription'),
        variant: 'destructive',
      })
    } finally {
      setIsAvatarProcessing(false)
    }
  }

  const handleConfirmCoverCrop = async () => {
    if (!coverCropSource || !coverCroppedArea) return
    setIsCoverProcessing(true)
    try {
      const blob = await createCroppedImageBlob(coverCropSource, coverCroppedArea)
      const file = new File([blob], `cover-${Date.now()}.jpg`, { type: blob.type || 'image/jpeg' })
      const previewUrl = URL.createObjectURL(blob)

      if (coverPreview && coverPreview !== coverCropSource) {
        revokeObjectUrl(coverPreview)
      }
      if (coverCropSource && coverCropSource !== previewUrl) {
        revokeObjectUrl(coverCropSource)
      }

      setCoverPreview(previewUrl)
      setCoverFile(file)
      setCoverRemoved(false)
      setCoverCropSource(previewUrl)
      setCoverCrop({ x: 0, y: 0 })
      setCoverZoom(1)
      setCoverCroppedArea(null)
      setIsCoverCropOpen(false)
    } catch (error: unknown) {
      console.error('Failed to crop cover image', error)
      toast({
        title: t('settings.profile.imageProcessingFailed'),
        description: t('settings.profile.imageProcessingFailedDescription'),
        variant: 'destructive',
      })
    } finally {
      setIsCoverProcessing(false)
    }
  }


  const handleCancel = () => {
    revokeObjectUrl(avatarPreview)
    revokeObjectUrl(coverPreview)
    revokeObjectUrl(avatarCropSource)
    revokeObjectUrl(coverCropSource)
    setNickname(initialNickname)
    setBio(initialBio ?? '')
    setAvatarPreview(initialAvatar)
    setCoverPreview(initialCover)
    setAvatarFile(null)
    setCoverFile(null)
    setAvatarRemoved(false)
    setCoverRemoved(false)
    setAvatarCropSource(null)
    setCoverCropSource(null)
    setAvatarCrop({ x: 0, y: 0 })
    setCoverCrop({ x: 0, y: 0 })
    setAvatarZoom(1)
    setCoverZoom(1)
    setAvatarCroppedArea(null)
    setCoverCroppedArea(null)
    handleContactReset()
    handleProfessionalReset()
    handleInsightsReset()
    setContactSaving(false)
    setProfessionalSaving(false)
    setInsightsSaving(false)
  }

  const contactHasChanges =
    firstName.trim() !== contactInitialRef.current.firstName ||
    lastName.trim() !== contactInitialRef.current.lastName ||
    contactEmail.trim() !== contactInitialRef.current.contactEmail ||
    website.trim() !== contactInitialRef.current.website ||
    locationValue.trim() !== contactInitialRef.current.location

  const socialHasChanges =
    discordHandle.trim() !== socialInitialRef.current.discordHandle ||
    telegramHandle.trim() !== socialInitialRef.current.telegramHandle ||
    twitterHandle.trim() !== socialInitialRef.current.twitterHandle ||
    githubHandle.trim() !== socialInitialRef.current.githubHandle ||
    vkHandle.trim() !== socialInitialRef.current.vkHandle ||
    whatsappHandle.trim() !== socialInitialRef.current.whatsappHandle

  const contactOrSocialHasChanges = contactHasChanges || socialHasChanges

  const professionalHasChanges =
    headline.trim() !== professionalInitialRef.current.headline ||
    availability.trim() !== professionalInitialRef.current.availability ||
    currentRole.trim() !== professionalInitialRef.current.currentRole ||
    currentCompany.trim() !== professionalInitialRef.current.currentCompany ||
    experienceLevel.trim() !== professionalInitialRef.current.experienceLevel ||
    timezone.trim() !== professionalInitialRef.current.timezone ||
    pronouns.trim() !== professionalInitialRef.current.pronouns

  const insightsHasChanges =
    languages.trim() !== insightsInitialRef.current.languages ||
    focusAreas.trim() !== insightsInitialRef.current.focusAreas ||
    currentlyLearning.trim() !== insightsInitialRef.current.currentlyLearning ||
    openToMentoring !== insightsInitialRef.current.openToMentoring ||
    openToConsulting !== insightsInitialRef.current.openToConsulting ||
    openToSpeaking !== insightsInitialRef.current.openToSpeaking ||
    preferredContactMethod !== insightsInitialRef.current.preferredContactMethod ||
    newsletterName.trim() !== insightsInitialRef.current.newsletterName ||
    newsletterUrl.trim() !== insightsInitialRef.current.newsletterUrl ||
    officeHours.trim() !== insightsInitialRef.current.officeHours ||
    collaborationNotes.trim() !== insightsInitialRef.current.collaborationNotes

  const contactMethodOptions: Array<{ value: PreferredContactMethod; label: string; helper: string }> = useMemo(() => [
    { value: 'email', label: t('settings.profile.preferredContactMethodEmail'), helper: t('settings.profile.preferredContactMethodEmailDescription') },
    { value: 'direct-message', label: t('settings.profile.preferredContactMethodDirectMessage'), helper: t('settings.profile.preferredContactMethodDirectMessageDescription') },
    { value: 'schedule', label: t('settings.profile.preferredContactMethodSchedule'), helper: t('settings.profile.preferredContactMethodScheduleDescription') },
    { value: 'social', label: t('settings.profile.preferredContactMethodSocial'), helper: t('settings.profile.preferredContactMethodSocialDescription') },
    { value: 'not-specified', label: t('settings.profile.preferredContactMethodNotSpecified'), helper: t('settings.profile.preferredContactMethodNotSpecifiedDescription') },
  ], [t])

  const hasTextChanges =
    nickname.trim() !== initialNickname ||
    (bio ?? '').trim() !== (initialBio ?? '') ||
    tag.trim() !== (initialTag ?? '')
  const hasImageChanges =
    avatarFile !== null ||
    coverFile !== null ||
    avatarRemoved !== false ||
    coverRemoved !== false

  const hasChanges = hasTextChanges || hasImageChanges
  const bioLength = bio?.length ?? 0
  const bioRemaining = BIO_LIMIT - bioLength

  const handleContactReset = () => {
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

  const handleContactSave = async () => {
    setContactSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 500))
    contactInitialRef.current = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      contactEmail: contactEmail.trim(),
      website: website.trim(),
      location: locationValue.trim(),
    }
    setProfileDetails({
      contactEmail: contactInitialRef.current.contactEmail,
      website: contactInitialRef.current.website,
      location: contactInitialRef.current.location,
    })
    if (socialHasChanges) {
      const payload = {
        discord: discordHandle.trim(),
        telegram: telegramHandle.trim(),
        twitter: twitterHandle.trim(),
        github: githubHandle.trim(),
        vk: vkHandle.trim(),
        whatsapp: whatsappHandle.trim(),
      }
      setProfileDetails({ social: payload })
      socialInitialRef.current = {
        discordHandle: payload.discord,
        telegramHandle: payload.telegram,
        twitterHandle: payload.twitter,
        githubHandle: payload.github,
        vkHandle: payload.vk,
        whatsappHandle: payload.whatsapp,
      }
    }
    setContactSaving(false)
    toast({
      title: t('settings.profile.contactDetailsSaved'),
      description: t('settings.profile.description'),
    })
  }

  const handleProfessionalReset = () => {
    setHeadline(professionalInitialRef.current.headline)
    setAvailability(professionalInitialRef.current.availability)
    setCurrentRole(professionalInitialRef.current.currentRole)
    setCurrentCompany(professionalInitialRef.current.currentCompany)
    setExperienceLevel(professionalInitialRef.current.experienceLevel)
    setTimezone(professionalInitialRef.current.timezone)
    setPronouns(professionalInitialRef.current.pronouns)
  }

  const handleProfessionalSave = async () => {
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
    }
    setProfileDetails({
      headline: professionalInitialRef.current.headline,
      availability: professionalInitialRef.current.availability,
      currentRole: professionalInitialRef.current.currentRole,
      currentCompany: professionalInitialRef.current.currentCompany,
      yearsExperience: professionalInitialRef.current.experienceLevel,
      timezone: professionalInitialRef.current.timezone,
      pronouns: professionalInitialRef.current.pronouns,
    })
    setProfessionalSaving(false)
    toast({
      title: t('settings.profile.professionalProfileSaved'),
      description: t('settings.profile.description'),
    })
  }

  const handleInsightsReset = () => {
    setLanguages(insightsInitialRef.current.languages)
    setFocusAreas(insightsInitialRef.current.focusAreas)
    setCurrentlyLearning(insightsInitialRef.current.currentlyLearning)
    setOpenToMentoring(insightsInitialRef.current.openToMentoring)
    setOpenToConsulting(insightsInitialRef.current.openToConsulting)
    setOpenToSpeaking(insightsInitialRef.current.openToSpeaking)
    setPreferredContactMethod(insightsInitialRef.current.preferredContactMethod)
    setNewsletterName(insightsInitialRef.current.newsletterName)
    setNewsletterUrl(insightsInitialRef.current.newsletterUrl)
    setOfficeHours(insightsInitialRef.current.officeHours)
    setCollaborationNotes(insightsInitialRef.current.collaborationNotes)
  }

  const handleInsightsSave = async () => {
    setInsightsSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 500))
    insightsInitialRef.current = {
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
      languages: insightsInitialRef.current.languages,
      focusAreas: insightsInitialRef.current.focusAreas,
      currentlyLearning: insightsInitialRef.current.currentlyLearning,
      openToMentoring: insightsInitialRef.current.openToMentoring,
      openToConsulting: insightsInitialRef.current.openToConsulting,
      openToSpeaking: insightsInitialRef.current.openToSpeaking,
      preferredContactMethod: insightsInitialRef.current.preferredContactMethod,
      newsletterName: insightsInitialRef.current.newsletterName,
      newsletterUrl: insightsInitialRef.current.newsletterUrl,
      officeHours: insightsInitialRef.current.officeHours,
      collaborationNotes: insightsInitialRef.current.collaborationNotes,
    })
    setInsightsSaving(false)
    toast({
      title: t('settings.profile.focusVisibilitySaved'),
      description: t('settings.profile.description'),
    })
  }

  // Функция для загрузки изображения в выбранное хранилище (Supabase Storage или Cloudflare R2)
  const uploadImageToImgBB = async (file: File, folder: 'avatars' | 'covers' = 'avatars'): Promise<string> => {
    // Retry логика для отказоустойчивости
    let lastError: any = null
    const maxRetries = 3
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        logger.debug('[SettingsPage] Uploading image, attempt:', attempt)
        
        const result = await uploadImage(file, folder)
        
        logger.debug('[SettingsPage] Image uploaded successfully:', { url: result.url })
        return result.url
      } catch (error: any) {
        lastError = error
        logger.error(`[SettingsPage] Upload attempt ${attempt} failed:`, {
          error: error.message,
          code: error.code,
        })
        
        // Экспоненциальная задержка перед повтором
        if (attempt < maxRetries) {
          const delay = 1000 * attempt
          logger.debug(`[SettingsPage] Retrying after ${delay}ms...`)
          await new Promise(resolve => setTimeout(resolve, delay))
        }
      }
    }

    logger.error('[SettingsPage] All upload attempts failed')
    throw lastError || new Error('Failed to upload image after multiple attempts')
  }

  const handleSave = async () => {
    if (!user) return

    const trimmedNickname = nickname.trim()
    if (trimmedNickname.length < 3) {
      toast({
        title: t('settings.profile.nicknameTooShort'),
        description: t('settings.profile.nicknameTooShortDescription'),
        variant: 'destructive',
      })
      return
    }

    const trimmedTag = tag.trim()
    if (trimmedTag.length > 0 && !/^[a-zA-Z0-9_]{3,24}$/.test(trimmedTag)) {
      toast({
        title: t('settings.profile.tagInvalid') || 'Invalid tag',
        description:
          t('settings.profile.tagInvalidDescription') ||
          'Use 3-24 characters: letters, numbers or underscore.',
        variant: 'destructive',
      })
      return
    }

    if (bioLength > BIO_LIMIT) {
      toast({
        title: t('settings.profile.bioTooLong'),
        description: t('settings.profile.bioTooLongDescription', { limit: BIO_LIMIT }),
        variant: 'destructive',
      })
      return
    }

    setIsSaving(true)

    try {
      let avatarUrl: string | undefined
      let coverImageUrl: string | undefined

      if (avatarFile) {
        avatarUrl = await uploadImageToImgBB(avatarFile, 'avatars')
      } else if (avatarRemoved) {
        avatarUrl = undefined
      } else if (avatarPreview && avatarPreview.startsWith('http')) {
        avatarUrl = avatarPreview
      }

      if (coverFile) {
        coverImageUrl = await uploadImageToImgBB(coverFile, 'covers')
      } else if (coverRemoved) {
        coverImageUrl = undefined
      } else if (coverPreview && coverPreview.startsWith('http')) {
        coverImageUrl = coverPreview
      }

      const updatedUser = await updateUserProfile({
        username: trimmedNickname,
        bio: bio.trim() || undefined, // Используем undefined вместо пустой строки
        avatar: avatarUrl,
        coverImage: coverImageUrl,
        tag: trimmedTag || undefined,
      })

      if (user) {
        setUser({
          ...user,
          nickname: updatedUser.nickname,
          bio: updatedUser.bio ?? undefined,
          avatar: updatedUser.avatar,
          coverImage: updatedUser.coverImage,
          tag: updatedUser.tag ?? (user as any)?.tag,
        })
      }

      setAvatarFile(null)
      setCoverFile(null)
      setAvatarRemoved(false)
      setCoverRemoved(false)
      setAvatarUrlInput('')
      setCoverUrlInput('')
      setNickname(updatedUser.nickname)
      setBio(updatedUser.bio ?? '')

      revokeObjectUrl(avatarPreview)
      revokeObjectUrl(coverPreview)
      setAvatarPreview(updatedUser.avatar ?? null)
      setCoverPreview(updatedUser.coverImage ?? null)
      setAvatarCropSource(null)
      setCoverCropSource(null)
      setAvatarCrop({ x: 0, y: 0 })
      setCoverCrop({ x: 0, y: 0 })
      setAvatarZoom(1)
      setCoverZoom(1)
      setAvatarCroppedArea(null)
      setCoverCroppedArea(null)

      await queryClient.invalidateQueries({ queryKey: ['profile', user.id] })

      toast({
        title: t('settings.profile.profileUpdated'),
        description: t('settings.profile.description'),
      })
    } catch (error: unknown) {
      logger.error('Failed to update profile', error)
      const errorMessage = (error as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message
      const errorStatus = (error as { response?: { status?: number } })?.response?.status
      
      // Более детальное сообщение об ошибке
      let description = t('settings.profile.profileUpdateFailed')
      if (errorStatus === 400) {
        if (errorMessage) {
          description = errorMessage
        } else {
          description = t('settings.profile.uploadError') || 'Ошибка загрузки изображения. Проверьте формат файла (JPG, PNG, WEBP) и размер (максимум 8MB).'
        }
      } else if (errorStatus === 401) {
        description = t('settings.profile.authError') || 'Требуется авторизация. Пожалуйста, войдите снова.'
      } else if (errorMessage) {
        description = errorMessage
      }
      
      toast({
        title: t('settings.profile.profileUpdateFailed'),
        description,
        variant: 'destructive',
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h2 className="text-sm font-semibold">{t('settings.profile.title')}</h2>
        <p className="text-xs text-muted-foreground">{t('settings.profile.description')}</p>
      </div>

      <Tabs defaultValue="basics" className="w-full">
        <TabsList className="inline-flex h-auto items-center justify-start rounded-lg bg-muted/50 p-1 gap-1">
          <TabsTrigger 
            value="basics" 
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=inactive]:text-muted-foreground"
          >
            <User className="h-3.5 w-3.5" />
            <span>{t('settings.profile.basics')}</span>
          </TabsTrigger>
          <TabsTrigger 
            value="contact" 
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=inactive]:text-muted-foreground data-[state=inactive]:opacity-60"
          >
            <Mail className="h-3.5 w-3.5" />
            <span>{t('settings.profile.contact')}</span>
          </TabsTrigger>
          <TabsTrigger 
            value="professional" 
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=inactive]:text-muted-foreground data-[state=inactive]:opacity-60"
          >
            <Briefcase className="h-3.5 w-3.5" />
            <span>{t('settings.profile.professional')}</span>
          </TabsTrigger>
        </TabsList>

          <TabsContent value="basics" className="space-y-4 sm:space-y-6 mt-3 sm:mt-6">
        <section className="space-y-2 sm:space-y-3 w-full">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs sm:text-sm font-semibold tracking-wide text-muted-foreground">
              {t('settings.profile.cover')}
            </Label>
            <span className="text-[10px] sm:text-xs text-muted-foreground shrink-0">{t('settings.profile.coverRecommended')}</span>
          </div>
          <div className="overflow-hidden rounded-2xl border border-dashed bg-card/50 w-full">
            <div className="aspect-[4/1] w-full min-h-[120px] sm:min-h-[160px]">
              {coverPreview ? (
                <img
                  src={coverPreview}
                  alt="Profile cover preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 sm:gap-3 text-muted-foreground p-4 sm:p-6">
                  <div className="flex h-12 w-12 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-muted/60 shrink-0">
                    <ImagePlus className="h-6 w-6 sm:h-8 sm:w-8" />
                  </div>
                  <p className="text-xs sm:text-sm font-medium">{t('settings.profile.noCover')}</p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground text-center">
                    {t('settings.profile.addCover')}
                  </p>
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-1.5 p-2 sm:p-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 w-7 sm:h-8 sm:w-auto sm:px-2.5 sm:gap-1.5 p-0"
                      disabled={isSaving || isCoverProcessing}
                      onClick={() => coverInputRef.current?.click()}
                    >
                      <span className="flex items-center gap-1.5">
                        <Camera className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        <span className="hidden sm:inline">{coverPreview ? t('settings.profile.changeCover') : t('settings.profile.uploadCover')}</span>
                      </span>
                    </Button>
                    {coverPreview && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 sm:h-8 sm:w-auto sm:px-2.5 sm:gap-1.5 p-0 text-destructive"
                        disabled={isSaving || isCoverProcessing}
                        onClick={() => {
                          setCoverPreview(null)
                          setCoverFile(null)
                          setCoverRemoved(true)
                          setCoverCropSource(null)
                          setCoverCrop({ x: 0, y: 0 })
                          setCoverZoom(1)
                          setCoverCroppedArea(null)
                        }}
                      >
                        <span className="flex items-center gap-1.5">
                          <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          <span className="hidden sm:inline">{t('settings.profile.remove')}</span>
                        </span>
                      </Button>
                    )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 px-2 sm:px-3 pb-2 sm:pb-3">
            <Input
              placeholder="https://example.com/cover.jpg"
              value={coverUrlInput}
              onChange={(e) => setCoverUrlInput(e.target.value)}
              disabled={isSaving || isCoverProcessing}
              className="h-9 sm:h-10 text-sm"
            />
            <div className="flex gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 sm:h-10 text-xs sm:text-sm"
                disabled={isSaving || isCoverProcessing || !coverUrlInput.trim().startsWith('http')}
                onClick={() => {
                  const url = coverUrlInput.trim()
                  if (!url) return
                  setCoverPreview(url)
                  setCoverFile(null)
                  setCoverRemoved(false)
                }}
              >
                {t('settings.profile.useUrl') || 'Use URL'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 sm:h-10 text-xs sm:text-sm"
                disabled={isSaving || isCoverProcessing}
                onClick={() => setCoverUrlInput('')}
              >
                {t('common.clear') || 'Clear'}
              </Button>
            </div>
          </div>
        </section>

        <section className="space-y-2 sm:space-y-3">
          <Label className="text-xs sm:text-sm font-semibold tracking-wide text-muted-foreground">
            {t('settings.profile.avatar')}
          </Label>
          <div className="flex flex-col gap-2.5 sm:gap-3 sm:flex-row sm:items-center">
            {(() => {
              const finalNickname = nickname.trim() || user?.nickname || 'A'
              const colorClass = avatarPreview ? 'bg-muted/60' : getAvatarColor(finalNickname)
              const fullClassName = `relative h-16 w-16 sm:h-20 sm:w-20 md:h-24 md:w-24 shrink-0 overflow-hidden rounded-full border border-border/70 ${colorClass}`

              console.log('[Avatar] Final render - nickname:', finalNickname, 'colorClass:', colorClass, 'fullClassName:', fullClassName)

              return (
                <div
                  key={`avatar-${nickname}-${avatarPreview ? 'preview' : 'generated'}-${Date.now()}`}
                  className={fullClassName}
                >
              {avatarPreview ? (
                <img src={avatarPreview} alt="Avatar preview" className="h-full w-full object-cover" />
              ) : (
                    <div className="flex h-full w-full items-center justify-center text-lg sm:text-xl md:text-2xl font-semibold text-white">
                      {(nickname.trim() || user?.nickname || 'A').charAt(0).toUpperCase()}
                </div>
              )}
            </div>
              );
            })()}
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 w-8 sm:h-9 sm:w-auto sm:px-2.5 sm:gap-1.5 p-0"
                      disabled={isSaving || isAvatarProcessing}
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      <span className="flex items-center gap-1.5">
                        <Camera className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        <span className="hidden sm:inline">{avatarPreview ? t('settings.profile.changeAvatar') : t('settings.profile.uploadAvatar')}</span>
                      </span>
                    </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 sm:h-9 sm:w-auto sm:px-2.5 sm:gap-1.5 p-0 text-destructive"
                        disabled={isSaving || isAvatarProcessing || !avatarPreview}
                        onClick={() => {
                          setAvatarPreview(null)
                          setAvatarFile(null)
                          setAvatarRemoved(true)
                          setAvatarCropSource(null)
                          setAvatarCrop({ x: 0, y: 0 })
                          setAvatarZoom(1)
                          setAvatarCroppedArea(null)
                        }}
                      >
                        <span className="flex items-center gap-1.5">
                          <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          <span className="hidden sm:inline">{t('settings.profile.remove')}</span>
                        </span>
                      </Button>
            </div>
            <div className="w-full sm:max-w-xl flex flex-col sm:flex-row gap-2 sm:gap-3 mt-2">
              <Input
                placeholder="https://example.com/avatar.jpg"
                value={avatarUrlInput}
                onChange={(e) => setAvatarUrlInput(e.target.value)}
                disabled={isSaving || isAvatarProcessing}
                className="h-9 sm:h-10 text-sm"
              />
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 sm:h-10 text-xs sm:text-sm"
                  disabled={isSaving || isAvatarProcessing || !avatarUrlInput.trim().startsWith('http')}
                  onClick={() => {
                    const url = avatarUrlInput.trim()
                    if (!url) return
                    setAvatarPreview(url)
                    setAvatarFile(null)
                    setAvatarRemoved(false)
                  }}
                >
                  {t('settings.profile.useUrl') || 'Use URL'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-9 sm:h-10 text-xs sm:text-sm"
                  disabled={isSaving || isAvatarProcessing}
                  onClick={() => setAvatarUrlInput('')}
                >
                  {t('common.clear') || 'Clear'}
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-3 sm:space-y-4">
        <div className="space-y-1.5 sm:space-y-2">
          <Label htmlFor="settings-nickname" className="text-xs sm:text-sm">{t('settings.profile.nickname')}</Label>
          <Input
            id="settings-nickname"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            placeholder="fluy1337"
            maxLength={60}
            disabled={isSaving}
            className="h-9 sm:h-10 text-sm"
          />
        </div>
        <div className="space-y-1.5 sm:space-y-2">
          <Label htmlFor="settings-tag" className="text-xs sm:text-sm">{t('settings.profile.tag') || 'Tag'}</Label>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">@</span>
            <Input
              id="settings-tag"
              value={tag}
              onChange={(event) => setTag(event.target.value)}
              placeholder="your_tag"
              maxLength={24}
              disabled={isSaving}
              className="h-9 sm:h-10 text-sm"
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            {t('settings.profile.tagHint') || '3-24 chars, letters/numbers/underscore. Must be unique.'}
          </p>
        </div>
        <div className="space-y-1.5 sm:space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="settings-bio" className="text-xs sm:text-sm">{t('settings.profile.bio')}</Label>
              <span className="text-[10px] sm:text-xs text-muted-foreground shrink-0">
                {bioRemaining} {t('settings.profile.charactersLeft')}
              </span>
            </div>
            <textarea
              id="settings-bio"
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              placeholder={t('settings.profile.bioPlaceholder')}
              className="min-h-[100px] sm:min-h-[140px] w-full resize-none rounded-lg border border-border bg-background px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              maxLength={BIO_LIMIT + 10}
              disabled={isSaving}
            />
          </div>
        </section>

        <div className="flex flex-col gap-2 border-t border-dashed pt-4 sm:pt-6 sm:flex-row sm:justify-end">
          <Button 
            variant="ghost" 
            onClick={handleCancel} 
            disabled={isSaving || !hasChanges}
            className="h-9 sm:h-10 text-xs sm:text-sm"
          >
            {t('common.cancel')}
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving || !hasChanges}
            className="gap-1.5 sm:gap-2 h-9 sm:h-10 text-xs sm:text-sm"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
                {t('settings.profile.saving')}
              </>
            ) : (
              t('settings.profile.saveChanges')
            )}
          </Button>
        </div>
          </TabsContent>

          <TabsContent value="contact" className="space-y-4 sm:space-y-6 mt-3 sm:mt-6">
            <section className="space-y-3 sm:space-y-4">
              <div className="space-y-1">
                <Label className="text-xs sm:text-sm font-semibold">{t('settings.profile.contactDetails')}</Label>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {t('settings.profile.contactDetailsDescription')}
            </p>
          </div>
          <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
        <div className="space-y-1.5 sm:space-y-2">
              <Label htmlFor="settings-first-name" className="text-xs sm:text-sm">{t('settings.profile.firstName')}</Label>
              <Input
                id="settings-first-name"
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                placeholder="Alex"
                className="h-9 sm:h-10 text-sm"
              />
            </div>
            <div className="space-y-1.5 sm:space-y-2">
              <Label htmlFor="settings-last-name" className="text-xs sm:text-sm">{t('settings.profile.lastName')}</Label>
              <Input
                id="settings-last-name"
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                placeholder="Rivera"
                className="h-9 sm:h-10 text-sm"
              />
            </div>
            <div className="space-y-1.5 sm:space-y-2">
              <Label htmlFor="settings-contact-email" className="text-xs sm:text-sm">{t('settings.profile.contactEmail')}</Label>
              <div className="relative">
                <Mail className="absolute left-2.5 sm:left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="settings-contact-email"
                  value={contactEmail}
                  onChange={(event) => setContactEmail(event.target.value)}
                  placeholder="hello@aetheris.dev"
                  className="pl-8 sm:pl-9 h-9 sm:h-10 text-sm"
                />
              </div>
              <p className="text-[10px] sm:text-xs text-muted-foreground">
                {t('settings.profile.contactEmailDescription')}
              </p>
            </div>
            <div className="space-y-1.5 sm:space-y-2">
              <Label htmlFor="settings-website" className="text-xs sm:text-sm">{t('settings.profile.website')}</Label>
              <div className="relative">
                <Globe className="absolute left-2.5 sm:left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="settings-website"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                  placeholder="https://aetheris.dev"
                  className="pl-8 sm:pl-9 h-9 sm:h-10 text-sm"
                />
              </div>
            </div>
            <div className="space-y-1.5 sm:space-y-2">
              <Label htmlFor="settings-location" className="text-xs sm:text-sm">{t('settings.profile.location')}</Label>
              <div className="relative">
                <MapPin className="absolute left-2.5 sm:left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="settings-location"
                  value={locationValue}
                  onChange={(event) => setLocationValue(event.target.value)}
                  placeholder="Valencia, Spain"
                  className="pl-8 sm:pl-9 h-9 sm:h-10 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1 border-t border-dashed pt-4">
            <Label className="text-xs sm:text-sm font-semibold">{t('settings.profile.socialProfiles')}</Label>
            <p className="text-xs sm:text-sm text-muted-foreground mb-3">
              {t('settings.profile.socialProfilesDescription')}
            </p>
            <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="settings-discord" className="text-xs sm:text-sm">{t('settings.profile.discord')}</Label>
                <div className="relative">
                  <MessageCircle className="absolute left-2.5 sm:left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="settings-discord" value={discordHandle} onChange={(e) => setDiscordHandle(e.target.value)} placeholder="discord.gg/... or username" className="pl-8 sm:pl-9 h-9 sm:h-10 text-sm" />
                </div>
              </div>
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="settings-telegram" className="text-xs sm:text-sm">{t('settings.profile.telegram')}</Label>
                <div className="relative">
                  <Send className="absolute left-2.5 sm:left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="settings-telegram" value={telegramHandle} onChange={(e) => setTelegramHandle(e.target.value)} placeholder="t.me/username or @username" className="pl-8 sm:pl-9 h-9 sm:h-10 text-sm" />
                </div>
              </div>
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="settings-twitter" className="text-xs sm:text-sm">{t('settings.profile.twitter')}</Label>
                <div className="relative">
                  <Twitter className="absolute left-2.5 sm:left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="settings-twitter" value={twitterHandle} onChange={(e) => setTwitterHandle(e.target.value)} placeholder="@username or x.com/username" className="pl-8 sm:pl-9 h-9 sm:h-10 text-sm" />
                </div>
              </div>
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="settings-github" className="text-xs sm:text-sm">{t('settings.profile.github')}</Label>
                <div className="relative">
                  <Github className="absolute left-2.5 sm:left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="settings-github" value={githubHandle} onChange={(e) => setGithubHandle(e.target.value)} placeholder="github.com/username" className="pl-8 sm:pl-9 h-9 sm:h-10 text-sm" />
                </div>
              </div>
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="settings-vk" className="text-xs sm:text-sm">{t('settings.profile.vk')}</Label>
                <div className="relative">
                  <Globe className="absolute left-2.5 sm:left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="settings-vk" value={vkHandle} onChange={(e) => setVkHandle(e.target.value)} placeholder="vk.com/username or id123456" className="pl-8 sm:pl-9 h-9 sm:h-10 text-sm" />
                </div>
              </div>
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="settings-whatsapp" className="text-xs sm:text-sm">{t('settings.profile.whatsapp')}</Label>
                <div className="relative">
                  <MessageSquare className="absolute left-2.5 sm:left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="settings-whatsapp" value={whatsappHandle} onChange={(e) => setWhatsappHandle(e.target.value)} placeholder="+1234567890 or wa.me/1234567890" className="pl-8 sm:pl-9 h-9 sm:h-10 text-sm" />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-dashed pt-3 sm:pt-4 sm:flex-row sm:justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleContactReset}
              disabled={!contactOrSocialHasChanges || contactSaving}
              className="h-9 sm:h-10 text-xs sm:text-sm"
            >
              {t('common.reset')}
            </Button>
            <Button
              size="sm"
              onClick={handleContactSave}
              disabled={!contactOrSocialHasChanges || contactSaving}
              className="gap-1.5 sm:gap-2 h-9 sm:h-10 text-xs sm:text-sm"
            >
              {contactSaving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
                  {t('settings.profile.saving')}
                </>
              ) : (
                t('settings.profile.saveContactInfo')
              )}
            </Button>
          </div>
            </section>
          </TabsContent>

          <TabsContent value="professional" className="space-y-4 sm:space-y-6 mt-3 sm:mt-6">
            <section className="space-y-3 sm:space-y-4">
              <div className="space-y-1">
                <Label className="text-xs sm:text-sm font-semibold">{t('settings.profile.professionalProfile')}</Label>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {t('settings.profile.professionalProfileDescription')}
                </p>
              </div>
              <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
                <div className="space-y-1.5 sm:space-y-2 md:col-span-2">
                  <Label htmlFor="settings-headline" className="text-xs sm:text-sm">{t('settings.profile.headline')}</Label>
                  <Input
                    id="settings-headline"
                    value={headline}
                    onChange={(event) => setHeadline(event.target.value)}
                    placeholder={t('settings.profile.headlinePlaceholder')}
                    className="h-9 sm:h-10 text-sm"
                  />
                </div>
                <div className="space-y-1.5 sm:space-y-2">
                  <Label htmlFor="settings-role" className="text-xs sm:text-sm">{t('settings.profile.currentRole')}</Label>
                  <Input
                    id="settings-role"
                    value={currentRole}
                    onChange={(event) => setCurrentRole(event.target.value)}
                    placeholder="Design Director"
                    className="h-9 sm:h-10 text-sm"
                  />
                </div>
                <div className="space-y-1.5 sm:space-y-2">
                  <Label htmlFor="settings-company" className="text-xs sm:text-sm">{t('settings.profile.currentCompany')}</Label>
                  <Input
                    id="settings-company"
                    value={currentCompany}
                    onChange={(event) => setCurrentCompany(event.target.value)}
                    placeholder="Aetheris Studio"
                    className="h-9 sm:h-10 text-sm"
                  />
                </div>
                <div className="space-y-1.5 sm:space-y-2">
                  <Label htmlFor="settings-experience" className="text-xs sm:text-sm">{t('settings.profile.experience')}</Label>
                  <Input
                    id="settings-experience"
                    value={experienceLevel}
                    onChange={(event) => setExperienceLevel(event.target.value)}
                    placeholder="8+ years in product design"
                    className="h-9 sm:h-10 text-sm"
                  />
                </div>
                <div className="space-y-1.5 sm:space-y-2">
                  <Label htmlFor="settings-timezone" className="text-xs sm:text-sm">{t('settings.profile.timezone')}</Label>
                  <Input
                    id="settings-timezone"
                    value={timezone}
                    onChange={(event) => setTimezone(event.target.value)}
                    placeholder="UTC+1 · CET"
                    className="h-9 sm:h-10 text-sm"
                  />
                </div>
                <div className="space-y-1.5 sm:space-y-2">
                  <Label htmlFor="settings-pronouns" className="text-xs sm:text-sm">{t('settings.profile.pronouns')}</Label>
                  <Input
                    id="settings-pronouns"
                    value={pronouns}
                    onChange={(event) => setPronouns(event.target.value)}
                    placeholder="she/they"
                    className="h-9 sm:h-10 text-sm"
                  />
                </div>
                <div className="space-y-1.5 sm:space-y-2 md:col-span-2">
                  <Label htmlFor="settings-availability" className="text-xs sm:text-sm">{t('settings.profile.availabilityNote')}</Label>
                  <textarea
                    id="settings-availability"
                    value={availability}
                    onChange={(event) => setAvailability(event.target.value)}
                    placeholder={t('settings.profile.availabilityPlaceholder')}
                    className="min-h-[80px] sm:min-h-[90px] w-full resize-none rounded-lg border border-border bg-background px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    maxLength={200}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-2 border-t border-dashed pt-3 sm:pt-4 sm:flex-row sm:justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleProfessionalReset}
                  disabled={!professionalHasChanges || professionalSaving}
                  className="shrink-0 h-9 sm:h-10 text-xs sm:text-sm"
                >
                  {t('common.reset')}
                </Button>
                <Button
                  size="sm"
                  onClick={handleProfessionalSave}
                  disabled={!professionalHasChanges || professionalSaving}
                  className="gap-1.5 sm:gap-2 shrink-0 h-9 sm:h-10 text-xs sm:text-sm"
                >
                  {professionalSaving ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin shrink-0" />
                      <span>{t('settings.profile.saving')}</span>
                    </>
                  ) : (
                    <span>{t('settings.profile.saveProfessionalInfo')}</span>
                  )}
                </Button>
              </div>
            </section>

            <Separator />

            <section className="space-y-3 sm:space-y-4">
              <div className="space-y-1">
                <Label className="text-xs sm:text-sm font-semibold">{t('settings.profile.focusVisibility')}</Label>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {t('settings.profile.focusVisibilityDescription')}
            </p>
          </div>
          <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
            <div className="space-y-1.5 sm:space-y-2 md:col-span-2">
              <Label htmlFor="settings-languages" className="text-xs sm:text-sm">{t('settings.profile.languages')}</Label>
              <Input
                id="settings-languages"
                value={languages}
                onChange={(event) => setLanguages(event.target.value)}
                placeholder="English, Spanish (ES), Catalan"
                className="h-9 sm:h-10 text-sm"
              />
            </div>
            <div className="space-y-1.5 sm:space-y-2 md:col-span-2">
              <Label htmlFor="settings-focus" className="text-xs sm:text-sm">{t('settings.profile.focusAreas')}</Label>
          <textarea
                id="settings-focus"
                value={focusAreas}
                onChange={(event) => setFocusAreas(event.target.value)}
                placeholder="Calm product strategy, accessibility systems, editorial tooling, long-form craft."
                className="min-h-[100px] sm:min-h-[120px] w-full resize-none rounded-lg border border-border bg-background px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                maxLength={320}
          />
        </div>
            <div className="space-y-1.5 sm:space-y-2 md:col-span-2">
              <Label htmlFor="settings-learning" className="text-xs sm:text-sm">{t('settings.profile.currentlyLearning')}</Label>
              <textarea
                id="settings-learning"
                value={currentlyLearning}
                onChange={(event) => setCurrentlyLearning(event.target.value)}
                placeholder="Studying tactile motion systems and authoring workflows for multi-sensory mediums."
                className="min-h-[80px] sm:min-h-[90px] w-full resize-none rounded-lg border border-border bg-background px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                maxLength={280}
              />
            </div>
            <div className="space-y-1.5 sm:space-y-2">
              <Label htmlFor="settings-office-hours" className="text-xs sm:text-sm">{t('settings.profile.officeHours')}</Label>
              <Input
                id="settings-office-hours"
                value={officeHours}
                onChange={(event) => setOfficeHours(event.target.value)}
                placeholder="Replies within 48h · Best between 10:00 and 16:00 CET"
                className="h-9 sm:h-10 text-sm"
              />
            </div>
            <div className="space-y-1.5 sm:space-y-2 md:col-span-2">
              <Label htmlFor="settings-collaboration" className="text-xs sm:text-sm">{t('settings.profile.collaborationNotes')}</Label>
              <textarea
                id="settings-collaboration"
                value={collaborationNotes}
                onChange={(event) => setCollaborationNotes(event.target.value)}
                placeholder="Open to paired writing, guest lectures, and design audits for creator platforms."
                className="min-h-[80px] sm:min-h-[90px] w-full resize-none rounded-lg border border-border bg-background px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                maxLength={240}
              />
            </div>
          </div>

          <div className="space-y-3 sm:space-y-4 rounded-lg border border-dashed bg-muted/20 p-3 sm:p-4">
            <div className="space-y-1.5 sm:space-y-2">
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('settings.profile.availability')}</p>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                <Button
                  type="button"
                  variant={openToMentoring ? 'secondary' : 'outline'}
                  size="sm"
                  className="flex items-center gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
                  onClick={() => setOpenToMentoring((value) => !value)}
                  aria-pressed={openToMentoring}
                >
                  <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">{t('settings.profile.openToMentoring')}</span>
                  <span className="sm:hidden">{t('settings.profile.mentoring')}</span>
                </Button>
                <Button
                  type="button"
                  variant={openToConsulting ? 'secondary' : 'outline'}
                  size="sm"
                  className="flex items-center gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
                  onClick={() => setOpenToConsulting((value) => !value)}
                  aria-pressed={openToConsulting}
                >
                  <Briefcase className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">{t('settings.profile.openToConsulting')}</span>
                  <span className="sm:hidden">{t('settings.profile.consulting')}</span>
                </Button>
                <Button
                  type="button"
                  variant={openToSpeaking ? 'secondary' : 'outline'}
                  size="sm"
                  className="flex items-center gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
                  onClick={() => setOpenToSpeaking((value) => !value)}
                  aria-pressed={openToSpeaking}
                >
                  <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">{t('settings.profile.openToSpeaking')}</span>
                  <span className="sm:hidden">{t('settings.profile.speaking')}</span>
                </Button>
              </div>
            </div>

            <div className="space-y-1.5 sm:space-y-2">
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('settings.profile.preferredContactMethod')}</p>
              <div className="grid gap-2 sm:gap-2 sm:grid-cols-2">
                {contactMethodOptions.map((option) => {
                  const isSelected = preferredContactMethod === option.value
                  return (
                    <TooltipProvider key={option.value}>
                      <Tooltip>
                        <TooltipTrigger>
                  <Button
                    type="button"
                            variant={isSelected ? 'default' : 'outline'}
                    className={cn(
                              'h-full justify-start gap-1 py-2 sm:py-3 px-2 sm:px-3 text-left min-w-0 w-full',
                              isSelected && 'border-primary'
                    )}
                    onClick={() => setPreferredContactMethod(option.value)}
                            aria-pressed={isSelected}
                          >
                            <div className="flex flex-col gap-0.5 min-w-0 flex-1 overflow-hidden">
                              <span className={cn(
                                'text-xs sm:text-sm font-semibold truncate',
                                isSelected ? 'text-primary-foreground' : 'text-foreground'
                              )}>
                                {option.label}
                              </span>
                              <span className={cn(
                                'text-[10px] sm:text-xs truncate',
                                isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground'
                              )}>
                                {option.helper}
                              </span>
                            </div>
                  </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-xs">
                          <div className="flex flex-col gap-0.5">
                            <span className="font-semibold">{option.label}</span>
                            <span className="text-muted-foreground">{option.helper}</span>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )
                })}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="settings-newsletter-name">Newsletter name</Label>
                <Input
                  id="settings-newsletter-name"
                  value={newsletterName}
                  onChange={(event) => setNewsletterName(event.target.value)}
                  placeholder="Field Notes by Noelle"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-newsletter-url">Newsletter link</Label>
                <Input
                  id="settings-newsletter-url"
                  value={newsletterUrl}
                  onChange={(event) => setNewsletterUrl(event.target.value)}
                  placeholder="https://newsletter.aetheris.dev"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-dashed pt-4 sm:flex-row sm:justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleInsightsReset}
              disabled={!insightsHasChanges || insightsSaving}
            >
              {t('common.reset')}
            </Button>
            <Button
              size="sm"
              onClick={handleInsightsSave}
              disabled={!insightsHasChanges || insightsSaving}
              className="gap-2"
            >
              {insightsSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('settings.profile.saving')}
                </>
              ) : (
                t('settings.profile.saveFocusVisibility')
              )}
            </Button>
          </div>
            </section>
          </TabsContent>
        </Tabs>

        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleAvatarChange}
        />
        <input
          ref={coverInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleCoverChange}
        />

        <Dialog open={isCoverCropOpen} onOpenChange={(open) => (open ? setIsCoverCropOpen(true) : handleCancelCoverCrop())}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader className="space-y-2 text-left">
              <DialogTitle>{t('settings.profile.adjustProfileCover')}</DialogTitle>
              <DialogDescription>
                {t('settings.profile.adjustProfileCoverDescription')}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <div className="space-y-4">
                <div className="relative w-full max-w-[min(640px,95vw)] aspect-[4/1] overflow-hidden rounded-xl border border-border/70 bg-muted/40 mx-auto">
                  {coverCropSource ? (
                    <>
                      <Cropper
                        image={coverCropSource}
                        crop={coverCrop}
                        zoom={coverZoom}
                        aspect={4 / 1}
                        onCropChange={setCoverCrop}
                        onZoomChange={setCoverZoom}
                        onCropComplete={handleCoverCropComplete}
                        restrictPosition={false}
                      />
                      <div className="pointer-events-none absolute inset-0 border border-white/20" />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-black/10" />
                    </>
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                      {t('settings.profile.waitingForImage')}
                    </div>
                  )}
                  <div className="pointer-events-none absolute left-4 top-4 hidden items-center gap-2 rounded-full border border-border/40 bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur md:flex">
                    <Badge variant="secondary" className="rounded-sm px-2 py-0.5 uppercase tracking-wide">
                      4:1
                    </Badge>
                    {t('settings.profile.wideBanner')}
                  </div>
                </div>

                <div className="rounded-lg border border-border/70 bg-card/80 p-4 shadow-sm">
                  <div className="flex items-center justify-between text-sm font-medium">
                    <span>{t('settings.profile.zoom')}</span>
                    <span className="text-muted-foreground">{coverZoom.toFixed(1)}×</span>
                  </div>
                  <Slider
                    value={[coverZoom]}
                    min={1}
                    max={3}
                    step={0.1}
                    onValueChange={(value) => setCoverZoom(value[0] ?? 1)}
                    disabled={isCoverProcessing}
                    className="mt-3"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <Card className="h-full border-border/60 bg-muted/30">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold">{t('settings.profile.coverGuidelines')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm text-muted-foreground">
                    <div className="space-y-2">
                      <p className="font-medium text-foreground">{t('settings.profile.keepFocusCentered')}</p>
                      <p>{t('settings.profile.keepFocusCenteredDescription')}</p>
                    </div>
                    <Separator className="bg-border/60" />
                    <div className="space-y-2">
                      <p className="font-medium text-foreground">{t('settings.profile.useLargeImages')}</p>
                      <p>{t('settings.profile.useLargeImagesDescription', { size: '1600×600px' })}</p>
                    </div>
                    <Separator className="bg-border/60" />
        <div className="space-y-2">
                      <p className="font-medium text-foreground">{t('settings.profile.reEditAnytime')}</p>
                      <p>{t('settings.profile.reEditAnytimeDescription')}</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            <DialogFooter className="mt-6">
              <Button variant="ghost" onClick={handleCancelCoverCrop} disabled={isCoverProcessing}>
                {t('common.cancel')}
              </Button>
              <Button onClick={handleConfirmCoverCrop} disabled={isCoverProcessing || !coverCroppedArea} className="gap-2">
                {isCoverProcessing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    {t('settings.profile.processing')}
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    {t('settings.profile.useImage')}
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isAvatarCropOpen} onOpenChange={(open) => (open ? setIsAvatarCropOpen(true) : handleCancelAvatarCrop())}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader className="space-y-2 text-left shrink-0">
              <DialogTitle>{t('settings.profile.adjustAvatar')}</DialogTitle>
              <DialogDescription>
                {t('settings.profile.adjustAvatarDescription')}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 min-h-0">
              <div className="relative mx-auto overflow-hidden rounded-full border border-border/70 bg-muted/40 w-[min(380px,85vw,50vh)] h-[min(380px,85vw,50vh)]">
                {avatarCropSource ? (
                  <>
                    <Cropper
                      image={avatarCropSource}
                      crop={avatarCrop}
                      zoom={avatarZoom}
                      aspect={1}
                      onCropChange={setAvatarCrop}
                      onZoomChange={setAvatarZoom}
                      onCropComplete={handleAvatarCropComplete}
                      restrictPosition={false}
                    />
                    <div className="pointer-events-none absolute inset-0 rounded-full border border-white/20" />
                    <div className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-t from-black/20 via-transparent to-black/10" />
                  </>
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                      {t('settings.profile.waitingForImage')}
                  </div>
                )}
                <div className="pointer-events-none absolute left-1/2 top-4 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-border/40 bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur sm:flex">
                  <Badge variant="secondary" className="rounded-sm px-2 py-0.5 uppercase tracking-wide">
                    1:1
                  </Badge>
                  {t('settings.profile.squareCrop')}
                </div>
              </div>

              <div className="rounded-lg border border-border/70 bg-card/80 p-4 shadow-sm max-w-[min(380px,85vw)] mx-auto">
                <div className="flex items-center justify-between text-sm font-medium">
                  <span>{t('settings.profile.zoom')}</span>
                  <span className="text-muted-foreground">{avatarZoom.toFixed(1)}×</span>
                </div>
                <Slider
                  value={[avatarZoom]}
                  min={1}
                  max={4}
                  step={0.1}
                  onValueChange={(value) => setAvatarZoom(value[0] ?? 1)}
                  disabled={isAvatarProcessing}
                  className="mt-3"
                />
              </div>
            </div>

            <DialogFooter className="mt-6">
              <Button variant="ghost" onClick={handleCancelAvatarCrop} disabled={isAvatarProcessing}>
                {t('common.cancel')}
              </Button>
              <Button onClick={handleConfirmAvatarCrop} disabled={isAvatarProcessing || !avatarCroppedArea} className="gap-2">
                {isAvatarProcessing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    {t('settings.profile.processing')}
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    {t('settings.profile.useImage')}
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
    </div>
  )
}
