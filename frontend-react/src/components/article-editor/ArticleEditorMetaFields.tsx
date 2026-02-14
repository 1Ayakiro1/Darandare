import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { PillsGroup } from '@/components/ui/pills-group'
import { useTranslation } from '@/hooks/useTranslation'
import { TAG_MAX_LENGTH, MAX_TAGS } from '@/pages/create-edit/constants'
import { cn } from '@/lib/utils'

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced'

export interface ArticleEditorMetaFieldsProps {
  tags: string[]
  tagInput: string
  onTagInputChange: (value: string) => void
  onAddTag: () => void
  onRemoveTag: (tag: string) => void
  difficulty: DifficultyLevel
  onDifficultyChange: (level: DifficultyLevel) => void
  /** Show section labels (tags, difficulty). Default true. */
  showLabels?: boolean
}

/**
 * Compact metadata fields for Create/Edit article: tags (Badge-style) and difficulty (compact pills).
 * No section titles; short labels only.
 */
export function ArticleEditorMetaFields({
  tags,
  tagInput,
  onTagInputChange,
  onAddTag,
  onRemoveTag,
  difficulty,
  onDifficultyChange,
  showLabels = true,
}: ArticleEditorMetaFieldsProps) {
  const { t } = useTranslation()
  const [isTagInputFocused, setIsTagInputFocused] = useState(false)

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in-0 slide-in-from-right-4 duration-300">
      {/* Tags — compact, Badge-style like homepage; счётчик только при фокусе */}
      <div className="space-y-2">
        {showLabels && <Label className="text-sm font-semibold">{t('createArticle.tagsLabel')}</Label>}
        <div className="relative">
          <Input
            placeholder={t('createArticle.tagsPlaceholderShort')}
            value={tagInput}
            onChange={(e) => onTagInputChange(e.target.value.slice(0, TAG_MAX_LENGTH))}
            onFocus={() => setIsTagInputFocused(true)}
            onBlur={() => setIsTagInputFocused(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                onAddTag()
              }
            }}
            maxLength={TAG_MAX_LENGTH}
            className={cn(
              "flex w-full rounded-lg border border-input bg-background px-4 py-3 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring-secondary,var(--ring)))] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all",
              isTagInputFocused ? "pr-14" : ""
            )}
          />
          {isTagInputFocused && (
            <span className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground tabular-nums pointer-events-none">
              {tagInput.length}/{TAG_MAX_LENGTH}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {tags.map((tag) => (
            <Badge
              key={tag}
              variant="secondary"
              className={cn(
                "cursor-pointer border border-transparent bg-primary/10 text-primary hover:bg-primary/15",
                "rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold transition-colors",
                "focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring-secondary,var(--ring)))] focus:ring-offset-2"
              )}
              onClick={() => onRemoveTag(tag)}
            >
              #{tag}
            </Badge>
          ))}
        </div>
        <p className="text-[10px] sm:text-xs text-muted-foreground tabular-nums">
          {tags.length}/{MAX_TAGS}
        </p>
      </div>

      {/* Difficulty — compact pills */}
      <div className="space-y-2">
        {showLabels && <Label className="text-sm font-semibold">{t('createArticle.difficultyLabel')}</Label>}
        <PillsGroup
          layoutId="article-difficulty-pill"
          value={difficulty}
          onChange={onDifficultyChange}
          compact
          inline
          options={(['beginner', 'intermediate', 'advanced'] as const).map((level) => ({
            value: level,
            label: t(`createArticle.difficultyOptions.${level}`),
          }))}
          unselectedVariant="card"
        />
      </div>
    </div>
  )
}
