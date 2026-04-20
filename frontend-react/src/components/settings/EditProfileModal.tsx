import { useState, useRef } from 'react'
import { useNavigate } from 'react-router'
import { Camera, X, Plus, CircleNotch, Check, Link as LinkIcon, Lock } from '@phosphor-icons/react'
import Cropper, { type Area } from 'react-easy-crop'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Drawer } from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { createCroppedImageBlob } from '@/lib/image-crop'
import { USERNAME_MAX_LENGTH, PROFILE_TAG_MAX_LENGTH } from '@/lib/profile-constants'
import { useSubscription } from '@/hooks/useSubscription'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { DEFAULT_BANNERS } from '@/lib/defaultBanners'

const BIO_LIMIT = 280
const MAX_IMAGE_SIZE = 2 * 1024 * 1024 // 2 МБ

interface EditProfileModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isMobile?: boolean
  nickname: string
  bio: string
  tag: string
  avatarPreview: string | null
  coverPreview: string | null
  onNicknameChange: (value: string) => void
  onBioChange: (value: string) => void
  onTagChange: (value: string) => void
  onAvatarChange: (file: File | null, removed: boolean) => void
  onCoverChange: (file: File | null, removed: boolean) => void
  onAvatarUrlChange?: (url: string) => void
  onCoverUrlChange?: (url: string) => void
  onSave: () => Promise<void>
  isSaving: boolean
  t: (key: string, params?: Record<string, any>) => string
}

export function EditProfileModal({
  open,
  onOpenChange,
  isMobile = false,
  nickname,
  bio,
  tag,
  avatarPreview,
  coverPreview,
  onNicknameChange,
  onBioChange,
  onTagChange,
  onAvatarChange,
  onCoverChange,
  onAvatarUrlChange,
  onCoverUrlChange,
  onSave,
  isSaving,
  t,
}: EditProfileModalProps) {
  const avatarInputRef = useRef<HTMLInputElement | null>(null)
  const coverInputRef = useRef<HTMLInputElement | null>(null)
  const { isVoyager } = useSubscription()
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()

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
  const [isAvatarProcessing, setIsAvatarProcessing] = useState(false)
  const [isCoverProcessing, setIsCoverProcessing] = useState(false)
  const [localAvatarPreview, setLocalAvatarPreview] = useState<string | null>(avatarPreview)
  const [localCoverPreview, setLocalCoverPreview] = useState<string | null>(coverPreview)
  
  // URL input states
  const [showAvatarUrlInput, setShowAvatarUrlInput] = useState(false)
  const [showCoverUrlInput, setShowCoverUrlInput] = useState(false)
  const [avatarUrlInput, setAvatarUrlInput] = useState('')
  const [coverUrlInput, setCoverUrlInput] = useState('')
  
  // Store original URL/filename for display
  const [coverSourceUrl, setCoverSourceUrl] = useState<string>('')
  const [avatarSourceUrl, setAvatarSourceUrl] = useState<string>('')

  // Accordion state (как в Contact & Social и Professional Profile)
  const [openAccordion, setOpenAccordion] = useState<string>('images')

  // Focus states
  const [isBioFocused, setIsBioFocused] = useState(false)
  const [isNicknameFocused, setIsNicknameFocused] = useState(false)
  const [isTagFocused, setIsTagFocused] = useState(false)
  const [isCoverUrlInputFocused, setIsCoverUrlInputFocused] = useState(false)
  const [isAvatarUrlInputFocused, setIsAvatarUrlInputFocused] = useState(false)

  const bioLength = bio?.length ?? 0
  const bioRemaining = BIO_LIMIT - bioLength
  const URL_LIMIT = 500

  const handleAvatarFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert(t('settings.profile.invalidImageFormat'))
      event.target.value = ''
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      alert(t('settings.profile.imageTooLarge', { size: '2MB' }))
      event.target.value = ''
      return
    }

    const isAnimatedCandidate = file.type === 'image/gif' || file.type === 'image/webp'
    if (isAnimatedCandidate) {
      if (!isVoyager) {
        alert(
          t('settings.profile.animatedImagesPremiumOnly', {
            defaultValue: 'Анимированные аватары доступны только с подпиской.',
          })
        )
        event.target.value = ''
        return
      }

      const url = URL.createObjectURL(file)
      if (localAvatarPreview && localAvatarPreview.startsWith('blob:')) {
        URL.revokeObjectURL(localAvatarPreview)
      }
      setAvatarSourceUrl(file.name)
      setLocalAvatarPreview(url)
      onAvatarChange(file, false)
      setIsAvatarCropOpen(false)
      setAvatarCropSource(null)
      event.target.value = ''
      return
    }

    const url = URL.createObjectURL(file)
    setAvatarSourceUrl(file.name) // Сохраняем имя файла для отображения
    setAvatarCropSource(url)
    setAvatarCrop({ x: 0, y: 0 })
    setAvatarZoom(1)
    setAvatarCroppedArea(null)
    setIsAvatarCropOpen(true)
    event.target.value = ''
  }

  const handleCoverFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert(t('settings.profile.invalidImageFormat'))
      event.target.value = ''
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      alert(t('settings.profile.imageTooLarge', { size: '2MB' }))
      event.target.value = ''
      return
    }

    const isAnimatedCandidate = file.type === 'image/gif' || file.type === 'image/webp'
    if (isAnimatedCandidate) {
      if (!isVoyager) {
        alert(
          t('settings.profile.animatedImagesPremiumOnly', {
            defaultValue: 'Анимированные баннеры доступны только с подпиской.',
          })
        )
        event.target.value = ''
        return
      }

      const url = URL.createObjectURL(file)
      if (localCoverPreview && localCoverPreview.startsWith('blob:')) {
        URL.revokeObjectURL(localCoverPreview)
      }
      setCoverSourceUrl(file.name)
      setLocalCoverPreview(url)
      onCoverChange(file, false)
      setIsCoverCropOpen(false)
      setCoverCropSource(null)
      event.target.value = ''
      return
    }

    const url = URL.createObjectURL(file)
    setCoverSourceUrl(file.name) // Сохраняем имя файла для отображения
    setCoverCropSource(url)
    setCoverCrop({ x: 0, y: 0 })
    setCoverZoom(1)
    setCoverCroppedArea(null)
    setIsCoverCropOpen(true)
    event.target.value = ''
  }

  const handleConfirmAvatarCrop = async () => {
    if (!avatarCropSource || !avatarCroppedArea) return
    setIsAvatarProcessing(true)
    try {
      const blob = await createCroppedImageBlob(avatarCropSource, avatarCroppedArea)
      const file = new File([blob], `avatar-${Date.now()}.jpg`, { type: blob.type || 'image/jpeg' })
      const previewUrl = URL.createObjectURL(blob)

      if (localAvatarPreview && localAvatarPreview.startsWith('blob:')) {
        URL.revokeObjectURL(localAvatarPreview)
      }

      setLocalAvatarPreview(previewUrl)
      onAvatarChange(file, false)
      setIsAvatarCropOpen(false)
    } catch (error) {
      console.error('Failed to crop avatar', error)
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

      if (localCoverPreview && localCoverPreview.startsWith('blob:')) {
        URL.revokeObjectURL(localCoverPreview)
      }

      setLocalCoverPreview(previewUrl)
      onCoverChange(file, false)
      setIsCoverCropOpen(false)
    } catch (error) {
      console.error('Failed to crop cover', error)
    } finally {
      setIsCoverProcessing(false)
    }
  }

  const handleAvatarUrlSubmit = () => {
    if (avatarUrlInput.trim() && onAvatarUrlChange) {
      const url = avatarUrlInput.trim()
      setLocalAvatarPreview(url)
      setAvatarSourceUrl(url) // Сохраняем URL для отображения
      onAvatarUrlChange(url)
      setAvatarUrlInput('')
      setShowAvatarUrlInput(false)
    }
  }

  const handleCoverUrlSubmit = () => {
    if (coverUrlInput.trim() && onCoverUrlChange) {
      const url = coverUrlInput.trim()
      setLocalCoverPreview(url)
      setCoverSourceUrl(url) // Сохраняем URL для отображения
      onCoverUrlChange(url)
      setCoverUrlInput('')
      setShowCoverUrlInput(false)
    }
  }

  const content = (
    <div className="flex flex-col h-full max-h-full overflow-hidden">
      {/* Header — как в Themes Gallery с кнопкой закрытия */}
      <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
        <h2 className="text-lg font-semibold truncate min-w-0">{t('settings.profile.editProfile')}</h2>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-surface-hover transition-colors shrink-0"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Content — тот же стиль, что в Contact & Social и Professional Profile */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 space-y-4 min-h-0">
        <Accordion type="single" value={openAccordion} onValueChange={setOpenAccordion} collapsible>
          {/* Секция 1: Обложка и аватар (открыта по умолчанию) */}
          <AccordionItem value="images">
            <AccordionTrigger>
              <Label className="text-sm font-semibold">{t('settings.profile.cover')} & {t('settings.profile.avatar')}</Label>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-5">
                {/* Cover — превью + контролы */}
                <section className="space-y-2">
                  <Label className="text-xs text-muted-foreground font-medium ml-1">{t('settings.profile.cover')}</Label>
                  <div className="space-y-2">
                    <div className="group relative overflow-hidden rounded-[var(--radius-md)] border border-border bg-muted/20 transition-colors hover:bg-muted/40">
                      <div className="aspect-[4/1] w-full min-h-[80px] sm:min-h-[100px] flex items-center justify-center">
                        {localCoverPreview || coverPreview ? (
                          <img src={localCoverPreview || coverPreview || ''} alt="Cover" className="h-full w-full object-cover" />
                        ) : (
                          <Plus size={24} className="text-muted-foreground/40 transition-colors group-hover:text-muted-foreground/60" />
                        )}
                      </div>
                    </div>
                    {/* Контролы: при картинке — удалить; иначе — дефолтные баннеры + кастомная загрузка (Voyager) */}
                    {(localCoverPreview || coverPreview) ? (
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex-1 min-w-0 flex items-center gap-2 rounded-[var(--radius-sm)] border border-input bg-background h-10 px-3">
                          <LinkIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
                          <span className="text-sm text-foreground truncate min-w-0 flex-1">
                            {coverSourceUrl || (localCoverPreview || coverPreview || '')}
                          </span>
                        </div>
                        <Button variant="outline" size="icon" className="h-10 w-10 shrink-0" onClick={() => { setLocalCoverPreview(null); onCoverChange(null, true); setShowCoverUrlInput(false); setCoverUrlInput(''); setCoverSourceUrl(''); }}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        {/* Дефолтные баннеры — доступны всем */}
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground/70">{t('settings.profile.defaultBanners') || 'Default banners'}</Label>
                          <div className="grid grid-cols-6 gap-1.5">
                            {DEFAULT_BANNERS.map((banner) => (
                              <button
                                key={banner.id}
                                type="button"
                                className="aspect-[4/1] rounded-[var(--radius-sm)] overflow-hidden border border-border hover:border-primary/50 transition-colors focus:outline-none focus:ring-1 focus:ring-primary"
                                style={{ background: banner.preview }}
                                onClick={() => {
                                  setLocalCoverPreview(banner.dataUri)
                                  setCoverSourceUrl(banner.name)
                                  if (onCoverUrlChange) onCoverUrlChange(banner.dataUri)
                                }}
                                title={banner.name}
                              />
                            ))}
                          </div>
                        </div>
                        {/* Кастомная загрузка — только Voyager */}
                        {isVoyager ? (
                          showCoverUrlInput ? (
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="relative flex-1 min-w-0">
                                <Input
                                  value={coverUrlInput}
                                  onChange={(e) => setCoverUrlInput(e.target.value)}
                                  placeholder={t('settings.profile.pasteUrl')}
                                  onFocus={() => setIsCoverUrlInputFocused(true)}
                                  onBlur={() => setIsCoverUrlInputFocused(false)}
                                  maxLength={URL_LIMIT}
                                  className={cn("h-10 text-sm flex-1 min-w-0", isCoverUrlInputFocused ? "pr-12" : "pr-3")}
                                  onKeyDown={(e) => e.key === 'Enter' && handleCoverUrlSubmit()}
                                  autoFocus
                                />
                                {isCoverUrlInputFocused && (
                                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                                    {URL_LIMIT - coverUrlInput.length}
                                  </span>
                                )}
                              </div>
                              <Button variant="default" size="sm" className="h-10 shrink-0 gap-1.5" onClick={handleCoverUrlSubmit} disabled={!coverUrlInput.trim()}>
                                <Check size={16} />
                                <span className="hidden sm:inline">{t('common.apply')}</span>
                              </Button>
                              <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0" onClick={() => { setShowCoverUrlInput(false); setCoverUrlInput(''); }}>
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <Button variant="outline" className="h-10 gap-2 flex-1 min-w-0 justify-start" onClick={() => coverInputRef.current?.click()}>
                                <Camera size={16} className="shrink-0" />
                                <span className="truncate">{isMobile ? t('common.upload') : t('settings.profile.uploadCover')}</span>
                              </Button>
                              <Button variant="outline" className="h-10 min-[460px]:gap-2 min-[460px]:px-4 px-0 w-10 min-[460px]:w-auto justify-center" onClick={() => setShowCoverUrlInput(true)}>
                                <LinkIcon className="h-4 w-4 shrink-0" />
                                <span className="hidden min-[460px]:inline truncate">{t('settings.profile.pasteUrl')}</span>
                              </Button>
                            </div>
                          )
                        ) : (
                          <Button variant="outline" className="h-10 gap-2 w-full justify-center" onClick={() => navigate(`${communityBase}/pricing`)}>
                            <Lock size={16} className="shrink-0" />
                            <span className="truncate">{t('settings.profile.customBannerVoyagerOnly') || 'Custom banner — Voyager only'}</span>
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </section>

                {/* Avatar — более крупный круг, контролы справа (desktop) или снизу (mobile) */}
                <section className="space-y-3">
                  <Label className="text-xs text-muted-foreground font-medium">{t('settings.profile.avatar')} <span className="text-muted-foreground/60">(max 2MB)</span></Label>
                  <div className="flex items-start gap-4">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[var(--radius-lg)] border-2 border-border bg-muted">
                      {localAvatarPreview || avatarPreview ? (
                        <img src={localAvatarPreview || avatarPreview || ''} alt="Avatar" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xl font-semibold text-muted-foreground">
                          {nickname.charAt(0).toUpperCase() || '?'}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      {(localAvatarPreview || avatarPreview) ? (
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="flex-1 min-w-0 flex items-center gap-2 rounded-[var(--radius-sm)] border border-input bg-background h-10 px-3">
                            <LinkIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
                            <span className="text-sm text-foreground truncate min-w-0 flex-1">
                              {avatarSourceUrl || (localAvatarPreview || avatarPreview || '')}
                            </span>
                          </div>
                          <Button variant="outline" size="icon" className="h-10 w-10 shrink-0" onClick={() => { setLocalAvatarPreview(null); onAvatarChange(null, true); setShowAvatarUrlInput(false); setAvatarUrlInput(''); setAvatarSourceUrl(''); }}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : showAvatarUrlInput ? (
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="relative flex-1 min-w-0">
                            <Input
                              value={avatarUrlInput}
                              onChange={(e) => setAvatarUrlInput(e.target.value)}
                              placeholder={t('settings.profile.pasteUrl')}
                              onFocus={() => setIsAvatarUrlInputFocused(true)}
                              onBlur={() => setIsAvatarUrlInputFocused(false)}
                              maxLength={URL_LIMIT}
                              className={cn("h-10 text-sm flex-1 min-w-0", isAvatarUrlInputFocused ? "pr-12" : "pr-3")}
                              onKeyDown={(e) => e.key === 'Enter' && handleAvatarUrlSubmit()}
                              autoFocus
                            />
                            {isAvatarUrlInputFocused && (
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                                {URL_LIMIT - avatarUrlInput.length}
                              </span>
                            )}
                          </div>
                          <Button variant="default" size="sm" className="h-10 shrink-0 gap-1.5" onClick={handleAvatarUrlSubmit} disabled={!avatarUrlInput.trim()}>
                            <Check size={16} />
                            <span className="hidden sm:inline">{t('common.apply')}</span>
                          </Button>
                          <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0" onClick={() => { setShowAvatarUrlInput(false); setAvatarUrlInput(''); }}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <Button variant="outline" className="h-10 gap-2 flex-1 min-w-0 justify-start" onClick={() => avatarInputRef.current?.click()}>
                            <Camera size={16} className="shrink-0" />
                            <span className="truncate">{isMobile ? t('common.upload') : t('settings.profile.uploadAvatar')}</span>
                          </Button>
                          <Button variant="outline" className="h-10 min-[380px]:gap-2 min-[380px]:px-4 px-0 w-10 min-[380px]:w-auto justify-center" onClick={() => setShowAvatarUrlInput(true)}>
                            <LinkIcon className="h-4 w-4 shrink-0" />
                            <span className="hidden min-[380px]:inline truncate">{t('settings.profile.pasteUrl')}</span>
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            </AccordionContent>
          </AccordionItem>

          <Separator />

          {/* Секция 2: Никнейм и тег */}
          <AccordionItem value="identity">
            <AccordionTrigger>
              <Label className="text-sm font-semibold">{t('settings.profile.nickname')} & {t('settings.profile.tag')}</Label>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-4">
                <section className="space-y-2">
                  <Label htmlFor="edit-nickname" className="text-xs text-muted-foreground">{t('settings.profile.nickname')}</Label>
                  <div className="relative">
                    <Input
                      id="edit-nickname"
                      value={nickname}
                      onChange={(e) => onNicknameChange(e.target.value)}
                      onFocus={() => setIsNicknameFocused(true)}
                      onBlur={() => setIsNicknameFocused(false)}
                      placeholder=""
                      maxLength={USERNAME_MAX_LENGTH}
                      className={cn("h-10", isNicknameFocused ? "pr-12" : "pr-3")}
                    />
                    {isNicknameFocused && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                        {USERNAME_MAX_LENGTH - nickname.length}
                      </span>
                    )}
                  </div>
                </section>
                <section className="space-y-2">
                  <Label htmlFor="edit-tag" className="text-xs text-muted-foreground">{t('settings.profile.tag')}</Label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground shrink-0">@</span>
                    <div className="relative flex-1 min-w-0">
                      <Input
                        id="edit-tag"
                        value={tag}
                        onChange={(e) => onTagChange(e.target.value)}
                        onFocus={() => setIsTagFocused(true)}
                        onBlur={() => setIsTagFocused(false)}
                        placeholder={t('settings.profile.tagHint')}
                        maxLength={PROFILE_TAG_MAX_LENGTH}
                        className={cn("h-10", isTagFocused ? "pr-12" : "pr-3")}
                      />
                      {isTagFocused && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-in fade-in duration-200">
                          {PROFILE_TAG_MAX_LENGTH - tag.length}
                        </span>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            </AccordionContent>
          </AccordionItem>

          <Separator />

          {/* Секция 3: Био */}
          <AccordionItem value="bio">
            <AccordionTrigger>
              <Label className="text-sm font-semibold">{t('settings.profile.bio')}</Label>
            </AccordionTrigger>
            <AccordionContent>
              <section className="space-y-2">
                <Label htmlFor="edit-bio" className="text-xs text-muted-foreground">{t('settings.profile.bio')}</Label>
                <div className="relative">
                  <textarea
                    id="edit-bio"
                    value={bio}
                    onChange={(e) => onBioChange(e.target.value)}
                    onFocus={() => setIsBioFocused(true)}
                    onBlur={() => setIsBioFocused(false)}
                    placeholder=""
                    className={cn(
                      "min-h-[100px] sm:min-h-[120px] w-full resize-none rounded-lg border bg-background px-4 py-3 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring-secondary,var(--ring)))] focus-visible:ring-offset-2 focus-visible:ring-offset-background transition-all",
                      bioRemaining < 0 ? "border-destructive" : "border-border",
                      isBioFocused ? "pr-12 pb-8" : "pr-4 pb-3"
                    )}
                    maxLength={BIO_LIMIT + 10}
                  />
                  {isBioFocused && (
                    <span className={cn(
                      "absolute bottom-3 right-3 text-xs transition-colors animate-in fade-in duration-200",
                      bioRemaining < 0 ? "text-destructive font-medium" : "text-muted-foreground"
                    )}>
                      {bioRemaining}
                    </span>
                  )}
                </div>
              </section>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>

      {/* Footer — такой же как в Contact & Social и Professional Profile */}
      <div className="flex gap-2 px-6 py-4 border-t shrink-0">
        <Button variant="ghost" onClick={() => onOpenChange(false)} className="flex-1">
          {t('common.cancel')}
        </Button>
        <Button onClick={onSave} disabled={isSaving || bioRemaining < 0} className="flex-1 gap-2">
          {isSaving ? (
            <>
              <CircleNotch size={16} className="animate-spin" />
              {t('settings.profile.saving')}
            </>
          ) : (
            t('common.save')
          )}
        </Button>
      </div>

      {/* Hidden file inputs */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleAvatarFileChange}
      />
      <input
        ref={coverInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleCoverFileChange}
      />
    </div>
  )

  const makeCropContent = (
    titleKey: string,
    cropSource: string | null,
    crop: { x: number; y: number },
    zoom: number,
    aspect: number,
    aspectClassName: string,
    onCropChange: (c: { x: number; y: number }) => void,
    onZoomChange: (z: number) => void,
    onCropComplete: (_: Area, cropped: Area) => void,
    isProcessing: boolean,
    hasCroppedArea: boolean,
    onConfirm: () => void,
    onCancel: () => void,
    zoomMax: number,
  ) => (
    <div className="flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
        <h2 className="text-lg font-semibold truncate">{t(titleKey)}</h2>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center justify-center h-8 w-8 rounded-[var(--radius-sm)] hover:bg-surface-hover transition-colors shrink-0"
          aria-label={t('common.close')}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="overflow-y-auto overflow-x-hidden px-4 sm:px-6 pt-4 sm:pt-6 pb-4 sm:pb-6">
        <div className={cn('relative w-full overflow-hidden rounded-xl border border-border/60 bg-muted/40', aspectClassName)}>
          {cropSource ? (
            <>
              <Cropper
                image={cropSource}
                crop={crop}
                zoom={zoom}
                aspect={aspect}
                onCropChange={onCropChange}
                onZoomChange={onZoomChange}
                onCropComplete={onCropComplete}
                restrictPosition={false}
              />
              <div className="pointer-events-none absolute inset-0 border border-white/20" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-black/10" />
            </>
          ) : null}
        </div>
        <div className="flex flex-col gap-2 pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">{t('settings.profile.zoom')}</span>
            <span className="tabular-nums text-sm font-medium text-foreground">{zoom.toFixed(1)}×</span>
          </div>
          <Slider
            value={[zoom]}
            min={1}
            max={zoomMax}
            step={0.1}
            onValueChange={(v) => onZoomChange(v[0] ?? 1)}
            disabled={isProcessing}
            className="w-full"
          />
        </div>
      </div>
      <div className="flex gap-2 px-6 py-4 border-t shrink-0">
        <Button variant="ghost" onClick={onCancel} disabled={isProcessing} className="flex-1">
          {t('common.cancel')}
        </Button>
        <Button
          onClick={onConfirm}
          disabled={isProcessing || !hasCroppedArea}
          className="flex-1 gap-1.5 sm:gap-2"
        >
          {isProcessing ? (
            <>
              <CircleNotch size={14} className="animate-spin" />
              {t('createArticle.processing')}
            </>
          ) : (
            <>
              <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {t('settings.profile.useImage')}
            </>
          )}
        </Button>
      </div>
    </div>
  )

  const avatarCropContent = makeCropContent(
    'settings.profile.adjustAvatar',
    avatarCropSource,
    avatarCrop,
    avatarZoom,
    1,
    'aspect-square',
    setAvatarCrop,
    setAvatarZoom,
    (_, cropped) => setAvatarCroppedArea(cropped),
    isAvatarProcessing,
    avatarCroppedArea !== null,
    handleConfirmAvatarCrop,
    () => setIsAvatarCropOpen(false),
    4,
  )

  const coverCropContent = makeCropContent(
    'settings.profile.adjustProfileCover',
    coverCropSource,
    coverCrop,
    coverZoom,
    21 / 9,
    'aspect-[21/9]',
    setCoverCrop,
    setCoverZoom,
    (_, cropped) => setCoverCroppedArea(cropped),
    isCoverProcessing,
    coverCroppedArea !== null,
    handleConfirmCoverCrop,
    () => setIsCoverCropOpen(false),
    3,
  )

  return isMobile ? (
    <>
      <Drawer open={open} onOpenChange={onOpenChange}>
        <Drawer.Content className="h-[96dvh] min-h-[92vh] flex flex-col p-0 gap-0" hideCloseButton showHandle>
          <Drawer.Title className="sr-only">{t('settings.profile.editProfile')}</Drawer.Title>
          <Drawer.Description className="sr-only">{t('settings.profile.editProfileDescription') || 'Edit cover, avatar and bio'}</Drawer.Description>
          {content}
        </Drawer.Content>
      </Drawer>

      {/* Avatar crop drawer — mobile */}
      <Drawer open={isAvatarCropOpen} onOpenChange={(o) => !o && setIsAvatarCropOpen(false)} direction="bottom">
        <Drawer.Content className="h-auto max-h-[92dvh] flex flex-col p-0 gap-0" hideCloseButton showHandle>
          <Drawer.Title className="sr-only">{t('settings.profile.adjustAvatar')}</Drawer.Title>
          <Drawer.Description className="sr-only">{t('settings.profile.adjustAvatar')}</Drawer.Description>
          {avatarCropContent}
        </Drawer.Content>
      </Drawer>

      {/* Cover crop drawer — mobile */}
      <Drawer open={isCoverCropOpen} onOpenChange={(o) => !o && setIsCoverCropOpen(false)} direction="bottom">
        <Drawer.Content className="h-auto max-h-[92dvh] flex flex-col p-0 gap-0" hideCloseButton showHandle>
          <Drawer.Title className="sr-only">{t('settings.profile.adjustProfileCover')}</Drawer.Title>
          <Drawer.Description className="sr-only">{t('settings.profile.adjustProfileCover')}</Drawer.Description>
          {coverCropContent}
        </Drawer.Content>
      </Drawer>
    </>
  ) : (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl h-[90vh] p-0 gap-0 overflow-hidden flex flex-col" hideCloseButton>
          {content}
        </DialogContent>
      </Dialog>

      {/* Avatar crop dialog — desktop */}
      <Dialog open={isAvatarCropOpen} onOpenChange={(o) => !o && setIsAvatarCropOpen(false)}>
        <DialogContent className="max-w-lg p-0 gap-0 flex flex-col overflow-hidden" hideCloseButton>
          <DialogTitle className="sr-only">{t('settings.profile.adjustAvatar')}</DialogTitle>
          <DialogDescription className="sr-only">{t('settings.profile.adjustAvatar')}</DialogDescription>
          {avatarCropContent}
        </DialogContent>
      </Dialog>

      {/* Cover crop dialog — desktop */}
      <Dialog open={isCoverCropOpen} onOpenChange={(o) => !o && setIsCoverCropOpen(false)}>
        <DialogContent className="max-w-3xl p-0 gap-0 flex flex-col overflow-hidden" hideCloseButton>
          <DialogTitle className="sr-only">{t('settings.profile.adjustProfileCover')}</DialogTitle>
          <DialogDescription className="sr-only">{t('settings.profile.adjustProfileCover')}</DialogDescription>
          {coverCropContent}
        </DialogContent>
      </Dialog>
    </>
  )
}
