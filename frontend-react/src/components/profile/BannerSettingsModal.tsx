import { useState, useRef } from 'react'
import { useNavigate } from 'react-router'
import { Camera, X, Check, Link as LinkIcon, Lock } from '@phosphor-icons/react'
import Cropper, { type Area } from 'react-easy-crop'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Drawer } from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { createCroppedImageBlob } from '@/lib/image-crop'
import { useSubscription } from '@/hooks/useSubscription'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { DEFAULT_BANNERS } from '@/lib/defaultBanners'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { EDITOR_MOBILE_BREAKPOINT } from '@/lib/constants'

const MAX_IMAGE_SIZE = 2 * 1024 * 1024
const URL_LIMIT = 500

interface BannerSettingsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentCoverUrl: string | null
  onSave: (coverUrl: string | null) => Promise<void>
  isSaving: boolean
  t: (key: string, params?: Record<string, any>) => string
}

export function BannerSettingsModal({
  open, onOpenChange, currentCoverUrl, onSave, isSaving, t,
}: BannerSettingsModalProps) {
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const { isVoyager } = useSubscription()
  const isNarrowMobile = useMediaQuery(EDITOR_MOBILE_BREAKPOINT)

  const coverInputRef = useRef<HTMLInputElement | null>(null)
  const [localPreview, setLocalPreview] = useState<string | null>(currentCoverUrl)
  const [pendingUrl, setPendingUrl] = useState<string | null>(null)
  const [coverSourceUrl, setCoverSourceUrl] = useState('')
  const [showUrlInput, setShowUrlInput] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const [isUrlInputFocused, setIsUrlInputFocused] = useState(false)
  const [cropSource, setCropSource] = useState<string | null>(null)
  const [isCropOpen, setIsCropOpen] = useState(false)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedArea, setCroppedArea] = useState<Area | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { alert(t('settings.profile.invalidImageFormat')); e.target.value = ''; return }
    if (file.size > MAX_IMAGE_SIZE) { alert(t('settings.profile.imageTooLarge', { size: '2MB' })); e.target.value = ''; return }
    const isAnim = file.type === 'image/gif' || file.type === 'image/webp'
    if (isAnim && !isVoyager) { alert(t('settings.profile.animatedImagesPremiumOnly', { defaultValue: 'Анимированные баннеры доступны только с подпиской.' })); e.target.value = ''; return }
    if (isAnim) {
      const url = URL.createObjectURL(file)
      if (localPreview?.startsWith('blob:')) URL.revokeObjectURL(localPreview)
      setLocalPreview(url); setCoverSourceUrl(file.name); setPendingUrl(url); e.target.value = ''; return
    }
    const url = URL.createObjectURL(file)
    setCoverSourceUrl(file.name); setCropSource(url); setCrop({ x: 0, y: 0 }); setZoom(1); setCroppedArea(null); setIsCropOpen(true); e.target.value = ''
  }

  const handleConfirmCrop = async () => {
    if (!cropSource || !croppedArea) return
    setIsProcessing(true)
    try {
      const blob = await createCroppedImageBlob(cropSource, croppedArea)
      const previewUrl = URL.createObjectURL(blob)
      if (localPreview?.startsWith('blob:')) URL.revokeObjectURL(localPreview)
      setLocalPreview(previewUrl); setPendingUrl(previewUrl); setIsCropOpen(false)
    } catch (e) { console.error('Crop failed', e) } finally { setIsProcessing(false) }
  }

  const handleUrlSubmit = () => {
    if (!urlInput.trim()) return
    setLocalPreview(urlInput.trim()); setCoverSourceUrl(urlInput.trim()); setPendingUrl(urlInput.trim()); setUrlInput(''); setShowUrlInput(false)
  }

  const handleSelectDefault = (b: typeof DEFAULT_BANNERS[number]) => {
    setLocalPreview(b.dataUri); setCoverSourceUrl(b.name); setPendingUrl(b.dataUri)
  }

  const handleRemove = () => { setLocalPreview(null); setCoverSourceUrl(''); setPendingUrl(null); setShowUrlInput(false); setUrlInput('') }

  const handleSave = async () => { await onSave(pendingUrl); onOpenChange(false) }
  const handleSaveRemove = async () => { await onSave(null); onOpenChange(false) }

  const handleOpenChange = (next: boolean) => {
    if (next) { setLocalPreview(currentCoverUrl); setPendingUrl(null); setCoverSourceUrl(''); setShowUrlInput(false); setUrlInput(''); setIsCropOpen(false); setCropSource(null) }
    onOpenChange(next)
  }

  const hasChanges = pendingUrl !== null || (localPreview === null && currentCoverUrl !== null)

  const inner = (
    <div className="flex flex-col h-full max-h-full overflow-hidden">
      <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
        <h2 className="text-lg font-semibold truncate min-w-0">{t('settings.profile.cover')}</h2>
        <button type="button" onClick={() => handleOpenChange(false)} className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-surface-hover transition-colors shrink-0" aria-label="Close"><X className="h-4 w-4" /></button>
      </div>
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-4 min-h-0">
        {/* Preview */}
        <div className="relative overflow-hidden rounded-[var(--radius-md)] border border-border bg-muted/20">
          <div className="aspect-[4/1] w-full min-h-[80px] sm:min-h-[100px] flex items-center justify-center">
            {localPreview ? <img src={localPreview} alt="Cover" className="h-full w-full object-cover" /> : <span className="text-sm text-muted-foreground">{t('settings.profile.noCover') || 'No cover'}</span>}
          </div>
        </div>

        {localPreview ? (
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex-1 min-w-0 flex items-center gap-2 rounded-[var(--radius-sm)] border border-input bg-background h-10 px-3">
              <LinkIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
              <span className="text-sm text-foreground truncate min-w-0 flex-1">{coverSourceUrl || localPreview}</span>
            </div>
            <Button variant="outline" size="icon" className="h-10 w-10 shrink-0" onClick={handleRemove}><X className="h-4 w-4" /></Button>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground/70">{t('settings.profile.defaultBanners') || 'Default banners'}</Label>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                {DEFAULT_BANNERS.map((b) => (
                  <button key={b.id} type="button" className="aspect-[4/1] rounded-[var(--radius-sm)] overflow-hidden border border-border hover:border-primary/50 transition-colors focus:outline-none focus:ring-1 focus:ring-primary" style={{ background: b.preview }} onClick={() => handleSelectDefault(b)} title={b.name} />
                ))}
              </div>
            </div>
            {isVoyager ? (
              showUrlInput ? (
                <div className="flex items-center gap-2 min-w-0">
                  <div className="relative flex-1 min-w-0">
                    <Input value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder={t('settings.profile.pasteUrl')} onFocus={() => setIsUrlInputFocused(true)} onBlur={() => setIsUrlInputFocused(false)} maxLength={URL_LIMIT} className={cn("h-10 text-sm flex-1 min-w-0", isUrlInputFocused ? "pr-12" : "pr-3")} onKeyDown={(e) => e.key === 'Enter' && handleUrlSubmit()} autoFocus />
                    {isUrlInputFocused && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{URL_LIMIT - urlInput.length}</span>}
                  </div>
                  <Button variant="default" size="sm" className="h-10 shrink-0 gap-1.5" onClick={handleUrlSubmit} disabled={!urlInput.trim()}><Check size={16} /><span className="hidden sm:inline">{t('common.apply')}</span></Button>
                  <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0" onClick={() => { setShowUrlInput(false); setUrlInput('') }}><X className="h-4 w-4" /></Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button variant="outline" className="h-10 gap-2 flex-1 min-w-0 justify-start" onClick={() => coverInputRef.current?.click()}><Camera size={16} className="shrink-0" /><span className="truncate">{t('settings.profile.uploadCover')}</span></Button>
                  <Button variant="outline" className="h-10 gap-2 px-3 justify-center" onClick={() => setShowUrlInput(true)}><LinkIcon className="h-4 w-4 shrink-0" /><span className="hidden sm:inline truncate">{t('settings.profile.pasteUrl')}</span></Button>
                </div>
              )
            ) : (
              <Button variant="outline" className="h-10 gap-2 w-full justify-center" onClick={() => navigate(`${communityBase}/pricing`)}><Lock size={16} className="shrink-0" /><span className="truncate">{t('settings.profile.customBannerVoyagerOnly') || 'Custom banner — Voyager only'}</span></Button>
            )}
          </>
        )}

        {/* Crop dialog */}
        <Dialog open={isCropOpen} onOpenChange={setIsCropOpen}>
          <DialogContent className="max-w-lg">
            <DialogTitle>{t('settings.profile.adjustProfileCover') || 'Crop cover'}</DialogTitle>
            <DialogDescription>{t('settings.profile.adjustProfileCoverDescription') || 'Adjust the framing of your banner'}</DialogDescription>
            <div className="relative w-full h-64 bg-black/80 rounded overflow-hidden">
              {cropSource && <Cropper image={cropSource} crop={crop} zoom={zoom} aspect={4 / 1} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, a) => setCroppedArea(a)} />}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setIsCropOpen(false)}>{t('common.close')}</Button>
              <Button onClick={handleConfirmCrop} disabled={isProcessing || !croppedArea}>{isProcessing ? '...' : t('common.apply')}</Button>
            </div>
          </DialogContent>
        </Dialog>

        <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2 p-4 border-t shrink-0">
        <Button variant="outline" onClick={() => handleOpenChange(false)}>{t('common.close')}</Button>
        {localPreview === null && currentCoverUrl ? (
          <Button onClick={handleSaveRemove} disabled={isSaving}>{isSaving ? '...' : t('settings.profile.remove') || 'Remove'}</Button>
        ) : (
          <Button onClick={handleSave} disabled={isSaving || !hasChanges}>{isSaving ? '...' : t('common.save') || 'Save'}</Button>
        )}
      </div>
    </div>
  )

  if (isNarrowMobile) {
    return <Drawer open={open} onOpenChange={handleOpenChange}>{inner}</Drawer>
  }
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg p-0 gap-0 overflow-hidden">{inner}</DialogContent>
    </Dialog>
  )
}
