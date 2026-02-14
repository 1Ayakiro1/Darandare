import { useMemo, useRef } from "react";
import "@blocknote/core/fonts/inter.css";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import "@blocknote/shadcn/style.css";
import { Block, BlockNoteSchema, createCodeBlockSpec, PartialBlock } from "@blocknote/core";
import { en, ru } from "@blocknote/core/locales";
import { codeBlockOptions } from "@blocknote/code-block";
import { useCreateBlockNote, SideMenuController, SideMenu, DragHandleButton } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import { cn } from "@/lib/utils";
import { useThemeStore } from "@/stores/themeStore";
import { logger } from "@/lib/logger";
import { useTranslation } from "@/hooks/useTranslation";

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
  /** Notion-style title above the editor; integrates visually with blocks */
  title?: string;
  onTitleChange?: (value: string) => void;
  titlePlaceholder?: string;
}

export function BlockNoteArticleEditor({
  initialContent,
  onChange,
  onUploadMedia,
  editable = true,
  className,
  title,
  onTitleChange,
  titlePlaceholder = "Untitled",
}: BlockNoteArticleEditorProps) {
  const isMobile = useMediaQuery("(max-width: 639px)");
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);
  const { language } = useTranslation();

  const dictionary = useMemo(
    () => (language === "ru" ? ru : en),
    [language]
  );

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
  const editor = useCreateBlockNote(
    {
      schema: schemaWithCodeHighlight,
      initialContent: initialContent && initialContent.length > 0 ? initialContent : undefined,
      uploadFile,
      dictionary,
    },
    [dictionary]
  );

  // Handle content changes
  const handleOnChange = () => {
    if (onChange) {
      onChange(editor.document);
    }
  };

  return (
    <div
      className={cn("blocknote-editor-wrapper relative min-h-[500px]", className)}
      style={{ fontFamily: 'var(--bn-font-family, "Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif)' } as React.CSSProperties}
    >
      {onTitleChange != null && (
        <input
          type="text"
          value={title ?? ""}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder={titlePlaceholder}
          aria-label="Article title"
          className="w-full bg-transparent border-0 outline-none py-1 -mb-1 text-[1.75rem] font-semibold text-foreground placeholder:text-muted-foreground/60 focus:ring-0 focus-visible:ring-0 leading-tight"
          style={{ caretColor: "hsl(var(--primary))" }}
        />
      )}
      <BlockNoteView
        editor={editor}
        editable={editable}
        onChange={handleOnChange}
        theme={resolvedTheme}
        formattingToolbar={true}
        linkToolbar={true}
        sideMenu={false}
        slashMenu={true}
        className="min-h-[500px] py-4 [&_.bn-editor]:bg-transparent [&_.bn-container]:bg-transparent [&_.bn-editor]:!px-0 [&_.bn-block-group]:!px-0 [&_.bn-container]:!px-0 [&_.bn-inline-content::before]:not-italic"
      >
        {!isMobile && (
          <SideMenuController
            sideMenu={(props) => (
              <SideMenu {...props}>
                <DragHandleButton {...props} />
              </SideMenu>
            )}
          />
        )}
      </BlockNoteView>
    </div>
  );
}
