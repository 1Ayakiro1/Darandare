/**
 * Single root-level loading fallback for HydrateFallback and Suspense.
 * One wrapper, accessible (role/aria), no duplicate min-height nesting.
 * Use without label in HydrateFallback (no i18n); pass label in Root via t('common.loading').
 */
interface RootLoadingFallbackProps {
  /** Optional label for screen readers and visible text. Default "Loading..." when used in HydrateFallback. */
  label?: string
}

const DEFAULT_LOADING_LABEL = 'Loading...'

export function RootLoadingFallback({ label = DEFAULT_LOADING_LABEL }: RootLoadingFallbackProps) {
  return (
    <div
      className="flex min-h-[60vh] w-full flex-1 items-center justify-center"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
    >
      <div className="flex flex-col items-center justify-center gap-4">
        <div
          className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent"
          aria-hidden
        />
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}
