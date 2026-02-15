import type { BlockNoteEditor } from "@blocknote/core";
import { formatKeyboardShortcut } from "@blocknote/core";
import {
  filterSuggestionItems,
  getDefaultSlashMenuItems,
  insertOrUpdateBlockForSlashMenu,
} from "@blocknote/core/extensions";
import {
  RiCodeBlock,
  RiEmotionFill,
  RiFile2Line,
  RiFilmLine,
  RiH2,
  RiH3,
  RiH4,
  RiH5,
  RiH6,
  RiImage2Fill,
  RiListCheck3,
  RiListOrdered,
  RiListUnordered,
  RiPlayList2Fill,
  RiQuoteText,
  RiSubtractLine,
  RiTable2,
  RiText,
  RiVolumeUpFill,
} from "react-icons/ri";
import type { IconType } from "react-icons";

/** Icons for slash menu items (heading_2–6 only; no H1 in article body). */
const icons: Record<string, IconType> = {
  heading_2: RiH2,
  heading_3: RiH3,
  heading_4: RiH4,
  heading_5: RiH5,
  heading_6: RiH6,
  quote: RiQuoteText,
  toggle_list: RiPlayList2Fill,
  numbered_list: RiListOrdered,
  bullet_list: RiListUnordered,
  check_list: RiListCheck3,
  paragraph: RiText,
  table: RiTable2,
  image: RiImage2Fill,
  video: RiFilmLine,
  audio: RiVolumeUpFill,
  file: RiFile2Line,
  emoji: RiEmotionFill,
  code_block: RiCodeBlock,
  divider: RiSubtractLine,
};

export type SlashMenuItem = {
  key: string;
  onItemClick: () => void;
  title: string;
  subtext?: string;
  aliases?: readonly string[];
  group?: string;
  badge?: string;
  icon: React.ReactNode;
};

/**
 * Returns slash menu items with all heading levels from the schema (2–6).
 * Replaces default heading items so H4, H5, H6 always appear in the menu.
 */
export function getSlashMenuItemsWithAllHeadings(
  editor: BlockNoteEditor<any, any, any>
): SlashMenuItem[] {
  const defaultItems = getDefaultSlashMenuItems(editor);
  const headingKeys = ["heading", "heading_2", "heading_3", "heading_4", "heading_5", "heading_6"];
  const rest = defaultItems.filter((item) => !headingKeys.includes(item.key));

  const levels: number[] =
    (editor.schema.blockSchema.heading?.propSchema?.level?.values as number[] | undefined) ?? [
      2, 3, 4, 5, 6,
    ];

  const headingItems = levels.map((level) => {
    const key = level === 1 ? "heading" : (`heading_${level}` as const);
    const dictKey = level === 1 ? "heading" : (`heading_${level}` as const);
    const dict = editor.dictionary?.slash_menu?.[dictKey];
    return {
      onItemClick: () => {
        insertOrUpdateBlockForSlashMenu(editor, {
          type: "heading",
          props: { level },
        });
      },
      badge: formatKeyboardShortcut(`Mod-Alt-${level}`),
      key,
      title: dict?.title ?? `Heading ${level}`,
      subtext: dict?.subtext,
      aliases: dict?.aliases,
      group: dict?.group ?? "Headings",
    };
  });

  const combined = [...headingItems, ...rest];
  return combined.map((item) => {
    const Icon = icons[item.key];
    return {
      ...item,
      icon: Icon ? <Icon size={18} /> : <RiText size={18} />,
    };
  });
}

export function filterSlashMenuItems(items: SlashMenuItem[], query: string): SlashMenuItem[] {
  return filterSuggestionItems(items, query);
}
