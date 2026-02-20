import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getUserProfileMinimal, getUserProfile } from '../profile'

const mockUserId = '11111111-2222-4000-8000-333333333333'

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: () =>
        Promise.resolve({
          data: { user: { id: mockUserId } },
          error: null,
        }),
    },
    from: (table: string) => {
      if (table === 'profiles') {
        const profileRow = {
          id: mockUserId,
          username: 'testuser',
          nickname: 'Test User',
          role: 'user',
          bio: '',
          tag: null,
          avatar: null,
          cover_image: null,
          created_at: '2024-01-01T00:00:00Z',
          followers_count: 0,
          avatar_url: null,
          cover_url: null,
        }
        return {
          select: () => ({
            eq: (_key: string, _id: string) => ({
              maybeSingle: () =>
                Promise.resolve({ data: profileRow, error: null }),
            }),
          }),
        }
      }
      const empty = Promise.resolve({ data: [], error: null })
      const chain = () => ({
        not: () => ({ order: () => ({ limit: () => empty }) }),
        order: () => ({ limit: () => empty }),
        maybeSingle: () => empty,
      })
      return {
        select: () => ({
          eq: chain,
        }),
      }
    },
  },
}))

describe('profile API (mocked Supabase, verify payloads)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('getUserProfileMinimal returns profile by userId', async () => {
    const profile = await getUserProfileMinimal(mockUserId)
    expect(profile).toBeDefined()
    expect(profile?.username).toBe('testuser')
    expect(profile?.nickname).toBe('Test User')
  })

  it('getUserProfile returns UserProfile for valid userId', async () => {
    const profile = await getUserProfile(mockUserId)
    expect(profile).toBeDefined()
    expect(profile.user.username).toBe('testuser')
    expect(profile.user.uuid).toBe(mockUserId)
  })
})
