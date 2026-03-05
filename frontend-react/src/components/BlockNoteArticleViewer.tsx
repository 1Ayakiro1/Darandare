import { useEffect } from "react";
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

interface BlockNoteArticleViewerProps {
  blocks: Block[];
  className?: string;
}

export function BlockNoteArticleViewer({
  blocks,
  className,
}: BlockNoteArticleViewerProps) {
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);

  // Initialize editor with content. Include resolvedTheme in deps so Shiki re-highlights on theme change.
  const editor = useCreateBlockNote(
    {
      schema: schemaWithCodeHighlight,
      initialContent: blocks.length > 0 ? blocks : undefined,
    },
    [resolvedTheme]
  );

  // Sync blocks when prop changes
  useEffect(() => {
    if (editor && blocks && blocks.length > 0) {
      // Check if content is different to avoid unnecessary updates
      // JSON.stringify is a simple check, could be optimized
      const currentBlocks = editor.document;
      if (JSON.stringify(currentBlocks) !== JSON.stringify(blocks)) {
        editor.replaceBlocks(editor.document, blocks);
      }
    }
  }, [editor, blocks]);

  // В режиме просмотра «подчищаем» хвост документа: удаляем пустые параграфы в конце,
  // чтобы не оставался невидимый блок с высотой и не появлялся лишний отступ перед тегами.
  useEffect(() => {
    if (!editor) return;

    const doc = editor.document as Block[];
    if (!Array.isArray(doc) || doc.length === 0) return;

    const isParagraphEmpty = (block: any): boolean => {
      if (!block || block.type !== "paragraph") return false;
      const content = block.content;
      if (!content || content.length === 0) return true;
      // Если все inline-ноды не содержат текста
      return content.every((node: any) => {
        if (!node) return true;
        if (typeof node.text === "string") {
          return node.text.trim().length === 0;
        }
        return false;
      });
    };

    const toRemove: Block[] = [];
    for (let i = doc.length - 1; i >= 0; i--) {
      const block = doc[i] as any;
      if (isParagraphEmpty(block)) {
        toRemove.push(block);
      } else {
        break;
      }
    }

    if (toRemove.length > 0) {
      editor.removeBlocks(toRemove);
    }
  }, [editor]);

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
        className="bn-viewer [&_.bn-editor]:bg-transparent [&_.bn-container]:bg-transparent [&_.bn-block-group]:bg-transparent [&_.bn-editor]:!px-0 [&_.bn-block-group]:!px-0 [&_.bn-container]:!px-0 [&_input[type='checkbox']]:pointer-events-none [&_input[type='checkbox']]:cursor-default"
      />
    </div>
  );
}
