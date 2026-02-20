/**
 * Step 1: Title, excerpt, and cover image (meta fields).
 */
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Crop, RefreshCw, Link2, XCircle, ImagePlus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { EXCERPT_MAX_LENGTH, TITLE_MAX_LENGTH } from './constants'
import type { RefObject } from 'react'

export interface CreateArticleStepMetaProps {
  title: string
  onTitleChange: (value: string) => void
  excerpt: string
  onExcerptChange: (value: string) => void
  isTitleFocused: boolean
  onTitleFocusChange: (focused: boolean) => void
  isExcerptFocused: boolean
  onExcerptFocusChange: (focused: boolean) => void
  excerptTextareaRef: RefObject<HTMLTextAreaElement | null>
  onAdjustTextareaHeight: () => void
  croppedImageUrl: string | null
  fileInputRef: RefObject<HTMLInputElement | null>
  onImageSelection: (e: React.ChangeEvent<HTMLInputElement>) => void
  onAdjustCrop: () => void
  onResetPreviewImage: () => void
  onOpenExternalImageDialog: () => void
  originalImageUrl: string | null
  uploadPreviewEnabled: boolean
  t: (key: string) => string
}

export function CreateArticleStepMeta({
  title,
  onTitleChange,
  excerpt,
  onExcerptChange,
  isTitleFocused,
  onTitleFocusChange,
  isExcerptFocused,
  onExcerptFocusChange,
  excerptTextareaRef,
  onAdjustTextareaHeight,
  croppedImageUrl,
  fileInputRef,
  onImageSelection,
  onAdjustCrop,
  onResetPreviewImage,
  onOpenExternalImageDialog,
  originalImageUrl,
  uploadPreviewEnabled,
  t,
}: CreateArticleStepMetaProps) {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 sm:space-y-8 animate-in fade-in-0 slide-in-from-right-4 duration-300">
      <div className="space-y-1.5">
        <Label className="text-sm font-semibold">
          {t('createArticle.articleTitle')}
          {!title.trim() && <span className="text-destructive">*</span>}
        </Label>
        <div className="relative">
          <Input
            placeholder={t('createArticle.titlePlaceholder')}
            value={title}
            onChange={(e) => {
              onTitleChange(e.target.value.slice(0, TITLE_MAX_LENGTH))
            }}
            onFocus={() => onTitleFocusChange(true)}
            onBlur={() => onTitleFocusChange(false)}
            className={cn(
              'rounded-lg border bg-background px-4 py-3 text-base sm:text-lg font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring-secondary,var(--ring)))] focus-visible:ring-offset-2 transition-all',
              isTitleFocused ? 'pr-14' : ''
            )}
            maxLength={TITLE_MAX_LENGTH}
          />
          {isTitleFocused && (
            <span className="absolute bottom-3 right-3 text-xs text-muted-foreground tabular-nums">
              {title.length}/{TITLE_MAX_LENGTH}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="excerpt" className="text-sm font-semibold">
          {t('createArticle.excerpt')}
          {!excerpt.trim() && <span className="text-destructive">*</span>}
        </Label>
        <div className="relative">
          <Textarea
            id="excerpt"
            ref={excerptTextareaRef}
            placeholder={t('createArticle.excerptPlaceholder')}
            value={excerpt}
            onChange={(e) => {
              onExcerptChange(e.target.value.slice(0, EXCERPT_MAX_LENGTH))
              onAdjustTextareaHeight()
            }}
            onFocus={() => onExcerptFocusChange(true)}
            onBlur={() => onExcerptFocusChange(false)}
            className={cn(
              'min-h-[100px] sm:min-h-[120px] w-full resize-none rounded-lg border bg-background px-4 py-3 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring-secondary,var(--ring)))] focus-visible:ring-offset-2 transition-all',
              isExcerptFocused ? 'pr-14 pb-8' : ''
            )}
            rows={3}
            maxLength={EXCERPT_MAX_LENGTH}
          />
          {isExcerptFocused && (
            <span className="absolute bottom-3 right-3 text-xs text-muted-foreground tabular-nums">
              {excerpt.length}/{EXCERPT_MAX_LENGTH}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-semibold">{t('createArticle.previewImageTitle')}</Label>
        {croppedImageUrl ? (
          <>
            <div className="relative overflow-hidden rounded-lg border border-border/60 bg-surface-subtle aspect-video w-full">
              <img src={croppedImageUrl} alt="" className="w-full h-full object-cover" />
            </div>
            <p className="text-[10px] sm:text-xs text-muted-foreground">16:9</p>
            <div className="flex flex-wrap gap-1.5">
              <Button variant="outline" size="sm" onClick={onAdjustCrop} disabled={!originalImageUrl || !uploadPreviewEnabled}>
                <Crop className="h-3 w-3 mr-1" />
                {t('createArticle.adjustCrop')}
              </Button>
              <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={!uploadPreviewEnabled}>
                <RefreshCw className="h-3 w-3 mr-1" />
                {t('createArticle.replaceImage')}
              </Button>
              <Button variant="outline" size="sm" onClick={onOpenExternalImageDialog}>
                <Link2 className="h-3 w-3 mr-1" />
                {t('createArticle.useExternalImage')}
              </Button>
              <Button variant="ghost" size="sm" className="text-destructive" onClick={onResetPreviewImage}>
                <XCircle className="h-3 w-3 mr-1" />
                {t('createArticle.removeImage')}
              </Button>
            </div>
          </>
        ) : (
          <div
            className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border/60 bg-muted/20 py-8 px-4 text-center aspect-video w-full"
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
          >
            <ImagePlus className="h-8 w-8 text-muted-foreground mb-2" />
            <p className="text-sm font-medium">{t('createArticle.addCoverImage')}</p>
            <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">16:9</p>
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onImageSelection}
          disabled={!uploadPreviewEnabled}
        />
      </div>
    </div>
  )
}
