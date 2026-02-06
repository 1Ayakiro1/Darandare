import type { Area } from 'react-easy-crop'
import Cropper from 'react-easy-crop'
import { Check, RefreshCw } from 'lucide-react'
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
import { Separator } from '@/components/ui/separator'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { useTranslation } from '@/hooks/useTranslation'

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
}

/**
 * Shared dialog for cropping article preview image (Create/Edit article).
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
}: CropPreviewDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[95vw] sm:w-full p-4 sm:p-6">
        <DialogHeader className="space-y-1.5 sm:space-y-2 text-left">
          <DialogTitle className="text-base sm:text-lg">{t('createArticle.refineHeroImage')}</DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            {t('createArticle.refineHeroImageDescription')}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border/60 bg-muted/40">
              {imageUrl ? (
                <>
                  <Cropper
                    image={imageUrl}
                    crop={crop}
                    zoom={zoom}
                    aspect={16 / 9}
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
              <div className="pointer-events-none absolute left-2 sm:left-4 top-2 sm:top-4 hidden items-center gap-1.5 sm:gap-2 rounded-full border border-border/50 bg-background/80 px-2 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs font-medium text-muted-foreground shadow-sm backdrop-blur md:flex">
                <Badge variant="secondary" className="rounded-sm px-1.5 sm:px-2 py-0.5 uppercase tracking-wide text-[9px] sm:text-[10px]">
                  16:9
                </Badge>
                {t('createArticle.balancedFraming')}
              </div>
            </div>

            <div className="rounded-lg border border-border/60 bg-card/80 p-3 sm:p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs sm:text-sm font-medium">
                <span>{t('createArticle.zoom')}</span>
                <span className="text-muted-foreground">{zoom.toFixed(1)}×</span>
              </div>
              <Slider
                value={[zoom]}
                min={1}
                max={3}
                step={0.1}
                onValueChange={(value) => onZoomChange(value[0] ?? 1)}
                disabled={isProcessing}
                className="mt-2 sm:mt-3"
              />
            </div>
          </div>

          <div className="space-y-3 sm:space-y-4">
            <Card className="h-full border-border/60 bg-muted/30">
              <CardHeader className="pb-2 sm:pb-3 p-3 sm:p-4">
                <CardTitle className="text-sm sm:text-base font-semibold">{t('createArticle.croppingTips')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4 text-xs sm:text-sm text-muted-foreground p-3 sm:p-4 pt-0">
                <div className="space-y-1.5 sm:space-y-2">
                  <p className="font-medium text-foreground">{t('createArticle.aimForClarity')}</p>
                  <p className="break-words" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                    {t('createArticle.aimForClarityDescription')}
                  </p>
                </div>
                <Separator className="bg-border/60" />
                <div className="space-y-1.5 sm:space-y-2">
                  <p className="font-medium text-foreground">{t('createArticle.resolutionMatters')}</p>
                  <p className="break-words" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                    {t('createArticle.resolutionMattersDescription')}
                  </p>
                </div>
                <Separator className="bg-border/60" />
                <div className="space-y-1.5 sm:space-y-2">
                  <p className="font-medium text-foreground">{t('createArticle.needAdjustmentsLater')}</p>
                  <p className="break-words" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                    {t('createArticle.needAdjustmentsLaterDescription')}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <DialogFooter className="mt-4 sm:mt-6 flex-col sm:flex-row gap-2 sm:gap-0">
          <Button variant="ghost" onClick={onCancel} disabled={isProcessing} className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm">
            {t('common.cancel')}
          </Button>
          <Button
            onClick={onConfirm}
            disabled={isProcessing || !hasCroppedArea}
            className="gap-1.5 sm:gap-2 w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm"
          >
            {isProcessing ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
                {t('createArticle.processing')}
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                {t('createArticle.useImage')}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
