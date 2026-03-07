import type { Area } from 'react-easy-crop'
import Cropper from 'react-easy-crop'
import { Check, Image, ArrowClockwise, X } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Drawer } from '@/components/ui/drawer'
import { Slider } from '@/components/ui/slider'
import { useTranslation } from '@/hooks/useTranslation'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { MOBILE_BREAKPOINT } from '@/lib/constants'
import { cn } from '@/lib/utils'

export interface CropPreviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  imageUrl: string | null
  crop: { x: number; y: number }
  zoom: number
  onCropChange: (crop: { x: number; y: number }) => void
  onZoomChange: (zoom: number) => void
  onCropComplete: (_croppedArea: Area, croppedPixels: Area) => void
  isProcessing: boolean
  hasCroppedArea: boolean
  onConfirm: () => void | Promise<void>
  onCancel: () => void
  /** Crop aspect ratio (default 16/9). Use 21/9 for channel banner. */
  aspect?: number
  /** i18n key for dialog title (default createArticle.refineHeroImage) */
  titleKey?: string
}

/**
 * Shared dialog for cropping article preview image (Create/Edit article) or channel banner (21/9).
 */
export function CropPreviewDialog({
  open,
  onOpenChange,
  imageUrl,
  crop,
  zoom,
  onCropChange,
  onZoomChange,
  onCropComplete,
  isProcessing,
  hasCroppedArea,
  onConfirm,
  onCancel,
  aspect = 16 / 9,
  titleKey = 'createArticle.refineHeroImage',
}: CropPreviewDialogProps) {
  const { t } = useTranslation()
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)

  const content = (
    <div className={cn('flex flex-col overflow-hidden', !isMobile && 'h-full max-h-full')}>
      <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Image size={20} className="text-muted-foreground shrink-0" />
          <h2 className="text-lg font-semibold truncate">{t(titleKey)}</h2>
        </div>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="inline-flex items-center justify-center h-8 w-8 rounded-[var(--radius-sm)] hover:bg-surface-hover transition-colors shrink-0"
          style={{ minWidth: 32, minHeight: 32 }}
          aria-label={t('common.close')}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className={cn('flex flex-col overflow-hidden relative', isMobile ? 'overflow-y-auto' : 'flex-1 min-h-0')}>
        <div className={cn('overflow-x-hidden px-4 sm:px-6 pt-4 sm:pt-6 pb-4 sm:pb-6', isMobile ? '' : 'flex-1 min-h-0 overflow-y-auto relative')}>
          <div
            className={cn(
              'relative w-full overflow-hidden rounded-xl border border-border/60 bg-muted/40',
              aspect === 21 / 9 ? 'aspect-[21/9]' : 'aspect-video'
            )}
          >
            {imageUrl ? (
              <>
                <Cropper
                  image={imageUrl}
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
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                {t('createArticle.waitingForImage')}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 pt-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">{t('createArticle.zoom')}</span>
              <span className="tabular-nums text-sm font-medium text-foreground">{zoom.toFixed(1)}×</span>
            </div>
            <Slider
              value={[zoom]}
              min={1}
              max={3}
              step={0.1}
              onValueChange={(value) => onZoomChange(value[0] ?? 1)}
              disabled={isProcessing}
              className="w-full"
            />
          </div>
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
              <ArrowClockwise size={14} className="sm:w-4 sm:h-4 animate-spin" />
              {t('createArticle.processing')}
            </>
          ) : (
            <>
              <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {t('createArticle.useImage')}
            </>
          )}
        </Button>
      </div>
    </div>
  )

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
        <Drawer.Content className="h-auto max-h-[92dvh] flex flex-col p-0 gap-0" hideCloseButton showHandle>
          {content}
        </Drawer.Content>
      </Drawer>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-4xl w-[95vw] sm:w-full p-0 gap-0 flex flex-col max-h-[90vh] overflow-hidden"
        hideCloseButton
        aria-describedby="crop-preview-description"
      >
        <DialogTitle className="sr-only">{t(titleKey)}</DialogTitle>
        <DialogDescription id="crop-preview-description" className="sr-only">
          {t(titleKey)}
        </DialogDescription>
        {content}
      </DialogContent>
    </Dialog>
  )
}
