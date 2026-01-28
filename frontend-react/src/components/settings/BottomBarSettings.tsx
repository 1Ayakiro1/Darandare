import { Circle, Square, CornerDownRight, Sparkles, Zap, RotateCw, Minus, Tag, Vibrate } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useBottomBarStore, type FabShape, type FabAnimation } from '@/stores/bottomBarStore'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'

interface BottomBarSettingsProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isMobile?: boolean
}

export function BottomBarSettings({ open, onOpenChange, isMobile = false }: BottomBarSettingsProps) {
  const { t } = useTranslation()
  const fabShape = useBottomBarStore((state) => state.fabShape)
  const fabAnimation = useBottomBarStore((state) => state.fabAnimation)
  const showLabels = useBottomBarStore((state) => state.showLabels)
  const hapticFeedback = useBottomBarStore((state) => state.hapticFeedback)
  const setFabShape = useBottomBarStore((state) => state.setFabShape)
  const setFabAnimation = useBottomBarStore((state) => state.setFabAnimation)
  const setShowLabels = useBottomBarStore((state) => state.setShowLabels)
  const setHapticFeedback = useBottomBarStore((state) => state.setHapticFeedback)

  const fabShapes: Array<{ value: FabShape; label: string; icon: typeof Circle }> = [
    { value: 'adaptive', label: t('settings.bottomBar.fabShapeAdaptive'), icon: Sparkles },
    { value: 'circle', label: t('settings.bottomBar.fabShapeCircle'), icon: Circle },
    { value: 'rounded-square', label: t('settings.bottomBar.fabShapeRoundedSquare'), icon: CornerDownRight },
    { value: 'square', label: t('settings.bottomBar.fabShapeSquare'), icon: Square },
  ]

  const fabAnimations: Array<{ value: FabAnimation; label: string; icon: typeof Zap }> = [
    { value: 'scale', label: t('settings.bottomBar.fabAnimationScale'), icon: Zap },
    { value: 'bounce', label: t('settings.bottomBar.fabAnimationBounce'), icon: Sparkles },
    { value: 'rotate', label: t('settings.bottomBar.fabAnimationRotate'), icon: RotateCw },
    { value: 'none', label: t('settings.bottomBar.fabAnimationNone'), icon: Minus },
  ]

  const content = (
    <div className="space-y-6">
      {/* FAB Shape */}
      <section className="space-y-3">
        <div className="space-y-1">
          <Label className="text-sm font-semibold">
            {t('settings.bottomBar.fabShape')}
          </Label>
          <p className="text-xs text-muted-foreground">
            {t('settings.bottomBar.fabShapeDesc')}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {fabShapes.map((shape) => {
            const Icon = shape.icon
            return (
              <Button
                key={shape.value}
                variant={fabShape === shape.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFabShape(shape.value)}
                className="h-auto py-3 flex flex-col gap-2"
              >
                <Icon className="h-4 w-4" />
                <span className="text-xs">{shape.label}</span>
              </Button>
            )
          })}
        </div>
      </section>

      <Separator />

      {/* FAB Animation */}
      <section className="space-y-3">
        <div className="space-y-1">
          <Label className="text-sm font-semibold">
            {t('settings.bottomBar.fabAnimation')}
          </Label>
          <p className="text-xs text-muted-foreground">
            {t('settings.bottomBar.fabAnimationDesc')}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {fabAnimations.map((animation) => {
            const Icon = animation.icon
            return (
              <Button
                key={animation.value}
                variant={fabAnimation === animation.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFabAnimation(animation.value)}
                className="h-auto py-3 flex flex-col gap-2"
              >
                <Icon className="h-4 w-4" />
                <span className="text-xs">{animation.label}</span>
              </Button>
            )
          })}
        </div>
      </section>

      <Separator />

      {/* Show Labels */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Label className="text-sm font-semibold flex items-center gap-2">
              <Tag className="h-4 w-4 text-muted-foreground" />
              {t('settings.bottomBar.showLabels')}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t('settings.bottomBar.showLabelsDesc')}
            </p>
          </div>
          <Button
            variant={showLabels ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowLabels(!showLabels)}
            className="shrink-0 min-w-[60px]"
          >
            {showLabels ? t('common.on') : t('common.off')}
          </Button>
        </div>
      </section>

      <Separator />

      {/* Haptic Feedback */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Label className="text-sm font-semibold flex items-center gap-2">
              <Vibrate className="h-4 w-4 text-muted-foreground" />
              {t('settings.bottomBar.hapticFeedback')}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t('settings.bottomBar.hapticFeedbackDesc')}
            </p>
          </div>
          <Button
            variant={hapticFeedback ? 'default' : 'outline'}
            size="sm"
            onClick={() => setHapticFeedback(!hapticFeedback)}
            className="shrink-0 min-w-[60px]"
          >
            {hapticFeedback ? t('common.on') : t('common.off')}
          </Button>
        </div>
      </section>
    </div>
  )

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{t('settings.bottomBar.title')}</SheetTitle>
            <SheetDescription>
              {t('settings.bottomBar.description')}
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6">{content}</div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('settings.bottomBar.title')}</DialogTitle>
          <DialogDescription>
            {t('settings.bottomBar.description')}
          </DialogDescription>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  )
}
