/**
 * Edit step 0: Title and excerpt only.
 */
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { EXCERPT_MAX_LENGTH, TITLE_MAX_LENGTH } from './constants'
import type { RefObject } from 'react'

export interface EditArticleStepBasicInfoProps {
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
  t: (key: string) => string
}

export function EditArticleStepBasicInfo({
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
  t,
}: EditArticleStepBasicInfoProps) {
  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in-0 slide-in-from-right-4 duration-300">
      <div className="space-y-1.5 sm:space-y-2">
        <Label className="text-xs sm:text-sm font-medium text-muted-foreground flex items-center gap-1">
          {t('createArticle.articleTitle')}
          {!title.trim() && <span className="text-destructive">*</span>}
        </Label>
        <div className="relative">
          <Input
            placeholder={isTitleFocused || title.trim() ? '' : t('createArticle.titlePlaceholder')}
            value={title}
            onChange={(e) => onTitleChange(e.target.value.slice(0, TITLE_MAX_LENGTH))}
            onFocus={() => onTitleFocusChange(true)}
            onBlur={() => onTitleFocusChange(false)}
            className="text-xl sm:text-2xl lg:text-3xl font-bold border-0 px-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none focus-visible:outline-none placeholder:text-muted-foreground/50 bg-transparent shadow-none break-words pr-16 sm:pr-20"
            style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}
            maxLength={TITLE_MAX_LENGTH}
          />
          <div className="absolute bottom-2 right-0 text-[10px] sm:text-xs text-muted-foreground">
            {title.length}/{TITLE_MAX_LENGTH}
          </div>
        </div>
        <p className="text-[10px] sm:text-xs text-muted-foreground">{t('createArticle.titleHint')}</p>
      </div>

      <Separator />

      <div className="space-y-1.5 sm:space-y-2">
        <Label htmlFor="excerpt" className="text-xs sm:text-sm font-medium flex items-center gap-1">
          {t('createArticle.excerpt')}
          {!excerpt.trim() && <span className="text-destructive">*</span>}
        </Label>
        <div className="relative">
          <Textarea
            id="excerpt"
            ref={excerptTextareaRef}
            placeholder={isExcerptFocused || excerpt.trim() ? '' : t('createArticle.excerptPlaceholder')}
            value={excerpt}
            onChange={(e) => {
              onExcerptChange(e.target.value.slice(0, EXCERPT_MAX_LENGTH))
              onAdjustTextareaHeight()
            }}
            onFocus={() => onExcerptFocusChange(true)}
            onBlur={() => onExcerptFocusChange(false)}
            className="text-sm sm:text-base min-h-[80px] sm:min-h-[100px] resize-none break-words pr-12 sm:pr-16"
            rows={3}
            maxLength={EXCERPT_MAX_LENGTH}
          />
          <div className="absolute bottom-2 right-2 text-[10px] sm:text-xs text-muted-foreground">
            {excerpt.length}/{EXCERPT_MAX_LENGTH}
          </div>
        </div>
        <p className="text-[10px] sm:text-xs text-muted-foreground">{t('createArticle.excerptHint')}</p>
      </div>
    </div>
  )
}
