/**
 * Step 0: BlockNote editor for article content + title inline.
 */
import type { Block } from '@blocknote/core'
import { BlockNoteArticleEditor } from '@/components/BlockNoteArticleEditor'
import { getWelcomeBlocks } from '@/lib/blocknoteWelcomeContent'
import { TITLE_MAX_LENGTH } from './constants'

export interface CreateArticleStepContentProps {
  blocks: Block[]
  onBlocksChange: (blocks: Block[]) => void
  title: string
  onTitleChange: (value: string) => void
  onUploadMedia: (file: File) => Promise<string>
  onMarkEdited: () => void
  getWelcomeBlocks: (t: (key: string) => string) => Block[]
  t: (key: string) => string
}

export function CreateArticleStepContent({
  blocks,
  onBlocksChange,
  title,
  onTitleChange,
  onUploadMedia,
  onMarkEdited,
  getWelcomeBlocks,
  t,
}: CreateArticleStepContentProps) {
  return (
    <div className="animate-in fade-in-0 slide-in-from-right-4 duration-300 space-y-2">
      <BlockNoteArticleEditor
        initialContent={blocks.length > 0 ? blocks : getWelcomeBlocks(t)}
        onChange={(newBlocks) => {
          onBlocksChange(newBlocks)
          onMarkEdited()
        }}
        onUploadMedia={onUploadMedia}
        className="min-h-[500px]"
        title={title}
        onTitleChange={(v) => {
          onTitleChange(v.slice(0, TITLE_MAX_LENGTH))
          onMarkEdited()
        }}
        titlePlaceholder={t('createArticle.titlePlaceholder')}
        titleMaxLength={TITLE_MAX_LENGTH}
      />
    </div>
  )
}
