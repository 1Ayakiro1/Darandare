'use client';

import React, { useMemo } from 'react';
import { Plate } from 'platejs/react';
import { Editor, EditorContainer } from '@/components/ui/editor';
import { useEditorStore } from '@/stores/editorStore';
import { MarkToolbarButton } from '@/components/ui/mark-toolbar-button';
import { 
  Bold, Italic, Underline, Strikethrough, Code, Quote 
} from 'lucide-react';

import { 
  createParagraphPlugin,
  createHeadingPlugin,
  createBlockquotePlugin,
  createCodeBlockPlugin,
  createHorizontalRulePlugin,
  createBoldPlugin,
  createItalicPlugin,
  createUnderlinePlugin,
  createStrikethroughPlugin,
  createCodePlugin
} from '@platejs/basic-nodes';

import { ParagraphElement } from '@/components/ui/paragraph-node';
import { HeadingElement } from '@/components/ui/heading-node';
import { BlockquoteElement } from '@/components/ui/blockquote-node';
import { CodeBlockElement } from '@/components/ui/code-node';
import { HrElement } from '@/components/ui/hr-node';
import { KbdElement } from '@/components/ui/kbd-node';

export function PlateEditor() {
  const { content, setContent } = useEditorStore();

  const plugins = useMemo(() => [
    createParagraphPlugin({
      render: { node: ParagraphElement }
    }),
    createHeadingPlugin({
      render: { node: HeadingElement }
    }),
    createBlockquotePlugin({
      render: { node: BlockquoteElement }
    }),
    createCodeBlockPlugin({
      render: { node: CodeBlockElement }
    }),
    createHorizontalRulePlugin({
      render: { node: HrElement }
    }),
    createBoldPlugin(),
    createItalicPlugin(),
    createUnderlinePlugin(),
    createStrikethroughPlugin(),
    createCodePlugin(),
  ], []);

  return (
    <Plate
      plugins={plugins}
      initialValue={content}
      onChange={setContent}
    >
      <EditorContainer>
        <div className="border-b border-border p-2 sticky top-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10 flex gap-1 flex-wrap items-center">
           <MarkToolbarButton nodeType="bold" tooltip="Bold (Cmd+B)">
             <Bold className="h-4 w-4" />
           </MarkToolbarButton>
           <MarkToolbarButton nodeType="italic" tooltip="Italic (Cmd+I)">
             <Italic className="h-4 w-4" />
           </MarkToolbarButton>
           <MarkToolbarButton nodeType="underline" tooltip="Underline (Cmd+U)">
             <Underline className="h-4 w-4" />
           </MarkToolbarButton>
           <MarkToolbarButton nodeType="strikethrough" tooltip="Strikethrough (Cmd+Shift+X)">
             <Strikethrough className="h-4 w-4" />
           </MarkToolbarButton>
           <div className="w-px h-6 bg-border mx-1" />
           <MarkToolbarButton nodeType="code" tooltip="Code (Cmd+E)">
             <Code className="h-4 w-4" />
           </MarkToolbarButton>
           <MarkToolbarButton nodeType="blockquote" tooltip="Quote">
             <Quote className="h-4 w-4" />
           </MarkToolbarButton>
        </div>
        <Editor 
            placeholder="Start writing..." 
            className="min-h-[500px] p-6 focus-visible:ring-0" 
        />
      </EditorContainer>
    </Plate>
  );
}
