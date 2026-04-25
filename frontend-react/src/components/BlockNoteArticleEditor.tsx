import { FC, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { EDITOR_MOBILE_BREAKPOINT } from "@/lib/constants";
import "@blocknote/shadcn/style.css";
import { Block, BlockNoteSchema, createCodeBlockSpec, createHeadingBlockSpec, PartialBlock } from "@blocknote/core";
import { en, ru } from "@blocknote/core/locales";
import { codeBlockOptions } from "@blocknote/code-block";
import { useCreateBlockNote, SideMenuController, SideMenu, DragHandleButton, SuggestionMenuController, FormattingToolbarController, FormattingToolbar, getFormattingToolbarItems } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import { cn } from "@/lib/utils";
import { useThemeStore } from "@/stores/themeStore";
import { useBlocknoteEditorSettingsStore } from "@/stores/blocknoteEditorSettingsStore";
import { logger } from "@/lib/logger";
import { useTranslation } from "@/hooks/useTranslation";
import {
  filterSlashMenuItems,
  getSlashMenuItemsWithAllHeadings,
} from "@/components/editor/slashMenuWithAllHeadings";
import { AnchorBlockTypeSelect } from "@/components/editor/AnchorBlockTypeSelect";

// Кастомная панель форматирования: использует AnchorBlockTypeSelect,
// который применяет изменение типа только к якорному блоку, а не ко всем выделенным.
const CustomFormattingToolbar: FC = () => {
  const items = getFormattingToolbarItems([]).filter(
    (el) => el.key !== "blockTypeSelect" && el.key !== "nestBlockButton" && el.key !== "unnestBlockButton"
  );
  return (
    <FormattingToolbar>
      <AnchorBlockTypeSelect />
      {items}
    </FormattingToolbar>
  );
};

// В теле статьи запрещён Заголовок 1 уровня (H1 — только у заголовка страницы); доступны H2–H6
const schemaWithCodeHighlight = BlockNoteSchema.create().extend({
  blockSpecs: {
    codeBlock: createCodeBlockSpec(codeBlockOptions),
    heading: createHeadingBlockSpec({ levels: [2, 3, 4, 5, 6], defaultLevel: 2 }),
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
  /** Max length for title (enforced by parent); if set, shows counter next to title */
  titleMaxLength?: number;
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
  titleMaxLength,
}: BlockNoteArticleEditorProps) {
  const isMobile = useMediaQuery(EDITOR_MOBILE_BREAKPOINT);
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);
  const spellcheck = useBlocknoteEditorSettingsStore((s) => s.spellcheck);
  const formattingToolbar = useBlocknoteEditorSettingsStore((s) => s.formattingToolbar);
  const linkToolbar = useBlocknoteEditorSettingsStore((s) => s.linkToolbar);
  const sideMenuFromStore = useBlocknoteEditorSettingsStore((s) => s.sideMenu);
  const { language, t } = useTranslation();
  const [isTitleFocused, setIsTitleFocused] = useState(false);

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

  // Create the editor instance (schema includes code block syntax highlighting).
  // resolvedTheme in deps: editor (and Shiki) recreated on theme change. spellcheck in deps: domAttributes.editor.spellcheck
  // is read at creation time only, so we recreate the editor when the user toggles spell check in settings.
  const editor = useCreateBlockNote(
    {
      schema: schemaWithCodeHighlight,
      initialContent: initialContent && initialContent.length > 0 ? initialContent : undefined,
      uploadFile,
      dictionary,
      domAttributes: { editor: { spellcheck: spellcheck ? "true" : "false" } },
    },
    [dictionary, resolvedTheme, spellcheck]
  );

  // Handle content changes
  const handleOnChange = () => {
    if (onChange) {
      onChange(editor.document);
    }
  };

  // Workaround: blocks sometimes become invisible after drag & drop until the user clicks inside.
  // Setting cursor position on the moved block forces a re-render that restores visibility.
  // See: BlockNote PR #2128 (Firefox invisible caret), #1413 (selection on drop).
  useEffect(() => {
    if (typeof editor.onChange !== "function") return;
    const cleanup = editor.onChange((_, { getChanges }) => {
      const changes = getChanges();
      const dropMove = changes.find(
        (c) => c.type === "move" && c.source?.type === "drop"
      );
      if (dropMove && "block" in dropMove) {
        requestAnimationFrame(() => {
          try {
            editor.setTextCursorPosition(dropMove.block.id, "start");
          } catch {
            // Block may not exist if change was reverted
          }
        });
      }
    });
    return cleanup;
  }, [editor]);

  // Slash menu with all heading levels (2–6)
  const slashMenuGetItems = useCallback(
    async (query: string) => {
      const items = getSlashMenuItemsWithAllHeadings(editor);
      return Promise.resolve(filterSlashMenuItems(items, query));
    },
    [editor]
  );

  return (
    <div
      className={cn("blocknote-editor-wrapper relative min-h-[500px]", className)}
      style={{ fontFamily: 'var(--bn-font-family, "Inter", system-ui, -apple-system, BlinkMacSystemFont, sans-serif)' } as React.CSSProperties}
      role="region"
      aria-label={t("editor.articleContentRegionLabel")}
    >
      {onTitleChange != null && (
        <div className="relative">
          <input
            type="text"
            value={title ?? ""}
            onChange={(e) => onTitleChange(e.target.value.slice(0, titleMaxLength ?? 99999))}
            onFocus={() => setIsTitleFocused(true)}
            onBlur={() => setIsTitleFocused(false)}
            placeholder={titlePlaceholder}
            aria-label="Article title"
            maxLength={titleMaxLength}
            className={cn(
              "w-full bg-transparent border-0 outline-none py-1 -mb-1 text-4xl font-bold tracking-tight text-foreground placeholder:text-muted-foreground/60 focus:ring-0 focus-visible:ring-0 leading-tight",
              titleMaxLength != null && isTitleFocused && "pr-14"
            )}
            style={{ caretColor: "hsl(var(--primary))" }}
          />
          {titleMaxLength != null && isTitleFocused && (
            <span className="absolute bottom-1 right-0 text-xs text-muted-foreground tabular-nums pointer-events-none">
              {(title ?? "").length}/{titleMaxLength}
            </span>
          )}
        </div>
      )}
      <BlockNoteView
        key={resolvedTheme}
        editor={editor}
        editable={editable}
        onChange={handleOnChange}
        theme={resolvedTheme}
        formattingToolbar={false}
        linkToolbar={linkToolbar}
        sideMenu={false}
        slashMenu={false}
        className="bn-editor-container min-h-[500px] py-4 w-full [&_.bn-editor]:bg-transparent [&_.bn-container]:bg-transparent [&_.bn-editor]:!px-0 [&_.bn-block-group]:!px-0 [&_.bn-container]:!px-0 [&_.bn-inline-content::before]:not-italic"
      >
        {formattingToolbar && (
          <FormattingToolbarController
            formattingToolbar={CustomFormattingToolbar}
          />
        )}
        <SuggestionMenuController triggerCharacter="/" getItems={slashMenuGetItems} />
        {!isMobile && sideMenuFromStore && (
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
