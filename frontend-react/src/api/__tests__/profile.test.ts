import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getUserProfileMinimal, getUserProfile, getProfileHeader, updateProfile } from '../profile'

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
      const countOnly = Promise.resolve({ count: 0, data: null, error: null })
      const countChain = { eq: () => countOnly }
      // count chain for articles: .eq('author_id').not('published_at','is',null)[.eq('realm_id')] — result must be thenable
      const countAfterNot = Object.assign(
        { eq: () => countOnly },
        { then: countOnly.then.bind(countOnly), catch: countOnly.catch.bind(countOnly) }
      )
      const countChainWithRealm = { not: () => countAfterNot, in: () => countOnly, eq: () => countOnly }
      const thenableOrder = {
        limit: () => empty,
        then: (r: (v: any) => void, rej?: (e: any) => void) => empty.then(r, rej),
      }
      const chain: any = () => ({
        not: () => chain(),
        order: () => thenableOrder,
        eq: chain,
        in: () => countOnly,
        limit: () => empty,
        is: () => chain(),
        maybeSingle: () => empty,
      })
      return {
        select: (cols?: string, opts?: { count?: string; head?: boolean }) => {
          if (opts?.count === 'exact' && opts?.head === true) {
            return { eq: () => countChainWithRealm, in: () => countOnly }
          }
          return { eq: chain }
        },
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
    expect(typeof profile.stats.totalComments).toBe('number')
    expect(profile.stats.bookmarksCount === undefined || typeof profile.stats.bookmarksCount === 'number').toBe(true)
    expect(typeof profile.stats.postsCount).toBe('number')
    expect(typeof profile.stats.discussionsCount).toBe('number')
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

  it('getUserProfile with lists: false returns header only and empty lists', async () => {
    const profile = await getUserProfile(mockUserId, undefined, { lists: false })
    expect(profile).toBeDefined()
    expect(profile.user.username).toBe('testuser')
    expect(profile.user.uuid).toBe(mockUserId)
    expect(profile.stats).toBeDefined()
    expect(typeof profile.stats.publishedArticles).toBe('number')
    expect(typeof profile.stats.totalComments).toBe('number')
    expect(profile.stats.bookmarksCount === undefined || typeof profile.stats.bookmarksCount === 'number').toBe(true)
    expect(profile.stats.totalLikes).toBe(0)
    expect(profile.highlights).toBeDefined()
    expect(Array.isArray(profile.highlights.tags)).toBe(true)
    expect(profile.highlights.tags).toHaveLength(0)
    expect(Array.isArray(profile.articles)).toBe(true)
    expect(profile.articles).toHaveLength(0)
    expect(Array.isArray(profile.comments)).toBe(true)
    expect(profile.comments).toHaveLength(0)
    expect(Array.isArray(profile.bookmarks)).toBe(true)
    expect(profile.bookmarks).toHaveLength(0)
  })

  it('getProfileHeader returns user, stats, highlights only (no lists)', async () => {
    const header = await getProfileHeader(mockUserId)
    expect(header).toBeDefined()
    expect(header.user.username).toBe('testuser')
    expect(header.user.uuid).toBe(mockUserId)
    // Subscription flag is optional and defaults to false in this mocked setup.
    expect(typeof header.user.hasActiveSubscription === 'boolean' || header.user.hasActiveSubscription === undefined).toBe(
      true,
    )
    expect(header.stats).toBeDefined()
    expect(typeof header.stats.publishedArticles).toBe('number')
    expect(header.highlights).toBeDefined()
    expect(Array.isArray(header.highlights.tags)).toBe(true)
    expect('articles' in header).toBe(false)
    expect('comments' in header).toBe(false)
    expect('bookmarks' in header).toBe(false)
  })

  it('updateProfile throws when username exceeds 24 characters', async () => {
    await expect(
      updateProfile({ username: 'a'.repeat(25) }, mockUserId, null)
    ).rejects.toThrow('Nickname must be at most 24 characters')
  })
})
