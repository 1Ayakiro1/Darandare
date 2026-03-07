/**
 * Shared article preview block: image, loading state, error, or placeholder.
 * Used by ArticleCard and ArticleCardSquare.
 */
import { XCircle, ImageBroken } from '@phosphor-icons/react'
import { ArticlePreviewZoom } from '@/components/ArticlePreviewZoom'

export interface ArticleCardPreviewProps {
  src: string | undefined
  alt: string
  title: string
  loaded: boolean
  error: boolean
  onLoad: () => void
  onError: () => void
  /** Compact mode for grid (smaller placeholder/error icon and text) */
  compact?: boolean
  /** i18n: previewLoadError, noPreview */
  loadErrorLabel: string
  noPreviewLabel: string
  className?: string
}

export function ArticleCardPreview({
  src,
  alt,
  title,
  loaded,
  error,
  onLoad,
  onError,
  compact = false,
  loadErrorLabel,
  noPreviewLabel,
  className = '',
}: ArticleCardPreviewProps) {
  const wrapperClass = `relative w-full overflow-hidden rounded-md border border-border/50 bg-surface-subtle ${className}`.trim()
  const placeholderClass = `relative aspect-video w-full overflow-hidden rounded-md border border-border/50 bg-muted/80 flex flex-col items-center justify-center gap-1 text-muted-foreground ${compact ? 'gap-1' : 'gap-2'}`.trim()
  const iconSize = compact ? 'h-8 w-8' : 'h-10 w-10'
  const textSize = compact ? 'text-[10px]' : 'text-xs'

  if (src) {
    return (
      <div className={wrapperClass}>
        <div className="relative aspect-video w-full overflow-hidden">
          <img
            src={src}
            alt={alt}
            className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] ${loaded && !error ? 'opacity-100' : 'opacity-0'}`}
            loading="lazy"
            onLoad={onLoad}
            onError={onError}
          />
          <div
            className={`absolute inset-0 flex flex-col items-center justify-center bg-muted/80 text-muted-foreground ${!loaded || error ? 'flex' : 'hidden'} ${compact ? 'gap-1' : 'gap-2'}`}
          >
            {!loaded && !error && (
              <div className="absolute inset-0 preview-loading-track bg-muted/80" aria-hidden>
                <div className="preview-loading-dot" />
              </div>
            )}
            {error && (
              <>
                <XCircle className={`${iconSize} shrink-0 opacity-60`} aria-hidden />
                <span className={textSize}>{loadErrorLabel}</span>
              </>
            )}
          </div>
        </div>
        {loaded && !error && <ArticlePreviewZoom src={src} alt={title} />}
      </div>
    )
  }

  return (
    <div className={placeholderClass}>
      <ImageBroken size={compact ? 32 : 40} className="shrink-0 opacity-60" aria-hidden />
      <span className={textSize}>{noPreviewLabel}</span>
    </div>
  )
}
