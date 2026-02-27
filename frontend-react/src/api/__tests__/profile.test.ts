import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getUserProfileMinimal, getUserProfile } from '../profile'

const mockUserId = '11111111-2222-4000-8000-333333333333'

const mockRealmId = 'aaaaaaaa-bbbb-4000-8000-000000000001'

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
      if (table === 'realm_profiles') {
        const realmProfileRow = {
          user_id: mockUserId,
          realm_id: mockRealmId,
          username: 'realmuser',
          nickname: 'Realm User',
          tag: 'realmtag',
          bio: null,
          avatar: null,
          cover_image: null,
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        }
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                neq: () => ({
                  maybeSingle: () => Promise.resolve({ data: null, error: null }),
                }),
                maybeSingle: () =>
                  Promise.resolve({ data: realmProfileRow, error: null }),
              }),
            }),
          }),
          upsert: () => Promise.resolve({ data: null, error: null }),
        }
      }
      const empty = Promise.resolve({ data: [], error: null })
      const thenableOrder = {
        limit: () => empty,
        then: (r: (v: any) => void, rej?: (e: any) => void) => empty.then(r, rej),
      }
      const chain: any = () => ({
        not: () => chain(),
        order: () => thenableOrder,
        eq: chain,
        limit: () => empty,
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

  it('getUserProfileMinimal with realmId returns realm_profiles data when present', async () => {
    const profile = await getUserProfileMinimal(mockUserId, mockRealmId)
    expect(profile).toBeDefined()
    expect(profile?.username).toBe('realmuser')
    expect(profile?.nickname).toBe('Realm User')
    expect(profile?.id).toBe(mockUserId)
  })

  it('getUserProfile with realmId returns realm profile when realm_profiles row exists', async () => {
    const profile = await getUserProfile(mockUserId, mockRealmId)
    expect(profile).toBeDefined()
    expect(profile.user.username).toBe('realmuser')
    expect(profile.user.uuid).toBe(mockUserId)
  })
})
