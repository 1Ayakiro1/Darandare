import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ArticleStatus = 'draft' | 'pending' | 'published'
export type ArticleDifficulty = 'easy' | 'medium' | 'hard'

interface EditorState {
  title: string
  content: any
  excerpt: string
  tags: string[]
  difficulty: ArticleDifficulty
  previewUrl: string | null
  
  setTitle: (title: string) => void
  setContent: (content: any) => void
  setExcerpt: (excerpt: string) => void
  setTags: (tags: string[]) => void
  setDifficulty: (difficulty: ArticleDifficulty) => void
  setPreviewUrl: (url: string | null) => void
  reset: () => void
}

export const useEditorStore = create<EditorState>()(
  persist(
    (set) => ({
      title: '',
      content: [{ type: 'p', children: [{ text: '' }] }], // Default Plate content
      excerpt: '',
      tags: [],
      difficulty: 'medium',
      previewUrl: null,

      setTitle: (title) => set({ title }),
      setContent: (content) => set({ content }),
      setExcerpt: (excerpt) => set({ excerpt }),
      setTags: (tags) => set({ tags }),
      setDifficulty: (difficulty) => set({ difficulty }),
      setPreviewUrl: (previewUrl) => set({ previewUrl }),
      reset: () => set({
        title: '',
        content: [{ type: 'p', children: [{ text: '' }] }],
        excerpt: '',
        tags: [],
        difficulty: 'medium',
        previewUrl: null
      })
    }),
    {
      name: 'editor-storage',
    }
  )
)