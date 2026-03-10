import { useRef, useState } from 'react'
import type { Area } from 'react-easy-crop'
import Cropper from 'react-easy-crop'
import { Camera, Check, CircleNotch, Link as LinkIcon, Plus, X } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Drawer } from '@/components/ui/drawer'
import { cn } from '@/lib/utils'
import { createCroppedImageBlob } from '@/lib/image-crop'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { MOBILE_BREAKPOINT } from '@/lib/constants'

const MAX_IMAGE_SIZE = 2 * 1024 * 1024 // 2 MB
const URL_LIMIT = 500

interface OnboardingProfileImagesProps {
  nickname: string
  avatarPreview: string | null
  coverPreview: string | null
  onAvatarChange: (file: File | null, previewOrUrl: string | null) => void
  onCoverChange: (file: File | null, previewOrUrl: string | null) => void
  disabled?: boolean
  t: (key: string, params?: Record<string, unknown>) => string
}

export function OnboardingProfileImages({
  nickname,
  avatarPreview,
  coverPreview,
  onAvatarChange,
  onCoverChange,
  disabled = false,
  t,
}: OnboardingProfileImagesProps) {
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)

  const [showAvatarUrlInput, setShowAvatarUrlInput] = useState(false)
  const [showCoverUrlInput, setShowCoverUrlInput] = useState(false)
  const [avatarUrlInput, setAvatarUrlInput] = useState('')
  const [coverUrlInput, setCoverUrlInput] = useState('')
  const [avatarSourceUrl, setAvatarSourceUrl] = useState('')
  const [coverSourceUrl, setCoverSourceUrl] = useState('')

  // Avatar crop state
  const [isAvatarCropOpen, setIsAvatarCropOpen] = useState(false)
  const [avatarCropSource, setAvatarCropSource] = useState<string | null>(null)
  const [avatarCrop, setAvatarCrop] = useState({ x: 0, y: 0 })
  const [avatarZoom, setAvatarZoom] = useState(1)
  const [avatarCroppedArea, setAvatarCroppedArea] = useState<Area | null>(null)
  const [isAvatarProcessing, setIsAvatarProcessing] = useState(false)

  // Cover crop state
  const [isCoverCropOpen, setIsCoverCropOpen] = useState(false)
  const [coverCropSource, setCoverCropSource] = useState<string | null>(null)
  const [coverCrop, setCoverCrop] = useState({ x: 0, y: 0 })
  const [coverZoom, setCoverZoom] = useState(1)
  const [coverCroppedArea, setCoverCroppedArea] = useState<Area | null>(null)
  const [isCoverProcessing, setIsCoverProcessing] = useState(false)

  const validateImageFile = (file: File): boolean => {
    if (!file.type.startsWith('image/')) {
      alert(t('settings.profile.invalidImageFormat'))
      return false
    }
    if (file.size > MAX_IMAGE_SIZE) {
      alert(t('settings.profile.imageTooLarge', { size: '2MB' }))
      return false
    }
    return true
  }

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!validateImageFile(file)) { e.target.value = ''; return }
    setAvatarSourceUrl(file.name)
    setAvatarCropSource(URL.createObjectURL(file))
    setAvatarCrop({ x: 0, y: 0 })
    setAvatarZoom(1)
    setAvatarCroppedArea(null)
    setIsAvatarCropOpen(true)
    e.target.value = ''
  }

  const handleCoverFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!validateImageFile(file)) { e.target.value = ''; return }
    setCoverSourceUrl(file.name)
    setCoverCropSource(URL.createObjectURL(file))
    setCoverCrop({ x: 0, y: 0 })
    setCoverZoom(1)
    setCoverCroppedArea(null)
    setIsCoverCropOpen(true)
    e.target.value = ''
  }

  const handleConfirmAvatarCrop = async () => {
    if (!avatarCropSource || !avatarCroppedArea) return
    setIsAvatarProcessing(true)
    try {
      const blob = await createCroppedImageBlob(avatarCropSource, avatarCroppedArea)
      const file = new File([blob], `avatar-${Date.now()}.jpg`, { type: blob.type || 'image/jpeg' })
      const previewUrl = URL.createObjectURL(blob)
      onAvatarChange(file, previewUrl)
      setIsAvatarCropOpen(false)
    } catch (err) {
      console.error('Failed to crop avatar', err)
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
      onCoverChange(file, previewUrl)
      setIsCoverCropOpen(false)
    } catch (err) {
      console.error('Failed to crop cover', err)
    } finally {
      setIsCoverProcessing(false)
    }
  }

  const handleAvatarUrlSubmit = () => {
    const url = avatarUrlInput.trim()
    if (url) {
      setAvatarSourceUrl(url)
      onAvatarChange(null, url)
      setAvatarUrlInput('')
      setShowAvatarUrlInput(false)
    }
  }

  const handleCoverUrlSubmit = () => {
    const url = coverUrlInput.trim()
    if (url) {
      setCoverSourceUrl(url)
      onCoverChange(null, url)
      setCoverUrlInput('')
      setShowCoverUrlInput(false)
    }
  }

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

  return (
    <>
      <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarFileChange} disabled={disabled} />
      <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={handleCoverFileChange} disabled={disabled} />

      <div className="space-y-5">
        {/* Cover */}
        <section className="space-y-3">
          <Label className="text-xs text-muted-foreground font-medium">
            {t('settings.profile.cover')} <span className="text-muted-foreground/60">(max 2MB)</span>
          </Label>
          <div className="space-y-2">
            <div className="group relative overflow-hidden rounded-[var(--radius-md)] border border-border bg-muted/20 transition-colors hover:bg-muted/40">
              <div className="aspect-[21/9] w-full flex items-center justify-center">
                {coverPreview ? (
                  <img src={coverPreview} alt="Cover" className="h-full w-full object-cover" />
                ) : (
                  <Plus size={24} className="text-muted-foreground/40 transition-colors group-hover:text-muted-foreground/60" />
                )}
              </div>
            </div>
            {coverPreview ? (
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex-1 min-w-0 flex items-center gap-2 rounded-[var(--radius-sm)] border border-input bg-background h-10 px-3">
                  <LinkIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
                  <span className="text-sm text-foreground truncate min-w-0 flex-1">
                    {coverSourceUrl || coverPreview}
                  </span>
                </div>
                <Button variant="outline" size="icon" className="h-10 w-10 shrink-0" onClick={() => { setCoverSourceUrl(''); onCoverChange(null, null); setShowCoverUrlInput(false); setCoverUrlInput('') }} disabled={disabled}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : showCoverUrlInput ? (
              <div className="flex items-center gap-2 min-w-0">
                <div className="relative flex-1 min-w-0">
                  <Input value={coverUrlInput} onChange={(e) => setCoverUrlInput(e.target.value)} placeholder={t('settings.profile.pasteUrl')} maxLength={URL_LIMIT} className="h-10 text-sm flex-1 min-w-0 pr-12" onKeyDown={(e) => e.key === 'Enter' && handleCoverUrlSubmit()} autoFocus disabled={disabled} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{URL_LIMIT - coverUrlInput.length}</span>
                </div>
                <Button variant="default" size="sm" className="h-10 shrink-0 gap-1.5" onClick={handleCoverUrlSubmit} disabled={!coverUrlInput.trim() || disabled}>
                  <Check size={16} /><span className="hidden sm:inline">{t('common.apply')}</span>
                </Button>
                <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0" onClick={() => { setShowCoverUrlInput(false); setCoverUrlInput('') }} disabled={disabled}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Button variant="outline" className="h-10 gap-2 flex-1 min-w-0 justify-start" onClick={() => coverInputRef.current?.click()} disabled={disabled}>
                  <Camera size={16} className="shrink-0" />
                  <span className="truncate">{t('settings.profile.uploadCover')}</span>
                </Button>
                <Button variant="outline" className="h-10 min-[460px]:gap-2 min-[460px]:px-4 px-0 w-10 min-[460px]:w-auto justify-center" onClick={() => setShowCoverUrlInput(true)} disabled={disabled}>
                  <LinkIcon className="h-4 w-4 shrink-0" />
                  <span className="hidden min-[460px]:inline truncate">{t('settings.profile.pasteUrl')}</span>
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* Avatar */}
        <section className="space-y-3">
          <Label className="text-xs text-muted-foreground font-medium">
            {t('settings.profile.avatar')} <span className="text-muted-foreground/60">(max 2MB)</span>
          </Label>
          <div className="flex items-start gap-4">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[var(--radius-lg)] border-2 border-border bg-muted">
              {avatarPreview ? (
                <img src={avatarPreview} alt="Avatar" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xl font-semibold text-muted-foreground">
                  {nickname.trim()[0]?.toUpperCase() ?? '?'}
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              {avatarPreview ? (
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex-1 min-w-0 flex items-center gap-2 rounded-[var(--radius-sm)] border border-input bg-background h-10 px-3">
                    <LinkIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
                    <span className="text-sm text-foreground truncate min-w-0 flex-1">{avatarSourceUrl || avatarPreview}</span>
                  </div>
                  <Button variant="outline" size="icon" className="h-10 w-10 shrink-0" onClick={() => { setAvatarSourceUrl(''); onAvatarChange(null, null); setShowAvatarUrlInput(false); setAvatarUrlInput('') }} disabled={disabled}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : showAvatarUrlInput ? (
                <div className="flex items-center gap-2 min-w-0">
                  <div className="relative flex-1 min-w-0">
                    <Input value={avatarUrlInput} onChange={(e) => setAvatarUrlInput(e.target.value)} placeholder={t('settings.profile.pasteUrl')} maxLength={URL_LIMIT} className="h-10 text-sm flex-1 min-w-0 pr-12" onKeyDown={(e) => e.key === 'Enter' && handleAvatarUrlSubmit()} autoFocus disabled={disabled} />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{URL_LIMIT - avatarUrlInput.length}</span>
                  </div>
                  <Button variant="default" size="sm" className="h-10 shrink-0 gap-1.5" onClick={handleAvatarUrlSubmit} disabled={!avatarUrlInput.trim() || disabled}>
                    <Check size={16} /><span className="hidden sm:inline">{t('common.apply')}</span>
                  </Button>
                  <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0" onClick={() => { setShowAvatarUrlInput(false); setAvatarUrlInput('') }} disabled={disabled}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button variant="outline" className="h-10 gap-2 flex-1 min-w-0 justify-start" onClick={() => avatarInputRef.current?.click()} disabled={disabled}>
                    <Camera size={16} className="shrink-0" />
                    <span className="truncate">{t('settings.profile.uploadAvatar')}</span>
                  </Button>
                  <Button variant="outline" className="h-10 min-[380px]:gap-2 min-[380px]:px-4 px-0 w-10 min-[380px]:w-auto justify-center" onClick={() => setShowAvatarUrlInput(true)} disabled={disabled}>
                    <LinkIcon className="h-4 w-4 shrink-0" />
                    <span className="hidden min-[380px]:inline truncate">{t('settings.profile.pasteUrl')}</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Crop dialogs */}
      {isMobile ? (
        <>
          <Drawer open={isAvatarCropOpen} onOpenChange={(o) => !o && setIsAvatarCropOpen(false)} direction="bottom">
            <Drawer.Content className="h-auto max-h-[92dvh] flex flex-col p-0 gap-0" hideCloseButton showHandle>
              <Drawer.Title className="sr-only">{t('settings.profile.adjustAvatar')}</Drawer.Title>
              <Drawer.Description className="sr-only">{t('settings.profile.adjustAvatar')}</Drawer.Description>
              {avatarCropContent}
            </Drawer.Content>
          </Drawer>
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
          <Dialog open={isAvatarCropOpen} onOpenChange={(o) => !o && setIsAvatarCropOpen(false)}>
            <DialogContent className="max-w-lg p-0 gap-0 flex flex-col overflow-hidden" hideCloseButton>
              <DialogTitle className="sr-only">{t('settings.profile.adjustAvatar')}</DialogTitle>
              <DialogDescription className="sr-only">{t('settings.profile.adjustAvatar')}</DialogDescription>
              {avatarCropContent}
            </DialogContent>
          </Dialog>
          <Dialog open={isCoverCropOpen} onOpenChange={(o) => !o && setIsCoverCropOpen(false)}>
            <DialogContent className="max-w-3xl p-0 gap-0 flex flex-col overflow-hidden" hideCloseButton>
              <DialogTitle className="sr-only">{t('settings.profile.adjustProfileCover')}</DialogTitle>
              <DialogDescription className="sr-only">{t('settings.profile.adjustProfileCover')}</DialogDescription>
              {coverCropContent}
            </DialogContent>
          </Dialog>
        </>
      )}
    </>
  )
}
