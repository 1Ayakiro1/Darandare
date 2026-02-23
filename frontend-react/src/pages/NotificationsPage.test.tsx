import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, fireEvent } from '@testing-library/react'
import { render } from '@/test/test-utils'
import NotificationsPage from './NotificationsPage'

const mockMarkAsRead = vi.fn()
const mockMarkAllAsRead = vi.fn()
const mockDelete = vi.fn()

let mutationCallIndex = 0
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
      if (index === 1) return { mutate: mockMarkAllAsRead, isPending: false }
      return { mutate: mockDelete, isPending: false }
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

vi.mock('@/components/ui/use-toast', () => ({
  useToast: () => ({ toast: vi.fn() }),
}))

describe('NotificationsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mutationCallIndex = 0
  })

  it('renders inbox overview and notification list', () => {
    render(<NotificationsPage />)
    expect(screen.getByText('notifications.inboxOverview')).toBeInTheDocument()
    expect(screen.getByText('notifications.messages.comment')).toBeInTheDocument()
  })

  it('mark as read button has accessible label', () => {
    render(<NotificationsPage />)
    const markReadButton = screen.getByRole('button', { name: 'notifications.markAsRead' })
    expect(markReadButton).toBeInTheDocument()
  })

  it('calls markAsRead when mark-read button is clicked', () => {
    render(<NotificationsPage />)
    const markReadButton = screen.getByRole('button', { name: 'notifications.markAsRead' })
    fireEvent.click(markReadButton)
    expect(mockMarkAsRead).toHaveBeenCalledWith('n1')
  })
})
