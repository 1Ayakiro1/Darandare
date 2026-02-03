import { Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useTranslation } from '@/hooks/useTranslation'
import { TAG_MAX_LENGTH, MAX_TAGS } from '@/pages/create-edit/constants'

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced'

export interface ArticleEditorMetaFieldsProps {
  tags: string[]
  tagInput: string
  onTagInputChange: (value: string) => void
  onAddTag: () => void
  onRemoveTag: (tag: string) => void
  difficulty: DifficultyLevel
  onDifficultyChange: (level: DifficultyLevel) => void
}

/**
 * Shared metadata fields for Create/Edit article: tags and difficulty.
 */
export function ArticleEditorMetaFields({
  tags,
  tagInput,
  onTagInputChange,
  onAddTag,
  onRemoveTag,
  difficulty,
  onDifficultyChange,
}: ArticleEditorMetaFieldsProps) {
  const { t } = useTranslation()

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in-0 slide-in-from-right-4 duration-300">
      <Card>
        <CardHeader className="p-4 sm:p-6">
          <CardTitle className="text-base sm:text-lg flex items-center gap-1.5 sm:gap-2">
            <Tag className="h-4 w-4 sm:h-5 sm:w-5" />
            {t('createArticle.tags')}
          </CardTitle>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t('createArticle.tagsDescription', { max: MAX_TAGS })}
          </p>
        </CardHeader>
        <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6 pt-0">
          <div className="space-y-1.5 sm:space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Input
                  placeholder={t('createArticle.tagsPlaceholder')}
                  value={tagInput}
                  onChange={(e) => onTagInputChange(e.target.value.slice(0, TAG_MAX_LENGTH))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      onAddTag()
                    }
                  }}
                  maxLength={TAG_MAX_LENGTH}
                  className="h-9 sm:h-10 text-sm pr-12 sm:pr-16"
                />
                <div className="absolute top-1/2 right-2 -translate-y-1/2 text-[10px] sm:text-xs text-muted-foreground pointer-events-none">
                  {tagInput.length}/{TAG_MAX_LENGTH}
                </div>
              </div>
              <Button onClick={onAddTag} disabled={tags.length >= MAX_TAGS} className="h-9 sm:h-10 text-xs sm:text-sm">
                {t('createArticle.addTag')}
              </Button>
            </div>
            <p className="text-[10px] sm:text-xs text-muted-foreground">
              {t('createArticle.tagsCounter', { count: tags.length, max: MAX_TAGS }) || `${tags.length}/${MAX_TAGS} tags`}
            </p>
          </div>

          {tags.length > 0 && (
            <div className="flex flex-wrap items-start gap-1.5 sm:gap-2">
              {tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="cursor-pointer bg-primary/10 text-primary hover:bg-primary/15 transition-colors text-[10px] sm:text-xs break-words overflow-wrap-anywhere"
                  style={{ wordBreak: 'break-word', overflowWrap: 'anywhere', maxWidth: '100%' }}
                  onClick={() => onRemoveTag(tag)}
                >
                  {tag} ×
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="p-4 sm:p-6">
          <CardTitle className="text-base sm:text-lg">{t('createArticle.difficultyLevel')}</CardTitle>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t('createArticle.difficultyLevelDescription')}
          </p>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 pt-0">
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            {(['beginner', 'intermediate', 'advanced'] as const).map((level) => (
              <Button
                key={level}
                variant={difficulty === level ? 'default' : 'outline'}
                onClick={() => onDifficultyChange(level)}
                className="capitalize flex-1 h-9 sm:h-10 text-xs sm:text-sm sm:size-lg"
              >
                {t(`createArticle.difficultyOptions.${level}`)}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
