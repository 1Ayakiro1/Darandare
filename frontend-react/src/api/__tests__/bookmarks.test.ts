import { describe, it, expect, vi, beforeEach } from 'vitest'
import { toggleBookmark, getBookmarks, isBookmarked, getBookmarksCount } from '../bookmarks'

const mockUserId = 'user-uuid-1111-2222-333333333333'
const mockArticleId = 'a1b2c3d4-0000-4000-8000-000000000001'

const rpcCalls: { name: string; params: Record<string, unknown> }[] = []

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: () =>
        Promise.resolve({
          data: { user: { id: mockUserId } },
          error: null,
        }),
    },
    from: () => ({
      select: (cols?: string | { count?: string; head?: boolean }) => {
        const isCount = typeof cols === 'object' && cols?.head === true
        if (isCount) {
          return {
            eq: () => Promise.resolve({ data: null, count: 0, error: null }),
          }
        }
        return {
          eq: () => ({
            order: () => ({
              range: () => Promise.resolve({ data: [], error: null }),
            }),
            eq: () => ({
              limit: () => ({
                maybeSingle: () =>
                  Promise.resolve({ data: { id: 'b1' }, error: null }),
              }),
            }),
          }),
        }
      },
    }),
    rpc: (name: string, params: Record<string, unknown>) => {
      rpcCalls.push({ name, params })
      return Promise.resolve({
        data: [{ is_bookmarked: true }],
        error: null,
      })
    },
  },
}))

vi.mock('../articles', () => ({
  transformArticle: (raw: unknown) => ({ ...(raw as object), id: mockArticleId }),
}))

describe('bookmarks API (mocked Supabase, verify payloads)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    rpcCalls.length = 0
  })

  it('toggleBookmark calls rpc toggle_bookmark with p_article_id and p_user_id', async () => {
    const result = await toggleBookmark(mockArticleId)
    expect(result.isBookmarked).toBe(true)
    expect(rpcCalls).toHaveLength(1)
    expect(rpcCalls[0].name).toBe('toggle_bookmark')
    expect(rpcCalls[0].params).toEqual({
      p_article_id: mockArticleId,
      p_user_id: mockUserId,
    })
  })

  it('toggleBookmark throws on invalid UUID', async () => {
    await expect(toggleBookmark('not-a-uuid')).rejects.toThrow(/Invalid UUID/)
    expect(rpcCalls).toHaveLength(0)
  })

  it('getBookmarks returns empty array when mock returns empty', async () => {
    const list = await getBookmarks(0, 10)
    expect(Array.isArray(list)).toBe(true)
    expect(list).toHaveLength(0)
  })

  it('isBookmarked returns boolean from mock', async () => {
    const ok = await isBookmarked(mockArticleId)
    expect(typeof ok).toBe('boolean')
  })

  it('getBookmarksCount returns number from mock', async () => {
    const count = await getBookmarksCount()
    expect(typeof count).toBe('number')
  })
})
