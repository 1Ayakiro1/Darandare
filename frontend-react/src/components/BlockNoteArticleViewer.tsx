import { useEffect, useMemo } from "react";
import { Block, BlockNoteSchema, createCodeBlockSpec } from "@blocknote/core";
import { codeBlockOptions } from "@blocknote/code-block";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import "@blocknote/shadcn/style.css";
import { cn } from "@/lib/utils";
import { useThemeStore } from "@/stores/themeStore";

const schemaWithCodeHighlight = BlockNoteSchema.create().extend({
  blockSpecs: {
    codeBlock: createCodeBlockSpec(codeBlockOptions),
  },
});

/** Returns true if block is a paragraph with no text content. */
function isParagraphEmpty(block: Block | undefined): boolean {
  if (!block || block.type !== "paragraph") return false;
  const content = (block as any).content;
  if (!content || content.length === 0) return true;
  return content.every((node: any) => {
    if (!node) return true;
    if (typeof node.text === "string") return node.text.trim().length === 0;
    return false;
  });
}

/**
 * Removes trailing empty paragraph blocks for display. Avoids rendering
 * invisible blocks at the end of articles (no DOM/effect ordering issues).
 */
function stripTrailingEmptyParagraphBlocks(blocks: Block[]): Block[] {
  if (!Array.isArray(blocks) || blocks.length === 0) return blocks;
  let end = blocks.length;
  for (let i = blocks.length - 1; i >= 0; i--) {
    if (!isParagraphEmpty(blocks[i])) break;
    end = i;
  }
  if (end === blocks.length) return blocks;
  return blocks.slice(0, end);
}

interface BlockNoteArticleViewerProps {
  blocks: Block[];
  className?: string;
}

export function BlockNoteArticleViewer({
  blocks,
  className,
}: BlockNoteArticleViewerProps) {
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);

  // Normalize once at input: no trailing empty paragraphs in the document.
  const displayBlocks = useMemo(
    () => stripTrailingEmptyParagraphBlocks(blocks),
    [blocks]
  );

  const editor = useCreateBlockNote(
    {
      schema: schemaWithCodeHighlight,
      initialContent: displayBlocks.length > 0 ? displayBlocks : undefined,
    },
    [resolvedTheme]
  );

  // Sync when normalized blocks change (same source of truth as initialContent).
  useEffect(() => {
    if (!editor || !displayBlocks.length) return;
    const current = editor.document;
    if (JSON.stringify(current) !== JSON.stringify(displayBlocks)) {
      editor.replaceBlocks(editor.document, displayBlocks);
    }
  }, [editor, displayBlocks]);

  // Handle anchor links
  useEffect(() => {
    const handleAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const link = target.closest('a[href^="#"]');
      
      if (link) {
        e.preventDefault();
        const href = link.getAttribute('href');
        if (!href) return;
        
        const id = href.substring(1);
        const element = document.getElementById(id) || document.querySelector(`[data-id="${id}"]`);
        
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          // Highlight effect
          element.classList.add('highlight-block');
          setTimeout(() => element.classList.remove('highlight-block'), 2000);
        }
      }
    };

    document.addEventListener('click', handleAnchorClick);
    return () => document.removeEventListener('click', handleAnchorClick);
  }, []);

  return (
    <div
      className={cn(
        // Нормализуем типографику BlockNote в режиме просмотра:
        // - базовая типографика `prose`
        // - аккуратные отступы параграфов
        // - скрываем полностью пустые параграфы, чтобы не было «пустой» строки в конце
        "blocknote-viewer prose dark:prose-invert max-w-none",
        "[&_p.bn-inline-content]:mt-0",
        "[&_p.bn-inline-content]:mb-2",
        "[&_p.bn-inline-content:empty]:hidden",
        className
      )}
    >
      <BlockNoteView
        key={resolvedTheme}
        editor={editor}
        editable={false}
        theme={resolvedTheme}
        className="bn-viewer [&_.bn-editor]:bg-transparent [&_.bn-container]:bg-transparent [&_.bn-block-group]:bg-transparent [&_.bn-editor]:!px-0 [&_.bn-block-group]:!px-0 [&_.bn-container]:!px-0 [&_.bn-container]:!max-w-none [&_.bn-container]:!w-full [&_.bn-editor]:!max-w-none [&_.tiptap]:!max-w-none [&_.bn-block-group]:!max-w-none [&_.bn-editor]:!w-full [&_.tiptap]:!w-full [&_.bn-block-group]:!w-full [&_input[type='checkbox']]:pointer-events-none [&_input[type='checkbox']]:cursor-default"
      />
    </div>
  );
}
