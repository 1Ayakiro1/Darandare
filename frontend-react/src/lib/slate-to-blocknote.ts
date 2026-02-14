import { nanoid } from "nanoid";

// Slate Node definition
interface SlateNode {
  type?: string;
  children?: SlateNode[];
  text?: string;
  level?: number;
  url?: string;
  src?: string;
  alt?: string;
  caption?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
  [key: string]: any;
}

// BlockNote Block definition (simplified)
interface BlockNoteBlock {
  id: string;
  type: string;
  props?: Record<string, any>;
  content?: any[]; // InlineContent[]
  children?: BlockNoteBlock[];
}

/**
 * Converts Slate JSON content to BlockNote Blocks
 */
export function slateToBlockNote(slateContent: any): BlockNoteBlock[] {
  if (!slateContent) {
    return [{ id: nanoid(), type: "paragraph", content: [] }];
  }

  let nodes: SlateNode[] = [];

  // Normalize input
  if (Array.isArray(slateContent)) {
    nodes = slateContent;
  } else if (typeof slateContent === "object") {
    if (slateContent.document && Array.isArray(slateContent.document)) {
      nodes = slateContent.document;
    } else if (slateContent.children && Array.isArray(slateContent.children)) {
      nodes = slateContent.children;
    } else if (slateContent.type) {
      nodes = [slateContent];
    }
  } else if (typeof slateContent === "string") {
    try {
      const parsed = JSON.parse(slateContent);
      return slateToBlockNote(parsed);
    } catch (e) {
      console.error("Failed to parse Slate content string:", e);
      return [{ id: nanoid(), type: "paragraph", content: [{ type: "text", text: slateContent, styles: {} }] }];
    }
  }

  if (nodes.length === 0) {
    return [{ id: nanoid(), type: "paragraph", content: [] }];
  }

  const blocks: BlockNoteBlock[] = [];

  for (const node of nodes) {
    blocks.push(...convertSlateNode(node));
  }

  return blocks.length > 0 ? blocks : [{ id: nanoid(), type: "paragraph", content: [] }];
}

function convertSlateNode(node: SlateNode): BlockNoteBlock[] {
  if (!node) return [];

  // Handle text nodes at root level (wrap in paragraph)
  if (node.text !== undefined && !node.type) {
    return [{
      id: nanoid(),
      type: "paragraph",
      content: convertInlineContent([node]),
    }];
  }

  const type = node.type || "paragraph";
  let children = node.children || [];

  // Handle markers in children (anchors, etc.)
  // We extract blockId from children if present
  let blockId = nanoid();
  // TODO: Extract [ANCHOR:id] from children text if possible and use it as blockId?
  // BlockNote IDs must be UUIDs (usually). Slate anchors might be arbitrary strings.
  // So we might need to map them or ignore for now. 
  // Let's stick to generating new IDs for BlockNote blocks to ensure valid UUIDs.

  switch (type) {
    case "heading": {
      // Level 1-3 supported
      const level = Math.min(Math.max(node.level || 1, 1), 3);
      return [{
        id: blockId,
        type: "heading",
        props: { level },
        content: convertInlineContent(children),
      }];
    }

    case "paragraph":
      return [{
        id: blockId,
        type: "paragraph",
        content: convertInlineContent(children),
      }];

    case "unordered-list":
    case "bulleted-list":
      // Flatten children: direct children should be list-items
      // If we encounter nested lists inside list-items, they become children of the list-item block
      return children.flatMap(child => convertSlateNode(child));

    case "ordered-list":
    case "numbered-list":
      return children.flatMap(child => {
        const blocks = convertSlateNode(child);
        // Force them to be numberedListItem
        return blocks.map(b => ({ ...b, type: "numberedListItem" }));
      });

    case "list-item":
      // Check if there are nested lists in children
      const contentNodes = children.filter(c => !isListType(c.type));
      const nestedListNodes = children.filter(c => isListType(c.type));
      
      const block: BlockNoteBlock = {
        id: blockId,
        type: "bulletListItem", // Default, overridden if parent is ordered
        content: convertInlineContent(contentNodes),
        children: nestedListNodes.flatMap(c => convertSlateNode(c))
      };
      return [block];

    case "code-block":
    case "code_block": 
    case "code": {
       const textContent = children.map(c => c.text || "").join("");
       const language = node.language || node.lang || "typescript"; 
       return [{
         id: blockId,
         type: "codeBlock",
         props: { language },
         content: [{ type: "text", text: textContent, styles: {} }],
       }];
    }

    case "image": 
    case "img": {
      const url = node.url || node.src;
      if (!url) return [];
      return [{
        id: blockId,
        type: "image",
        props: {
          url: url,
          caption: node.caption || node.alt || "",
        },
      }];
    }

    case "blockquote":
      return [{
        id: blockId,
        type: "paragraph", // Fallback to paragraph for now
        content: convertInlineContent(children),
      }];

    case "divider":
    case "horizontal-rule":
    case "hr":
      return [{
        id: blockId,
        type: "paragraph",
        content: [{ type: "text", text: "---", styles: {} }],
      }];

    case "link":
       // Block link? treat as paragraph with link inside
       return [{
         id: blockId,
         type: "paragraph",
         content: convertInlineContent([node]),
       }];

    default:
      return [{
        id: blockId,
        type: "paragraph",
        content: convertInlineContent(children),
      }];
  }
}

function isListType(type?: string) {
  return type === "unordered-list" || type === "bulleted-list" || type === "ordered-list" || type === "numbered-list";
}

function convertInlineContent(nodes: SlateNode[]): any[] {
  const inlineContent: any[] = [];

  for (const node of nodes) {
    if (node.text !== undefined) {
      let text = node.text;
      
      // Strip markers like [ANCHOR:...] [LINK:...] [CALLOUT:...]
      // We rely on simple stripping for display.
      text = text.replace(/\u200B\u200B\u200B\[(?:ANCHOR|LINK|CALLOUT|LANGUAGE):[^\]]+\]\u200B\u200B\u200B/g, "");
      
      if (!text) continue;

      const styles: Record<string, any> = {};
      if (node.bold) styles.bold = true;
      if (node.italic) styles.italic = true;
      if (node.underline) styles.underline = true;
      if (node.strikethrough) styles.strike = true;
      if (node.code) styles.code = true;
      if (node.color) styles.textColor = node.color;
      if (node.backgroundColor) styles.backgroundColor = node.backgroundColor;

      inlineContent.push({
        type: "text",
        text: text,
        styles,
      });
    } else if (node.type === "link" || node.type === "a") {
      const url = node.url || node.href || "#";
      const linkChildren = convertInlineContent(node.children || []);
      // Flatten children text and styles if possible, but for link content in BlockNote it must be StyledText[]
      // Simplification: we take the text content and apply styles from the first child if any, or just plain text
      const linkText = linkChildren.map(c => c.text).join("");
      const linkStyles = linkChildren.length > 0 && linkChildren[0].styles ? linkChildren[0].styles : {};

      inlineContent.push({
        type: "link",
        href: url,
        content: [{
          type: "text",
          text: linkText || url,
          styles: linkStyles
        }]
      });
    } else if (node.children) {
      inlineContent.push(...convertInlineContent(node.children));
    }
  }

  return inlineContent;
}
