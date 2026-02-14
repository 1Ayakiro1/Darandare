import { useEffect } from "react";
import { Block, BlockNoteSchema, createCodeBlockSpec } from "@blocknote/core";
import { codeBlockOptions } from "@blocknote/code-block";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import "@blocknote/core/fonts/inter.css";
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

  // Initialize editor with content
  // Note: we don't pass initialContent here because we want to update it when blocks prop changes
  // But useCreateBlockNote handles initial setup better.
  // We'll use useEffect to sync blocks.
  const editor = useCreateBlockNote({
    schema: schemaWithCodeHighlight,
    initialContent: blocks.length > 0 ? blocks : undefined,
  });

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
    <div className={cn("blocknote-viewer prose dark:prose-invert max-w-none", className)}>
      <BlockNoteView
        editor={editor}
        editable={false}
        theme={resolvedTheme}
        className="bn-viewer [&_.bn-editor]:bg-transparent [&_.bn-container]:bg-transparent [&_.bn-block-group]:bg-transparent [&_.bn-editor]:!px-0 [&_.bn-block-group]:!px-0 [&_.bn-container]:!px-0 [&_input[type='checkbox']]:pointer-events-none [&_input[type='checkbox']]:cursor-default"
      />
    </div>
  );
}
