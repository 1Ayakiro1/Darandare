import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, fireEvent } from '@testing-library/react'
import { render } from '@/test/test-utils'
import NotificationsPage from './NotificationsPage'

const mockMarkAsRead = vi.fn()
const mockMarkAllAsRead = vi.fn()
const mockNavigate = vi.fn()

let mutationCallIndex = 0

vi.mock('react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router')>()
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})
vi.mock('@tanstack/react-query', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-query')>()
  return {
    ...actual,
    useQuery: (opts: { queryKey: unknown[] }) => {
      const key = opts.queryKey as unknown[]
      if (key[1] === 'unreadCount') {
        return { data: 1, isLoading: false }
      }
      return {
        data: [
          {
            id: 'n1',
            type: 'comment',
            actor: { id: 'u1', username: 'alice' },
            article: { id: 'a1', title: 'Article' },
            comment: { id: 'c1', text: 'Hello' },
            isRead: false,
            createdAt: new Date().toISOString(),
          },
        ],
        isLoading: false,
      }
    },
    useMutation: () => {
      const index = mutationCallIndex++
      if (index === 0) return { mutate: mockMarkAsRead, isPending: false }
      return { mutate: mockMarkAllAsRead, isPending: false }
    },
  }
})

vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({ t: (k: string) => k, language: 'en' }),
}))

vi.mock('@/hooks/useMediaQuery', () => ({
  useMediaQuery: () => false,
}))

vi.mock('@/hooks/usePullToRefresh', () => ({
  usePullToRefresh: () => ({ pullDistance: 0, isRefreshing: false }),
}))

vi.mock('@/hooks/useRateLimitHandler', () => ({
  useRateLimitHandler: () => () => false,
}))

vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector: (s: { isAuthenticated: boolean }) => boolean) =>
    selector({ isAuthenticated: true }),
}))

vi.mock('sonner', () => ({ toast: vi.fn() }))

describe('NotificationsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mutationCallIndex = 0
  })

  it('renders notification list', () => {
    render(<NotificationsPage />)
    expect(screen.getByText('notifications.messages.comment')).toBeInTheDocument()
  })

  it('marks notification as read and navigates when card is clicked', () => {
    render(<NotificationsPage />)
    const cardButton = screen.getByRole('button', { name: /notifications.messages.comment/ })
    fireEvent.click(cardButton)
    expect(mockMarkAsRead).toHaveBeenCalledWith('n1')
    expect(mockNavigate).toHaveBeenCalled()
  })

  it('calls markAllAsRead on unmount when there are unread notifications', () => {
    const { unmount } = render(<NotificationsPage />)
    unmount()
    expect(mockMarkAllAsRead).toHaveBeenCalled()
  })
})
