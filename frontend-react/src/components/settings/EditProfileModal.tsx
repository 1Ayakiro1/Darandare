import { useState, useRef } from 'react'
import { Camera, Trash2, X, ImagePlus, Loader2, Check, Link as LinkIcon } from 'lucide-react'
import Cropper, { type Area } from 'react-easy-crop'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { createCroppedImageBlob } from '@/lib/image-crop'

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

  const bioLength = bio?.length ?? 0
  const bioRemaining = BIO_LIMIT - bioLength

  const getAvatarColor = (nick: string) => {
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
      'bg-fuchsia-500',
    ]

    if (!nick || nick.trim() === '') return colors[0]

    const trimmed = nick.trim().toLowerCase()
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

  const colorClass = getAvatarColor(nickname || 'A')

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

    const url = URL.createObjectURL(file)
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

    const url = URL.createObjectURL(file)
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
      setLocalAvatarPreview(avatarUrlInput.trim())
      onAvatarUrlChange(avatarUrlInput.trim())
      setAvatarUrlInput('')
      setShowAvatarUrlInput(false)
    }
  }

  const handleCoverUrlSubmit = () => {
    if (coverUrlInput.trim() && onCoverUrlChange) {
      setLocalCoverPreview(coverUrlInput.trim())
      onCoverUrlChange(coverUrlInput.trim())
      setCoverUrlInput('')
      setShowCoverUrlInput(false)
    }
  }

  const content = (
    <div className="flex flex-col h-full max-h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-6 pt-6 pb-4 border-b shrink-0">
        <h2 className="text-lg font-semibold truncate min-w-0">{t('settings.profile.editProfile')}</h2>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onOpenChange(false)}
          className="h-8 w-8 shrink-0 rounded-md"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 space-y-6 min-h-0">
        {/* Cover Image */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-sm font-semibold">{t('settings.profile.cover')}</Label>
            <span className="text-xs text-muted-foreground">{t('settings.profile.coverRecommended')}</span>
          </div>
          <div className="overflow-hidden rounded-lg border border-dashed bg-card/50">
            <div className="aspect-[4/1] w-full min-h-[120px]">
              {localCoverPreview || coverPreview ? (
                <img
                  src={localCoverPreview || coverPreview || ''}
                  alt="Cover preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground p-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted/60">
                    <ImagePlus className="h-6 w-6" />
                  </div>
                  <p className="text-xs font-medium">{t('settings.profile.noCover')}</p>
                </div>
              )}
            </div>
          </div>
          
          {showCoverUrlInput ? (
            <div className="flex gap-2">
              <Input
                value={coverUrlInput}
                onChange={(e) => setCoverUrlInput(e.target.value)}
                placeholder="https://example.com/image.jpg"
                className="h-9 text-sm"
                onKeyDown={(e) => e.key === 'Enter' && handleCoverUrlSubmit()}
              />
              <Button variant="outline" size="sm" className="h-9" onClick={handleCoverUrlSubmit}>
                {t('common.apply')}
              </Button>
              <Button variant="ghost" size="sm" className="h-9" onClick={() => setShowCoverUrlInput(false)}>
                {t('common.cancel')}
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-1.5"
                onClick={() => coverInputRef.current?.click()}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{localCoverPreview || coverPreview ? t('settings.profile.changeCover') : t('settings.profile.uploadCover')}</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-1.5"
                onClick={() => setShowCoverUrlInput(true)}
              >
                <LinkIcon className="h-3.5 w-3.5" />
                <span className="hidden min-[400px]:inline">{t('settings.profile.pasteUrl')}</span>
              </Button>
              {(localCoverPreview || coverPreview) && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 gap-1.5 text-muted-foreground hover:text-destructive"
                  onClick={() => {
                    setLocalCoverPreview(null)
                    onCoverChange(null, true)
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden min-[400px]:inline">{t('settings.profile.remove')}</span>
                </Button>
              )}
            </div>
          )}
        </section>

        {/* Avatar */}
        <section className="space-y-2">
          <Label className="text-sm font-semibold">{t('settings.profile.avatar')}</Label>
          <div className="flex items-start gap-3">
            <div className={cn('relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-border/70', !avatarPreview && !localAvatarPreview && colorClass)}>
              {localAvatarPreview || avatarPreview ? (
                <img src={localAvatarPreview || avatarPreview || ''} alt="Avatar preview" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xl font-semibold text-white">
                  {nickname.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              {showAvatarUrlInput ? (
                <div className="flex flex-col gap-2">
                  <Input
                    value={avatarUrlInput}
                    onChange={(e) => setAvatarUrlInput(e.target.value)}
                    placeholder="https://example.com/avatar.jpg"
                    className="h-9 text-sm"
                    onKeyDown={(e) => e.key === 'Enter' && handleAvatarUrlSubmit()}
                  />
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="h-9 flex-1" onClick={handleAvatarUrlSubmit}>
                      {t('common.apply')}
                    </Button>
                    <Button variant="ghost" size="sm" className="h-9 flex-1" onClick={() => setShowAvatarUrlInput(false)}>
                      {t('common.cancel')}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-9 gap-1.5 flex-1 min-w-[120px]"
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>{localAvatarPreview || avatarPreview ? t('settings.profile.changeAvatar') : t('settings.profile.uploadAvatar')}</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-9 gap-1.5"
                      onClick={() => setShowAvatarUrlInput(true)}
                    >
                      <LinkIcon className="h-3.5 w-3.5" />
                      <span className="hidden min-[400px]:inline">{t('settings.profile.pasteUrl')}</span>
                    </Button>
                  </div>
                  {(localAvatarPreview || avatarPreview) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-9 gap-1.5 text-muted-foreground hover:text-destructive w-full"
                      onClick={() => {
                        setLocalAvatarPreview(null)
                        onAvatarChange(null, true)
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{t('settings.profile.remove')}</span>
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        <Separator />

        {/* Nickname */}
        <section className="space-y-2">
          <Label htmlFor="edit-nickname" className="text-sm">{t('settings.profile.nickname')}</Label>
          <Input
            id="edit-nickname"
            value={nickname}
            onChange={(e) => onNicknameChange(e.target.value)}
            placeholder="fluy1337"
            maxLength={60}
            className="h-10"
          />
        </section>

        {/* Tag */}
        <section className="space-y-2">
          <Label htmlFor="edit-tag" className="text-sm">{t('settings.profile.tag')}</Label>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">@</span>
            <Input
              id="edit-tag"
              value={tag}
              onChange={(e) => onTagChange(e.target.value)}
              placeholder="your_tag"
              maxLength={24}
              className="h-10"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {t('settings.profile.tagHint')}
          </p>
        </section>

        {/* Bio */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="edit-bio" className="text-sm">{t('settings.profile.bio')}</Label>
            <span className={cn(
              "text-xs transition-colors",
              bioRemaining < 0 ? "text-destructive font-medium" : "text-muted-foreground"
            )}>
              {bioRemaining} {t('settings.profile.charactersLeft')}
            </span>
          </div>
          <textarea
            id="edit-bio"
            value={bio}
            onChange={(e) => onBioChange(e.target.value)}
            placeholder={t('settings.profile.bioPlaceholder')}
            className={cn(
              "min-h-[120px] w-full resize-none rounded-lg border bg-background px-4 py-3 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              bioRemaining < 0 ? "border-destructive" : "border-border"
            )}
            maxLength={BIO_LIMIT + 10}
          />
        </section>
      </div>

      {/* Footer */}
      <div className="flex gap-2 px-6 py-4 border-t shrink-0">
        <Button variant="ghost" onClick={() => onOpenChange(false)} className="flex-1">
          {t('common.cancel')}
        </Button>
        <Button onClick={onSave} disabled={isSaving || bioRemaining < 0} className="flex-1 gap-2">
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {t('settings.profile.saving')}
            </>
          ) : (
            t('settings.profile.saveChanges')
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

  return isMobile ? (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="h-[92vh] p-0 gap-0">
          {content}
        </SheetContent>
      </Sheet>

      {/* Avatar crop dialog */}
      <Dialog open={isAvatarCropOpen} onOpenChange={(o) => !o && setIsAvatarCropOpen(false)}>
        <DialogContent className="max-w-[min(90vw,400px)] p-0">
          <div className="p-4 space-y-4">
            <h3 className="font-semibold">{t('settings.profile.adjustAvatar')}</h3>
            <div className="relative mx-auto overflow-hidden rounded-full border border-border/70 bg-muted/40 w-full aspect-square max-w-[280px]">
              {avatarCropSource && (
                <Cropper
                  image={avatarCropSource}
                  crop={avatarCrop}
                  zoom={avatarZoom}
                  aspect={1}
                  onCropChange={setAvatarCrop}
                  onZoomChange={setAvatarZoom}
                  onCropComplete={(_, cropped) => setAvatarCroppedArea(cropped)}
                  restrictPosition={false}
                />
              )}
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>{t('settings.profile.zoom')}</span>
                <span className="text-muted-foreground">{avatarZoom.toFixed(1)}×</span>
              </div>
              <Slider
                value={[avatarZoom]}
                min={1}
                max={4}
                step={0.1}
                onValueChange={(v) => setAvatarZoom(v[0] ?? 1)}
                disabled={isAvatarProcessing}
              />
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setIsAvatarCropOpen(false)} className="flex-1">
                {t('common.cancel')}
              </Button>
              <Button onClick={handleConfirmAvatarCrop} disabled={isAvatarProcessing} className="flex-1 gap-2">
                {isAvatarProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {t('settings.profile.useImage')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Cover crop dialog */}
      <Dialog open={isCoverCropOpen} onOpenChange={(o) => !o && setIsCoverCropOpen(false)}>
        <DialogContent className="max-w-[min(90vw,600px)] p-0">
          <div className="p-4 space-y-4">
            <h3 className="font-semibold">{t('settings.profile.adjustProfileCover')}</h3>
            <div className="relative w-full aspect-[4/1] overflow-hidden rounded-lg border border-border/70 bg-muted/40">
              {coverCropSource && (
                <Cropper
                  image={coverCropSource}
                  crop={coverCrop}
                  zoom={coverZoom}
                  aspect={4 / 1}
                  onCropChange={setCoverCrop}
                  onZoomChange={setCoverZoom}
                  onCropComplete={(_, cropped) => setCoverCroppedArea(cropped)}
                  restrictPosition={false}
                />
              )}
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>{t('settings.profile.zoom')}</span>
                <span className="text-muted-foreground">{coverZoom.toFixed(1)}×</span>
              </div>
              <Slider
                value={[coverZoom]}
                min={1}
                max={3}
                step={0.1}
                onValueChange={(v) => setCoverZoom(v[0] ?? 1)}
                disabled={isCoverProcessing}
              />
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setIsCoverCropOpen(false)} className="flex-1">
                {t('common.cancel')}
              </Button>
              <Button onClick={handleConfirmCoverCrop} disabled={isCoverProcessing} className="flex-1 gap-2">
                {isCoverProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {t('settings.profile.useImage')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  ) : (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl h-[90vh] p-0 gap-0 overflow-hidden flex flex-col" hideCloseButton>
          {content}
        </DialogContent>
      </Dialog>

      {/* Avatar crop dialog */}
      <Dialog open={isAvatarCropOpen} onOpenChange={(o) => !o && setIsAvatarCropOpen(false)}>
        <DialogContent className="max-w-lg p-0">
          <div className="p-6 space-y-4">
            <h3 className="font-semibold text-lg">{t('settings.profile.adjustAvatar')}</h3>
            <div className="relative mx-auto overflow-hidden rounded-full border border-border/70 bg-muted/40 w-[300px] h-[300px]">
              {avatarCropSource && (
                <Cropper
                  image={avatarCropSource}
                  crop={avatarCrop}
                  zoom={avatarZoom}
                  aspect={1}
                  onCropChange={setAvatarCrop}
                  onZoomChange={setAvatarZoom}
                  onCropComplete={(_, cropped) => setAvatarCroppedArea(cropped)}
                  restrictPosition={false}
                />
              )}
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>{t('settings.profile.zoom')}</span>
                <span className="text-muted-foreground">{avatarZoom.toFixed(1)}×</span>
              </div>
              <Slider
                value={[avatarZoom]}
                min={1}
                max={4}
                step={0.1}
                onValueChange={(v) => setAvatarZoom(v[0] ?? 1)}
                disabled={isAvatarProcessing}
              />
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setIsAvatarCropOpen(false)} className="flex-1">
                {t('common.cancel')}
              </Button>
              <Button onClick={handleConfirmAvatarCrop} disabled={isAvatarProcessing} className="flex-1 gap-2">
                {isAvatarProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {t('settings.profile.useImage')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Cover crop dialog */}
      <Dialog open={isCoverCropOpen} onOpenChange={(o) => !o && setIsCoverCropOpen(false)}>
        <DialogContent className="max-w-2xl p-0">
          <div className="p-6 space-y-4">
            <h3 className="font-semibold text-lg">{t('settings.profile.adjustProfileCover')}</h3>
            <div className="relative w-full aspect-[4/1] overflow-hidden rounded-lg border border-border/70 bg-muted/40">
              {coverCropSource && (
                <Cropper
                  image={coverCropSource}
                  crop={coverCrop}
                  zoom={coverZoom}
                  aspect={4 / 1}
                  onCropChange={setCoverCrop}
                  onZoomChange={setCoverZoom}
                  onCropComplete={(_, cropped) => setCoverCroppedArea(cropped)}
                  restrictPosition={false}
                />
              )}
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>{t('settings.profile.zoom')}</span>
                <span className="text-muted-foreground">{coverZoom.toFixed(1)}×</span>
              </div>
              <Slider
                value={[coverZoom]}
                min={1}
                max={3}
                step={0.1}
                onValueChange={(v) => setCoverZoom(v[0] ?? 1)}
                disabled={isCoverProcessing}
              />
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setIsCoverCropOpen(false)} className="flex-1">
                {t('common.cancel')}
              </Button>
              <Button onClick={handleConfirmCoverCrop} disabled={isCoverProcessing} className="flex-1 gap-2">
                {isCoverProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {t('settings.profile.useImage')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
