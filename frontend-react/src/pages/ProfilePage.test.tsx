import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import { Routes, Route } from 'react-router'
import { render as renderApp } from '@/test/test-utils'
import ProfilePage from './ProfilePage'

function renderWithProfileRoute(initialEntries: string[]) {
  return renderApp(
    <Routes>
      <Route path=":realm/profile/:id" element={<ProfilePage />} />
      <Route path=":realm/profile" element={<ProfilePage />} />
    </Routes>,
    { initialEntries }
  )
}

vi.mock('@/api/profile', () => ({
  getProfileHeader: vi.fn(),
  getProfileArticles: vi.fn(),
  getProfilePosts: vi.fn(),
  getProfileDiscussions: vi.fn(),
  getProfileUnifiedComments: vi.fn(),
}))

vi.mock('@/api/bookmarks', () => ({
  getBookmarksCount: vi.fn().mockResolvedValue(0),
}))

vi.mock('@/api/follow', () => ({
  followUser: vi.fn(),
  unfollowUser: vi.fn(),
  checkFollowStatus: vi.fn().mockResolvedValue(null),
}))

vi.mock('@/hooks/useRealm', () => ({
  useCommunityBasePath: () => '/it',
  useRealmId: () => 'realm-uuid-123',
}))

vi.mock('@/components/app-shell/AppShellContext', () => ({
  useAppShell: () => ({
    setPageTitle: vi.fn(),
    setRightPanelContent: vi.fn(),
    setRightPanelOpen: vi.fn(),
  }),
}))

vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn().mockReturnValue({ user: null }),
}))

vi.mock('@/stores/profileDetailsStore', () => ({
  useProfileDetailsStore: () => ({ details: null }),
}))

vi.mock('@/stores/gamificationStore', () => ({
  useGamificationStore: (fn: (s: Record<string, unknown>) => unknown) =>
    fn({
      level: 1,
      xpIntoLevel: 0,
      xpForLevel: 100,
      streakDays: 0,
      achievements: [],
      recentActivity: [],
      setStatsForAchievements: vi.fn(),
    }),
}))

vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({ t: (k: string) => k, language: 'en' }),
}))

vi.mock('@/hooks/useDocumentTitle', () => ({
  useDocumentTitle: vi.fn(),
}))

vi.mock('@/hooks/useRateLimitHandler', () => ({
  useRateLimitHandler: () => () => false,
}))

vi.mock('motion/react', () => ({
  motion: { img: 'img', div: 'div' },
  useMotionValue: () => ({ set: vi.fn(), get: () => 0 }),
  useReducedMotion: () => false,
  useTransform: () => 0,
}))

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows profile not found when profile id is missing', () => {
    renderWithProfileRoute(['/it/profile'])
    expect(screen.getByText('profile.profileNotFound')).toBeInTheDocument()
  })

  it('shows profile not found when profile id is not a valid UUID', () => {
    renderWithProfileRoute(['/it/profile/not-a-uuid'])
    expect(screen.getByText('profile.profileNotFound')).toBeInTheDocument()
  })

  it('shows profile not found for invalid UUID format', () => {
    renderWithProfileRoute(['/it/profile/12345'])
    expect(screen.getByText('profile.profileNotFound')).toBeInTheDocument()
  })
})
