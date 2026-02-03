import type { LucideIcon } from 'lucide-react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'
import type { NavDisplayStyle, NavSettings } from '@/pages/create-edit/constants'

export interface ArticleEditorStep {
  id: number
  label: string
  icon?: LucideIcon
  description?: string
}

export interface ArticleEditorStepNavProps {
  steps: ArticleEditorStep[]
  currentStep: number
  onStepChange: (step: number) => void
  navDisplayStyle: NavDisplayStyle
  currentSettings: NavSettings
  onPrev: () => void
  onNext: () => void
}

/**
 * Step navigation for Create/Edit article (progress, dots, breadcrumbs, tabs, etc.).
 */
export function ArticleEditorStepNav({
  steps,
  currentStep,
  onStepChange,
  navDisplayStyle,
  currentSettings,
  onPrev,
  onNext,
}: ArticleEditorStepNavProps) {
  const { t } = useTranslation()

  return (
    <div className={cn(
      'mb-5 sm:mb-6',
      currentSettings.navWidth === 'limited' ? 'max-w-md mx-auto' : 'w-full'
    )}>
      <div className="w-full">
        {navDisplayStyle === 'progress' ? (
          <div className={cn('space-y-2', currentSettings.compactSpacing && 'space-y-1')}>
            {(currentSettings.showStepLabel || currentSettings.showArrows) && (
              <div className="flex items-center gap-2">
                {currentSettings.showArrows && (
                  <Button variant="ghost" size="sm" onClick={onPrev} className="h-7 w-7 p-0 shrink-0" aria-label={t('common.previous')}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                )}
                {currentSettings.showStepLabel && (
                  <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground truncate">{steps[currentStep]?.label || ''}</span>
                    {currentSettings.showProgress && (
                      <span className="text-xs text-muted-foreground tabular-nums shrink-0">{currentStep + 1}/{steps.length}</span>
                    )}
                  </div>
                )}
                {currentSettings.showArrows && (
                  <Button variant="ghost" size="sm" onClick={onNext} className="h-7 w-7 p-0 shrink-0" aria-label={t('common.next')}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            )}
            <div className={cn('flex gap-1', currentSettings.animateTransitions && 'transition-all duration-200')}>
              {steps.map((step, i) => (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => currentSettings.stepClickable && onStepChange(i)}
                  disabled={!currentSettings.stepClickable}
                  className={cn(
                    'h-1.5 flex-1 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    currentSettings.animateTransitions && 'transition-all duration-200',
                    i <= currentStep ? 'bg-primary hover:bg-primary/80' : 'bg-muted hover:bg-muted-foreground/30',
                    currentSettings.stepClickable && 'cursor-pointer'
                  )}
                  title={step.label}
                  aria-label={step.label}
                />
              ))}
            </div>
          </div>
        ) : navDisplayStyle === 'dots' ? (
          <div className="flex items-center justify-center">
            <div className="flex items-center">
              {steps.map((step, i) => (
                <div key={step.id} className="flex items-center">
                  {i > 0 && (
                    <div className={cn('h-0.5 w-6 sm:w-8 transition-colors duration-300', i <= currentStep ? 'bg-primary' : 'bg-border')} />
                  )}
                  <button
                    type="button"
                    onClick={() => currentSettings.stepClickable && onStepChange(i)}
                    disabled={!currentSettings.stepClickable}
                    className={cn(
                      'relative flex items-center justify-center rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                      i === currentStep ? 'h-4 w-4 sm:h-5 sm:w-5 bg-primary shadow-sm'
                        : i < currentStep ? 'h-2.5 w-2.5 sm:h-3 sm:w-3 bg-primary hover:scale-125'
                          : 'h-2.5 w-2.5 sm:h-3 sm:w-3 border-2 border-muted-foreground/40 bg-background hover:border-primary hover:scale-125'
                    )}
                    title={step.label}
                    aria-label={`${step.label} (${i + 1}/${steps.length})`}
                    aria-current={i === currentStep ? 'step' : undefined}
                  >
                    {i === currentStep && (
                      <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] sm:text-xs text-muted-foreground whitespace-nowrap hidden sm:block">{step.label}</span>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : navDisplayStyle === 'breadcrumbs' ? (
          <div className="flex items-center justify-center gap-1 flex-wrap">
            {steps.map((step, i) => (
              <div key={step.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => currentSettings.stepClickable && onStepChange(i)}
                  disabled={!currentSettings.stepClickable}
                  className={cn(
                    'px-2 py-1 rounded-md text-xs font-medium transition-all',
                    i === currentStep ? 'bg-primary text-primary-foreground' : i < currentStep ? 'text-primary hover:bg-primary/10' : 'text-muted-foreground hover:text-foreground'
                  )}
                  title={step.label}
                >
                  {i + 1}. {step.label}
                </button>
                {i < steps.length - 1 && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
              </div>
            ))}
          </div>
        ) : navDisplayStyle === 'tabs' ? (
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {steps.map((step, i) => (
              <button
                key={step.id}
                type="button"
                onClick={() => currentSettings.stepClickable && onStepChange(i)}
                disabled={!currentSettings.stepClickable}
                className={cn(
                  'px-3 py-1.5 rounded-t-md text-xs font-medium whitespace-nowrap transition-all border-b-2',
                  i === currentStep ? 'border-primary text-primary bg-primary/5' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30'
                )}
                title={step.label}
              >
                {step.label}
              </button>
            ))}
          </div>
        ) : navDisplayStyle === 'stepper' ? (
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {steps.map((step, i) => (
              <div key={step.id} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => currentSettings.stepClickable && onStepChange(i)}
                  disabled={!currentSettings.stepClickable}
                  className={cn(
                    'flex items-center justify-center w-8 h-8 rounded-full text-xs font-semibold transition-all',
                    i === currentStep ? 'bg-primary text-primary-foreground shadow-sm scale-110'
                      : i < currentStep ? 'bg-primary/20 text-primary border-2 border-primary' : 'bg-muted text-muted-foreground border-2 border-border hover:border-primary/50'
                  )}
                  title={step.label}
                >
                  {i + 1}
                </button>
                {i < steps.length - 1 && <div className={cn('h-0.5 w-4 transition-colors', i < currentStep ? 'bg-primary' : 'bg-border')} />}
              </div>
            ))}
            <div className="w-full text-center mt-2">
              <span className="text-xs font-medium text-foreground">{steps[currentStep]?.label}</span>
            </div>
          </div>
        ) : navDisplayStyle === 'minimal' ? (
          <div className={cn('flex items-center justify-center gap-3', currentSettings.compactSpacing && 'gap-2')}>
            {currentSettings.showArrows && (
              <Button variant="ghost" size="sm" onClick={onPrev} className="h-8 w-8 p-0" aria-label={t('common.previous')}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
            )}
            {currentSettings.showStepLabel && (
              <span className="text-sm font-medium text-foreground truncate max-w-[8rem] sm:max-w-none">{steps[currentStep]?.label}</span>
            )}
            <span className="text-sm text-muted-foreground tabular-nums">{currentStep + 1} / {steps.length}</span>
            {currentSettings.showArrows && (
              <Button variant="ghost" size="sm" onClick={onNext} className="h-8 w-8 p-0" aria-label={t('common.next')}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        ) : navDisplayStyle === 'pills' ? (
          <div className={cn('flex items-center gap-1.5', currentSettings.allowWrapping ? 'flex-wrap justify-center' : 'overflow-x-auto justify-start')}>
            {steps.map((step, i) => {
              const StepIcon = step.icon
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => currentSettings.stepClickable && onStepChange(i)}
                  disabled={!currentSettings.stepClickable}
                  className={cn(
                    'px-3 py-1 rounded-full text-xs font-medium transition-all whitespace-nowrap flex items-center gap-1',
                    i === currentStep ? 'bg-primary text-primary-foreground shadow-sm'
                      : i < currentStep ? 'bg-primary/20 text-primary hover:bg-primary/30' : 'bg-muted text-muted-foreground hover:bg-muted-foreground/20 hover:text-foreground',
                    currentSettings.stepClickable && 'cursor-pointer'
                  )}
                  title={step.label}
                >
                  {currentSettings.showStepIcons && StepIcon && <StepIcon className="h-3 w-3" />}
                  {currentSettings.showStepLabel && <span>{i + 1}. {step.label}</span>}
                </button>
              )
            })}
          </div>
        ) : navDisplayStyle === 'bar' ? (
          <div className={cn('space-y-2', currentSettings.compactSpacing && 'space-y-1')}>
            {(currentSettings.showStepLabel || currentSettings.showArrows) && (
              <div className="flex items-center gap-2">
                {currentSettings.showArrows && (
                  <Button variant="ghost" size="sm" onClick={onPrev} className="h-7 w-7 p-0 shrink-0" aria-label={t('common.previous')}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                )}
                {currentSettings.showStepLabel && (
                  <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground truncate">{steps[currentStep]?.label || ''}</span>
                    {currentSettings.showProgress && <span className="text-xs text-muted-foreground tabular-nums shrink-0">{currentStep + 1}/{steps.length}</span>}
                  </div>
                )}
                {currentSettings.showArrows && (
                  <Button variant="ghost" size="sm" onClick={onNext} className="h-7 w-7 p-0 shrink-0" aria-label={t('common.next')}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            )}
            <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
              <div className={cn('h-full bg-primary rounded-full', currentSettings.animateTransitions && 'transition-all duration-300 ease-out')} style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }} />
            </div>
          </div>
        ) : navDisplayStyle === 'numbers' ? (
          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            {steps.map((step, i) => (
              <button
                key={step.id}
                type="button"
                onClick={() => currentSettings.stepClickable && onStepChange(i)}
                disabled={!currentSettings.stepClickable}
                className={cn(
                  'w-8 h-8 rounded-full text-xs font-semibold transition-all',
                  i === currentStep ? 'bg-primary text-primary-foreground' : i < currentStep ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
                )}
                title={step.label}
              >
                {i + 1}
              </button>
            ))}
            {currentSettings.showStepLabel && (
              <div className="w-full text-center mt-2">
                <span className="text-xs font-medium text-foreground">{steps[currentStep]?.label}</span>
              </div>
            )}
          </div>
        ) : navDisplayStyle === 'compact' ? (
          <div className={cn('flex items-center gap-2', currentSettings.compactSpacing ? 'py-0' : 'py-1', currentSettings.navWidth === 'limited' && 'justify-center max-w-fit mx-auto')}>
            {currentSettings.showArrows && (
              <Button variant="ghost" size="sm" onClick={onPrev} className="h-7 w-7 p-0 shrink-0" aria-label={t('common.previous')}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
            )}
            {currentSettings.showStepIcons && (() => {
              const StepIcon = steps[currentStep]?.icon
              return StepIcon ? <StepIcon className="h-4 w-4 text-muted-foreground shrink-0" /> : null
            })()}
            {currentSettings.showStepLabel && (
              <span className="text-sm font-medium text-foreground truncate min-w-0 flex-1">{steps[currentStep]?.label || ''}</span>
            )}
            {currentSettings.showProgress && <span className="text-xs text-muted-foreground tabular-nums shrink-0">{currentStep + 1}/{steps.length}</span>}
            {currentSettings.showArrows && (
              <Button variant="ghost" size="sm" onClick={onNext} className="h-7 w-7 p-0 shrink-0" aria-label={t('common.next')}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        ) : navDisplayStyle === 'slider' ? (
          <div className="relative">
            <div className={cn('flex items-center justify-between gap-2 mb-2', currentSettings.compactSpacing && 'mb-1')}>
              {currentSettings.showArrows && <Button variant="ghost" size="sm" onClick={onPrev} className="h-8 w-8 p-0 shrink-0"><ChevronLeft className="h-4 w-4" /></Button>}
              <div className="flex-1 min-w-0 overflow-hidden">
                <div className={cn('flex', currentSettings.animateTransitions && 'transition-transform duration-300')} style={{ transform: `translateX(-${currentStep * 100}%)` }}>
                  {steps.map((s, i) => (
                    <div key={s.id} className="w-full flex-shrink-0 flex items-center justify-center gap-2">
                      {currentSettings.showStepIcons && (() => { const I = s.icon; return I ? <I className="h-4 w-4 text-primary" /> : null; })()}
                      {currentSettings.showStepLabel && <span className="text-sm font-medium whitespace-nowrap">{s.label}</span>}
                      {currentSettings.showProgress && <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">{i + 1}/{steps.length}</span>}
                    </div>
                  ))}
                </div>
              </div>
              {currentSettings.showArrows && <Button variant="ghost" size="sm" onClick={onNext} className="h-8 w-8 p-0 shrink-0"><ChevronRight className="h-4 w-4" /></Button>}
            </div>
            <div className="flex gap-1 justify-center">
              {steps.map((s, i) => (
                <button key={s.id} type="button" onClick={() => currentSettings.stepClickable && onStepChange(i)} disabled={!currentSettings.stepClickable} className={cn('h-1.5 w-1.5 rounded-full transition-all', i === currentStep ? 'bg-primary w-6' : 'bg-muted')} />
              ))}
            </div>
          </div>
        ) : navDisplayStyle === 'dots-simple' ? (
          <div className="flex items-center justify-center gap-2">
            {steps.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => currentSettings.stepClickable && onStepChange(i)}
                disabled={!currentSettings.stepClickable}
                className={cn(
                  'rounded-full transition-all',
                  i === currentStep ? 'h-3 w-3 bg-primary' : i < currentStep ? 'h-2 w-2 bg-primary/60' : 'h-2 w-2 bg-muted-foreground/40',
                  currentSettings.stepClickable && 'cursor-pointer hover:scale-110'
                )}
                title={s.label}
              />
            ))}
            {currentSettings.showStepLabel && (
              <span className="ml-2 text-sm font-medium text-foreground truncate max-w-[10rem]">{steps[currentStep]?.label}</span>
            )}
          </div>
        ) : null}
      </div>
    </div>
  )
}
