import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface OnboardingLayoutProps {
  stepIndex: number
  totalSteps: number
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}

export function OnboardingLayout({
  stepIndex,
  totalSteps,
  title,
  subtitle,
  children,
  footer,
}: OnboardingLayoutProps) {
  const stepNumber = stepIndex + 1

  return (
    <div className="flex min-h-full flex-col bg-background">
      <div className="flex flex-1 min-h-0 justify-center px-4 py-10 overflow-y-auto">
        <div className="my-auto w-full max-w-4xl rounded-[var(--radius-lg)]">
          <header className="mb-6 sm:mb-8">
            <div className="flex items-center justify-between gap-4 mb-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-surface-subtle px-3 py-1 text-xs font-medium text-muted-foreground">
                <span className="inline-flex h-1.5 w-1.5 rounded-full bg-primary/70" aria-hidden />
                <span>
                  Шаг {stepNumber} из {totalSteps}
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
                {Array.from({ length: totalSteps }).map((_, idx) => (
                  <span
                    // eslint-disable-next-line react/no-array-index-key
                    key={idx}
                    className={cn(
                      'h-1.5 w-6 rounded-full bg-border/50 transition-colors',
                      idx === stepIndex && 'bg-primary/70'
                    )}
                  />
                ))}
              </div>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-semibold text-foreground mb-1">{title}</h1>
            {subtitle && (
              <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
                {subtitle}
              </p>
            )}
          </header>

          <main className="space-y-6 sm:space-y-8">
            {children}
          </main>
        </div>
      </div>

      {footer && (
        <footer className="shrink-0 border-t border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 shadow-[0_-4px_12px_-2px_rgba(0,0,0,0.08)] dark:shadow-[0_-4px_12px_-2px_rgba(0,0,0,0.25)] pb-[env(safe-area-inset-bottom)]">
          <div className="px-4 py-4 sm:py-3">
            {footer}
          </div>
        </footer>
      )}
    </div>
  )
}

