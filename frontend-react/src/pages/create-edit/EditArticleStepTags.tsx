/**
 * Edit step 2: Tags and difficulty (ArticleEditorMetaFields).
 */
import { ArticleEditorMetaFields } from '@/components/article-editor/ArticleEditorMetaFields'
import type { DifficultyLevel } from '@/components/article-editor/ArticleEditorMetaFields'
import type { PublicationType } from '@/types/article'

export interface EditArticleStepTagsProps {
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
}

export function EditArticleStepTags({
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
}: EditArticleStepTagsProps) {
  return (
    <div className="animate-in fade-in-0 slide-in-from-right-4 duration-300">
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
      />
    </div>
  )
}
