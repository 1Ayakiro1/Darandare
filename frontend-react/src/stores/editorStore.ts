import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Block } from '@blocknote/core';

interface EditorState {
  title: string;
  content: Block[];
  tags: string[];
  difficulty: 'easy' | 'medium' | 'hard' | null;
  excerpt: string;
  previewUrl: string | null;

  setTitle: (title: string) => void;
  setContent: (content: Block[]) => void;
  setTags: (tags: string[]) => void;
  addTag: (tag: string) => void;
  removeTag: (tag: string) => void;
  setDifficulty: (difficulty: 'easy' | 'medium' | 'hard' | null) => void;
  setExcerpt: (excerpt: string) => void;
  setPreviewUrl: (url: string | null) => void;
  reset: () => void;
}

export const useEditorStore = create<EditorState>()(
  persist(
    (set) => ({
      title: '',
      content: [],
      tags: [],
      difficulty: null,
      excerpt: '',
      previewUrl: null,

      setTitle: (title) => set({ title }),
      setContent: (content) => set({ content }),
      setTags: (tags) => set({ tags }),
      addTag: (tag) => set((state) => ({ tags: [...state.tags, tag] })),
      removeTag: (tag) => set((state) => ({ tags: state.tags.filter((t) => t !== tag) })),
      setDifficulty: (difficulty) => set({ difficulty }),
      setExcerpt: (excerpt) => set({ excerpt }),
      setPreviewUrl: (previewUrl) => set({ previewUrl }),
      reset: () => set({
        title: '',
        content: [],
        tags: [],
        difficulty: null,
        excerpt: '',
        previewUrl: null,
      }),
    }),
    {
      name: 'new-article-draft-v3',
    }
  )
);
