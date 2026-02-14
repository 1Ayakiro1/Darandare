import { useMemo, useRef } from "react";
import "@blocknote/core/fonts/inter.css";
import "@blocknote/shadcn/style.css";
import { Block, BlockNoteSchema, createCodeBlockSpec, PartialBlock } from "@blocknote/core";
import { codeBlockOptions } from "@blocknote/code-block";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import { cn } from "@/lib/utils";
import { useThemeStore } from "@/stores/themeStore";
import { logger } from "@/lib/logger";

const schemaWithCodeHighlight = BlockNoteSchema.create().extend({
  blockSpecs: {
    codeBlock: createCodeBlockSpec(codeBlockOptions),
  },
});

interface BlockNoteArticleEditorProps {
  initialContent?: PartialBlock[];
  onChange?: (blocks: Block[]) => void;
  onUploadMedia?: (file: File) => Promise<string>;
  editable?: boolean;
  className?: string;
}

export function BlockNoteArticleEditor({
  initialContent,
  onChange,
  onUploadMedia,
  editable = true,
  className,
}: BlockNoteArticleEditorProps) {
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);

  // Use ref to always access the latest onUploadMedia callback
  // (useCreateBlockNote only reads config once at initialization)
  const onUploadMediaRef = useRef(onUploadMedia);
  onUploadMediaRef.current = onUploadMedia;

  // Stable upload function that always uses the latest onUploadMedia via ref
  const uploadFile = useMemo(() => {
    return async (file: File): Promise<string> => {
      if (onUploadMediaRef.current) {
        try {
          const url = await onUploadMediaRef.current(file);
          logger.debug('[BlockNoteEditor] Image uploaded:', { url: url?.substring(0, 80) });
          return url;
        } catch (error) {
          logger.error('[BlockNoteEditor] Image upload failed:', error);
          // Return local blob URL as fallback so image shows immediately
          return URL.createObjectURL(file);
        }
      }
      return URL.createObjectURL(file);
    };
  }, []); // No deps — uses ref for latest callback

  // Create the editor instance (schema includes code block syntax highlighting)
  const editor = useCreateBlockNote({
    schema: schemaWithCodeHighlight,
    initialContent: initialContent && initialContent.length > 0 ? initialContent : undefined,
    uploadFile,
  });

  // Handle content changes
  const handleOnChange = () => {
    if (onChange) {
      onChange(editor.document);
    }
  };

  return (
    <div className={cn("blocknote-editor-wrapper relative min-h-[500px]", className)}>
      <BlockNoteView
        editor={editor}
        editable={editable}
        onChange={handleOnChange}
        theme={resolvedTheme}
        formattingToolbar={true}
        linkToolbar={true}
        sideMenu={true}
        slashMenu={true}
        className="min-h-[500px] py-4 [&_.bn-editor]:bg-transparent [&_.bn-container]:bg-transparent [&_.bn-editor]:!px-0 [&_.bn-block-group]:!px-0 [&_.bn-container]:!px-0"
      />
    </div>
  );
}
