import { Circle, Square, CornerDownRight, Sparkles, Zap, RotateCw, Minus, Droplets, Maximize2, Target, Minimize2, RotateCcw, X, Home, Search, Bell, User, GripVertical, Wind, Move, Bookmark, MessageSquare, Users, Calendar, Trophy, Award, Settings as SettingsIcon, PenSquare, Trash2, ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  Sheet,
  SheetContent,
} from '@/components/ui/sheet'
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog'
import { useBottomBarStore, type FabShape, type FabAnimation, type BarBlur, type IconSize, type ActiveIndicator, type TabTransition, type FabPosition, type TabId } from '@/stores/bottomBarStore'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import { useState, useEffect } from 'react'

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
  const barBlur = useBottomBarStore((state) => state.barBlur)
  const iconSize = useBottomBarStore((state) => state.iconSize)
  const activeIndicator = useBottomBarStore((state) => state.activeIndicator)
  const compactMode = useBottomBarStore((state) => state.compactMode)
  const tabTransition = useBottomBarStore((state) => state.tabTransition)
  const tabs = useBottomBarStore((state) => state.tabs)
  const fabPosition = useBottomBarStore((state) => state.fabPosition)
  const fabSize = useBottomBarStore((state) => state.fabSize)
  const setFabShape = useBottomBarStore((state) => state.setFabShape)
  const setFabAnimation = useBottomBarStore((state) => state.setFabAnimation)
  const setShowLabels = useBottomBarStore((state) => state.setShowLabels)
  const setHapticFeedback = useBottomBarStore((state) => state.setHapticFeedback)
  const setBarBlur = useBottomBarStore((state) => state.setBarBlur)
  const setIconSize = useBottomBarStore((state) => state.setIconSize)
  const setActiveIndicator = useBottomBarStore((state) => state.setActiveIndicator)
  const setCompactMode = useBottomBarStore((state) => state.setCompactMode)
  const setTabTransition = useBottomBarStore((state) => state.setTabTransition)
  const setTabVisibility = useBottomBarStore((state) => state.setTabVisibility)
  const reorderTabs = useBottomBarStore((state) => state.reorderTabs)
  const addTab = useBottomBarStore((state) => state.addTab)
  const removeTab = useBottomBarStore((state) => state.removeTab)
  const setFabPosition = useBottomBarStore((state) => state.setFabPosition)
  const setFabSize = useBottomBarStore((state) => state.setFabSize)
  
  const [draggedTab, setDraggedTab] = useState<number | null>(null)
  const [showAddTabMenu, setShowAddTabMenu] = useState(false)

  useEffect(() => {
    if (tabs.length >= 4) setShowAddTabMenu(false)
  }, [tabs.length])

  const fabShapes: Array<{ value: FabShape; label: string; icon: typeof Circle }> = [
    { value: 'adaptive', label: t('settings.appearance.bottomBarSettings.fabShapeAdaptive'), icon: Sparkles },
    { value: 'circle', label: t('settings.appearance.bottomBarSettings.fabShapeCircle'), icon: Circle },
    { value: 'rounded-square', label: t('settings.appearance.bottomBarSettings.fabShapeRoundedSquare'), icon: CornerDownRight },
    { value: 'square', label: t('settings.appearance.bottomBarSettings.fabShapeSquare'), icon: Square },
  ]

  const fabAnimations: Array<{ value: FabAnimation; label: string; icon: typeof Zap }> = [
    { value: 'scale', label: t('settings.appearance.bottomBarSettings.fabAnimationScale'), icon: Zap },
    { value: 'bounce', label: t('settings.appearance.bottomBarSettings.fabAnimationBounce'), icon: Sparkles },
    { value: 'rotate', label: t('settings.appearance.bottomBarSettings.fabAnimationRotate'), icon: RotateCw },
    { value: 'none', label: t('settings.appearance.bottomBarSettings.fabAnimationNone'), icon: Minus },
  ]

  const barBlurs: Array<{ value: BarBlur; label: string; icon: typeof Droplets }> = [
    { value: 'none', label: t('settings.appearance.bottomBarSettings.barBlurNone'), icon: Minus },
    { value: 'light', label: t('settings.appearance.bottomBarSettings.barBlurLight'), icon: Droplets },
    { value: 'medium', label: t('settings.appearance.bottomBarSettings.barBlurMedium'), icon: Droplets },
    { value: 'strong', label: t('settings.appearance.bottomBarSettings.barBlurStrong'), icon: Droplets },
  ]

  const iconSizes: Array<{ value: IconSize; label: string; icon: typeof Maximize2 }> = [
    { value: 'small', label: t('settings.appearance.bottomBarSettings.iconSizeSmall'), icon: Minimize2 },
    { value: 'medium', label: t('settings.appearance.bottomBarSettings.iconSizeMedium'), icon: Circle },
    { value: 'large', label: t('settings.appearance.bottomBarSettings.iconSizeLarge'), icon: Maximize2 },
  ]

  const activeIndicators: Array<{ value: ActiveIndicator; label: string; icon: typeof Target }> = [
    { value: 'scale', label: t('settings.appearance.bottomBarSettings.activeIndicatorScale'), icon: Maximize2 },
    { value: 'color', label: t('settings.appearance.bottomBarSettings.activeIndicatorColor'), icon: Sparkles },
    { value: 'underline', label: t('settings.appearance.bottomBarSettings.activeIndicatorUnderline'), icon: Minus },
    { value: 'background', label: t('settings.appearance.bottomBarSettings.activeIndicatorBackground'), icon: Square },
  ]

  const tabTransitions: Array<{ value: TabTransition; label: string; icon: typeof Wind }> = [
    { value: 'none', label: t('settings.appearance.bottomBarSettings.tabTransitionNone'), icon: Minus },
    { value: 'fade', label: t('settings.appearance.bottomBarSettings.tabTransitionFade'), icon: Sparkles },
    { value: 'slide', label: t('settings.appearance.bottomBarSettings.tabTransitionSlide'), icon: Move },
    { value: 'scale', label: t('settings.appearance.bottomBarSettings.tabTransitionScale'), icon: Maximize2 },
    { value: 'rotate', label: t('settings.appearance.bottomBarSettings.tabTransitionRotate'), icon: RotateCw },
    { value: 'bounce', label: t('settings.appearance.bottomBarSettings.tabTransitionBounce'), icon: Wind },
  ]

  const fabPositions: Array<{ value: FabPosition; label: string }> = [
    { value: 'center', label: t('settings.appearance.bottomBarSettings.fabPositionCenter') },
    { value: 'right', label: t('settings.appearance.bottomBarSettings.fabPositionRight') },
    { value: 'hidden', label: t('settings.appearance.bottomBarSettings.fabPositionHidden') },
  ]

  const fabSizes: Array<{ value: 'small' | 'medium' | 'large'; label: string; icon: typeof Maximize2 }> = [
    { value: 'small', label: t('settings.appearance.bottomBarSettings.fabSizeSmall'), icon: Minimize2 },
    { value: 'medium', label: t('settings.appearance.bottomBarSettings.fabSizeMedium'), icon: Circle },
    { value: 'large', label: t('settings.appearance.bottomBarSettings.fabSizeLarge'), icon: Maximize2 },
  ]

  const tabIcons: Record<TabId, typeof Home> = {
    home: Home,
    explore: Search,
    notifications: Bell,
    profile: User,
    bookmarks: Bookmark,
    messages: MessageSquare,
    communities: Users,
    events: Calendar,
    leaderboard: Trophy,
    achievements: Award,
    settings: SettingsIcon,
    create: PenSquare,
  }

  // Все доступные вкладки
  const allAvailableTabs: TabId[] = [
    'home',
    'explore',
    'notifications',
    'profile',
    'bookmarks',
    'messages',
    'communities',
    'events',
    'leaderboard',
    'achievements',
    'settings',
    'create',
  ]

  // Вкладки, которые еще не добавлены
  const availableTabs = allAvailableTabs.filter(
    tabId => !tabs.find(tab => tab.id === tabId)
  )

  const handleResetToDefault = () => {
    setFabShape('adaptive')
    setFabAnimation('scale')
    setShowLabels(true)
    setHapticFeedback(true)
    setBarBlur('medium')
    setIconSize('medium')
    setActiveIndicator('scale')
    setCompactMode(false)
    setTabTransition('fade')
    setFabPosition('center')
    setFabSize('medium')
    reorderTabs([
      { id: 'home', visible: true, order: 0 },
      { id: 'explore', visible: true, order: 1 },
      { id: 'notifications', visible: true, order: 2 },
      { id: 'profile', visible: true, order: 3 },
    ])
  }

  const handleDragStart = (index: number) => {
    setDraggedTab(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (draggedTab === null || draggedTab === index) return

    const newTabs = [...tabs]
    const draggedItem = newTabs[draggedTab]
    newTabs.splice(draggedTab, 1)
    newTabs.splice(index, 0, draggedItem)
    
    // Обновляем order
    const updatedTabs = newTabs.map((tab, idx) => ({ ...tab, order: idx }))
    reorderTabs(updatedTabs)
    setDraggedTab(index)
  }

  const handleDragEnd = () => {
    setDraggedTab(null)
  }

  // Одна строка везде: подпись слева (может переноситься), контроль справа фиксированной ширины
  const row = 'flex items-center justify-between gap-3 py-2.5 min-w-0'
  const labelClass = 'text-sm flex-1 min-w-0 pr-2'
  const controlClass = 'shrink-0 w-[140px]'
  const selectClass = 'h-8 w-full min-w-0 text-sm'

  const SettingRow = ({ children, label, htmlFor }: { children: React.ReactNode; label: string; htmlFor?: string }) => (
    <div className={row}>
      <Label htmlFor={htmlFor} className={labelClass}>{label}</Label>
      <div className={controlClass}>{children}</div>
    </div>
  )

  const content = (
    <Accordion type="single" collapsible defaultValue="create-button" className="w-full">
      <AccordionItem value="create-button" className="border-b border-border/60">
        <AccordionTrigger className="py-3 text-sm font-medium hover:no-underline">
          {t('settings.appearance.bottomBarSettings.createButton')}
        </AccordionTrigger>
        <AccordionContent className="pb-3 pt-0">
          <div className="space-y-0">
            <SettingRow label={t('settings.appearance.bottomBarSettings.fabShape')}>
              <Select value={fabShape} onValueChange={(v) => setFabShape(v as FabShape)}>
                <SelectTrigger className={selectClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {fabShapes.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </SettingRow>
            <SettingRow label={t('settings.appearance.bottomBarSettings.fabAnimation')}>
              <Select value={fabAnimation} onValueChange={(v) => setFabAnimation(v as FabAnimation)}>
                <SelectTrigger className={selectClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {fabAnimations.map((a) => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </SettingRow>
            <SettingRow label={t('settings.appearance.bottomBarSettings.fabPosition')}>
              <Select value={fabPosition} onValueChange={(v) => setFabPosition(v as FabPosition)}>
                <SelectTrigger className={selectClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {fabPositions.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </SettingRow>
            <SettingRow label={t('settings.appearance.bottomBarSettings.fabSize')}>
              <Select value={fabSize} onValueChange={(v) => setFabSize(v as 'small' | 'medium' | 'large')}>
                <SelectTrigger className={selectClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {fabSizes.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </SettingRow>
          </div>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="panel" className="border-b border-border/60">
        <AccordionTrigger className="py-3 text-sm font-medium hover:no-underline">
          {t('settings.appearance.bottomBarSettings.panel')}
        </AccordionTrigger>
        <AccordionContent className="pb-3 pt-0">
          <div className="space-y-0">
            <SettingRow label={t('settings.appearance.bottomBarSettings.barBlur')}>
              <Select value={barBlur} onValueChange={(v) => setBarBlur(v as BarBlur)}>
                <SelectTrigger className={selectClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {barBlurs.map((b) => <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </SettingRow>
            <SettingRow label={t('settings.appearance.bottomBarSettings.iconSize')}>
              <Select value={iconSize} onValueChange={(v) => setIconSize(v as IconSize)}>
                <SelectTrigger className={selectClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {iconSizes.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </SettingRow>
            <SettingRow label={t('settings.appearance.bottomBarSettings.showLabels')} htmlFor="showLabels">
              <Switch id="showLabels" checked={showLabels} onCheckedChange={setShowLabels} />
            </SettingRow>
            <SettingRow label={t('settings.appearance.bottomBarSettings.hapticFeedback')} htmlFor="haptic">
              <Switch id="haptic" checked={hapticFeedback} onCheckedChange={setHapticFeedback} />
            </SettingRow>
            <SettingRow label={t('settings.appearance.bottomBarSettings.compactMode')} htmlFor="compact">
              <Switch id="compact" checked={compactMode} onCheckedChange={setCompactMode} />
            </SettingRow>
          </div>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="tabs" className="border-b border-border/60">
        <AccordionTrigger className="py-3 text-sm font-medium hover:no-underline">
          {t('settings.appearance.bottomBarSettings.tabs')}
        </AccordionTrigger>
        <AccordionContent className="pb-3 pt-0">
          <div className="space-y-0">
            <SettingRow label={t('settings.appearance.bottomBarSettings.activeIndicator')}>
              <Select value={activeIndicator} onValueChange={(v) => setActiveIndicator(v as ActiveIndicator)}>
                <SelectTrigger className={selectClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {activeIndicators.map((i) => <SelectItem key={i.value} value={i.value}>{i.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </SettingRow>
            <SettingRow label={t('settings.appearance.bottomBarSettings.tabTransition')}>
              <Select value={tabTransition} onValueChange={(v) => setTabTransition(v as TabTransition)}>
                <SelectTrigger className={selectClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {tabTransitions.map((tr) => <SelectItem key={tr.value} value={tr.value}>{tr.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </SettingRow>

            <div className="pt-3 mt-2 border-t border-border/50">
              <div className="flex items-center justify-between gap-2 py-2 min-w-0">
                <span className="text-sm min-w-0">{t('settings.appearance.bottomBarSettings.tabManagement')}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAddTabMenu(!showAddTabMenu)}
                  disabled={tabs.length >= 4}
                  className={cn(
                    'h-8 gap-1.5 shrink-0',
                    tabs.length >= 4 && 'opacity-70 cursor-not-allowed'
                  )}
                >
                  {showAddTabMenu ? <ChevronUp className="h-3.5 w-3.5 shrink-0" /> : <ChevronDown className="h-3.5 w-3.5 shrink-0" />}
                  {tabs.length >= 4
                    ? t('settings.appearance.bottomBarSettings.addTabLimit')
                    : t('settings.appearance.bottomBarSettings.addTab')}
                </Button>
              </div>
              {showAddTabMenu && tabs.length < 4 && (
                <div className="rounded-lg border border-border/50 bg-surface-subtle overflow-hidden">
                  <div className="max-h-48 overflow-y-auto p-1.5">
                    <div className="flex flex-col gap-0.5">
                      {availableTabs.map((tabId) => {
                        const Icon = tabIcons[tabId]
                        const tabLabel = t(`settings.appearance.bottomBarSettings.tab${tabId.charAt(0).toUpperCase() + tabId.slice(1)}`)
                        return (
                          <button
                            key={tabId}
                            type="button"
                            onClick={() => { addTab(tabId); if (availableTabs.length === 1) setShowAddTabMenu(false) }}
                            className="flex items-center gap-2.5 w-full rounded-md px-2.5 py-2 text-left text-sm text-foreground hover:bg-surface-hover transition-colors min-w-0"
                          >
                            <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                            <span className="min-w-0 truncate">{tabLabel}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}
              <div className="space-y-1 pt-1">
                {tabs.map((tab, index) => {
                  const Icon = tabIcons[tab.id]
                  const tabLabel = t(`settings.appearance.bottomBarSettings.tab${tab.id.charAt(0).toUpperCase() + tab.id.slice(1)}`)
                  return (
                    <div
                      key={tab.id}
                      draggable
                      onDragStart={() => handleDragStart(index)}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDragEnd={handleDragEnd}
                      className={cn(
                        'flex items-center gap-2 py-2 px-2 rounded-md border border-transparent hover:border-border/50 hover:bg-surface-hover cursor-move transition-colors min-w-0',
                        draggedTab === index && 'opacity-50'
                      )}
                    >
                      <GripVertical className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="text-sm flex-1 min-w-0 break-words">{tabLabel}</span>
                      <Switch checked={tab.visible} onCheckedChange={(c) => setTabVisibility(tab.id, c)} className="shrink-0" />
                      <Button variant="ghost" size="icon" onClick={() => removeTab(tab.id)} className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="h-[92vh] flex flex-col p-0" hideCloseButton>
          <div className="flex flex-col h-full max-h-full overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
              <h2 className="text-lg font-semibold truncate min-w-0">
                {t('settings.appearance.bottomBar')}
              </h2>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResetToDefault}
                  className="gap-1.5 h-8 shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">
                    {t('settings.appearance.resetToDefault')}
                  </span>
                </Button>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-surface-hover transition-colors shrink-0"
                  style={{ minWidth: 32, minHeight: 32 }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-6 min-h-0">
              {content}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg h-[85vh] flex flex-col p-0 overflow-hidden" hideCloseButton>
        <div className="flex flex-col h-full max-h-full overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
            <h2 className="text-lg font-semibold truncate min-w-0">
              {t('settings.appearance.bottomBar')}
            </h2>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetToDefault}
                className="gap-1.5 h-8 shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">
                  {t('settings.appearance.resetToDefault')}
                </span>
              </Button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-surface-hover transition-colors shrink-0"
                style={{ minWidth: 32, minHeight: 32 }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-6 min-h-0">
            {content}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
