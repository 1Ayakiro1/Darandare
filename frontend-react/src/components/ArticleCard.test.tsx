import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ArticleCard } from './ArticleCard'
import type { Article } from '@/types/article'
import { createTestQueryClient, AllThemesProvider } from '@/test/test-utils'
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'

vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector: (s: { user: null }) => null) => selector({ user: null }),
}))

vi.mock('@tanstack/react-query', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-query')>()
  return {
    ...actual,
    useQueryClient: () => ({
      invalidateQueries: vi.fn(),
    }),
  }
})

vi.mock('@/api/articles', () => ({
  reactToArticle: vi.fn().mockResolvedValue(undefined),
}))

const minimalArticle: Article = {
  id: 'art-1',
  title: 'Test Article',
  content: '<p>Content</p>',
  author: {
    id: 'user-1',
    username: 'author1',
    nickname: 'Author One',
  },
  tags: ['react', 'testing'],
  createdAt: new Date().toISOString(),
  status: 'published',
  hubs: [],
}

function renderArticleCard(article: Article = minimalArticle, props = {}) {
  const queryClient = createTestQueryClient()
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <ArticleCard article={article} {...props} />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('ArticleCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders article title', () => {
    renderArticleCard()
    expect(screen.getByText('Test Article')).toBeInTheDocument()
  })

  it('renders author name', () => {
    renderArticleCard()
    expect(screen.getByText(/author1|Author One/)).toBeInTheDocument()
  })

  it('renders tags', () => {
    renderArticleCard()
    expect(screen.getByText('react')).toBeInTheDocument()
    expect(screen.getByText('testing')).toBeInTheDocument()
  })
})
