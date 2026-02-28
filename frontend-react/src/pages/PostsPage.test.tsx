import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@/test/test-utils'
import PostsPage from './PostsPage'

vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({ t: (k: string) => k, language: 'en' }),
}))

vi.mock('@/hooks/useDocumentTitle', () => ({
  useDocumentTitle: vi.fn(),
}))

vi.mock('@/hooks/useRealm', () => ({
  useCommunityBasePath: () => '/community',
  useRealmSlugOrDefault: () => 'it',
  useRealmId: () => null,
}))

vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector: (s: { user: null }) => unknown) => selector({ user: null }),
}))

vi.mock('@/hooks/useHubSubscription', () => ({
  useHubSubscription: () => ({
    subscribedHubIds: [],
    handleSubscribeToHub: vi.fn(),
  }),
}))

vi.mock('@/components/app-shell', () => ({
  useAppShell: () => ({
    setRightPanelContent: vi.fn(),
    setRightPanelOpen: vi.fn(),
    setRightActions: vi.fn(),
  }),
}))

vi.mock('@/api/blogs', () => ({
  getSubscribedBlogs: vi.fn().mockResolvedValue([]),
  getBlogIdsByHubIds: vi.fn().mockResolvedValue([]),
}))

vi.mock('@/api/posts', () => ({
  getPosts: vi.fn().mockResolvedValue({ posts: [], total: 0 }),
}))

describe('PostsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('does not render inline posts search input in feed toolbar', () => {
    render(<PostsPage />)

    // There should be no placeholder text for the old inline posts search.
    expect(screen.queryByPlaceholderText('posts.search.placeholder')).not.toBeInTheDocument()

    // And no text node with that translation key rendered.
    expect(screen.queryByText('posts.search.placeholder')).not.toBeInTheDocument()
  })
})

