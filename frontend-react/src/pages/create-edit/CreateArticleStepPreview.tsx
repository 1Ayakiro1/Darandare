/**
 * Step 2: Tags, difficulty, and guidelines agreement.
 */
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Link } from 'react-router'
import { ArticleEditorMetaFields } from '@/components/article-editor/ArticleEditorMetaFields'
import type { DifficultyLevel } from '@/components/article-editor/ArticleEditorMetaFields'
import type { PublicationType } from '@/types/article'

export interface CreateArticleStepPreviewProps {
  tags: string[]
  tagInput: string
  onTagInputChange: (value: string) => void
  onAddTag: () => void
  onRemoveTag: (tag: string) => void
  difficulty: DifficultyLevel
  onDifficultyChange: (level: DifficultyLevel) => void
  publicationType?: PublicationType
  onPublicationTypeChange?: (value: PublicationType) => void
  selectedHubIds?: string[]
  onHubIdsChange?: (ids: string[]) => void
  agreedToTerms: boolean
  onAgreedToTermsChange: (value: boolean) => void
  t: (key: string) => string
}

export function CreateArticleStepPreview({
  tags,
  tagInput,
  onTagInputChange,
  onAddTag,
  onRemoveTag,
  difficulty,
  onDifficultyChange,
  publicationType = 'article',
  onPublicationTypeChange,
  selectedHubIds = [],
  onHubIdsChange,
  agreedToTerms,
  onAgreedToTermsChange,
  t,
}: CreateArticleStepPreviewProps) {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 sm:space-y-8 animate-in fade-in-0 slide-in-from-right-4 duration-300">
      <ArticleEditorMetaFields
        tags={tags}
        tagInput={tagInput}
        onTagInputChange={onTagInputChange}
        onAddTag={onAddTag}
        onRemoveTag={onRemoveTag}
        difficulty={difficulty}
        onDifficultyChange={onDifficultyChange}
        publicationType={publicationType}
        onPublicationTypeChange={onPublicationTypeChange}
        selectedHubIds={selectedHubIds}
        onHubIdsChange={onHubIdsChange}
        showLabels
      />
      <div className="space-y-2">
        <Label className="text-sm font-semibold">{t('createArticle.guidelinesTitle')}</Label>
        <div className="rounded-[var(--radius-md)] border border-border/60 bg-muted/20 p-4 space-y-2">
          <div className="flex items-start gap-2">
            <Checkbox
              id="agree-terms"
              checked={agreedToTerms}
              onCheckedChange={(c) => onAgreedToTermsChange(c === true)}
              className="mt-0.5 shrink-0"
            />
            <Label htmlFor="agree-terms" className="text-xs sm:text-sm cursor-pointer leading-tight flex-1">
              {t('createArticle.agreeToGuidelines')}{' '}
              <Link to="/rules" className="text-primary underline underline-offset-2">
                {t('createArticle.goToRules')}
              </Link>
            </Label>
          </div>
        </div>
      </div>
    </div>
  )
}
