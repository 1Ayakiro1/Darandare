/**
 * Edit step 1: BlockNote editor (content only, no title).
 */
import type { Block } from '@blocknote/core'
import { BlockNoteArticleEditor } from '@/components/BlockNoteArticleEditor'
import { getPlainTextFromBlocks } from './utils'
import { CONTENT_MAX_LENGTH } from './constants'
import { cn } from '@/lib/utils'

export interface EditArticleStepContentProps {
  blocks: Block[]
  onBlocksChange: (blocks: Block[]) => void
  onUploadMedia: (file: File) => Promise<string>
  onMarkEdited?: () => void
}

export function EditArticleStepContent({
  blocks,
  onBlocksChange,
  onUploadMedia,
  onMarkEdited,
}: EditArticleStepContentProps) {
  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in-0 slide-in-from-right-4 duration-300">
      <BlockNoteArticleEditor
        initialContent={blocks}
        onChange={(newBlocks) => {
          onBlocksChange(newBlocks)
          onMarkEdited?.()
        }}
        onUploadMedia={onUploadMedia}
        className="min-h-[500px]"
      />
      <p
        className={cn(
          'text-xs tabular-nums text-right',
          getPlainTextFromBlocks(blocks).length > CONTENT_MAX_LENGTH ? 'text-destructive' : 'text-muted-foreground'
        )}
        aria-live="polite"
      >
        {getPlainTextFromBlocks(blocks).length.toLocaleString()} / {CONTENT_MAX_LENGTH.toLocaleString()}
      </p>
    </div>
  )
}
