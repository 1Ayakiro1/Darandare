/**
 * Shared article preview block: image, loading state, error, or placeholder.
 * Used by ArticleCard and ArticleCardSquare.
 */
import { ArticlePreviewZoom } from '@/components/ArticlePreviewZoom'

const DEFAULT_PREVIEW_IMAGE = '/nothing_image_preview.png'
const ERROR_PREVIEW_IMAGE = '/load_preview_error.png'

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
              <img
                src={ERROR_PREVIEW_IMAGE}
                alt={loadErrorLabel}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
          </div>
        </div>
        {loaded && !error && <ArticlePreviewZoom src={src} alt={title} />}
      </div>
    )
  }

  return (
    <div className={placeholderClass}>
      <img
        src={DEFAULT_PREVIEW_IMAGE}
        alt={noPreviewLabel}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  )
}
