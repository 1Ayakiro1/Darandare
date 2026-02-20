import { describe, it, expect, vi, beforeEach } from 'vitest'
import { followUser, unfollowUser, getFollowers, getFollowing } from '../follow'

const mockUserId = '11111111-2222-4000-8000-333333333333'
const targetUserId = '44444444-5555-4000-8000-666666666666'

const rpcCalls: { name: string; params: Record<string, unknown> }[] = []
const rpcReturn: { data: { is_following: boolean; id: string | null }[] | null; error: null } = {
  data: [{ is_following: true, id: 'follow-record-id' }],
  error: null,
}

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
      select: () => ({
        eq: () => Promise.resolve({ data: [], error: null }),
      }),
    }),
    rpc: (name: string, params: Record<string, unknown>) => {
      rpcCalls.push({ name, params })
      return Promise.resolve(rpcReturn)
    },
  },
}))

describe('follow API (mocked Supabase, verify payloads)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    rpcCalls.length = 0
    rpcReturn.data = [{ is_following: true, id: 'follow-record-id' }]
  })

  it('followUser calls rpc toggle_follow with p_follower_id and p_following_id', async () => {
    const result = await followUser(targetUserId)
    expect(result.id).toBe('follow-record-id')
    expect(rpcCalls).toHaveLength(1)
    expect(rpcCalls[0].name).toBe('toggle_follow')
    expect(rpcCalls[0].params).toEqual({
      p_follower_id: mockUserId,
      p_following_id: targetUserId,
    })
  })

  it('unfollowUser calls rpc toggle_follow with same param order', async () => {
    rpcReturn.data = [{ is_following: false, id: null }]
    await unfollowUser(targetUserId)
    expect(rpcCalls).toHaveLength(1)
    expect(rpcCalls[0].name).toBe('toggle_follow')
    expect(rpcCalls[0].params).toEqual({
      p_follower_id: mockUserId,
      p_following_id: targetUserId,
    })
  })

  it('unfollowUser validates UUID', async () => {
    await expect(unfollowUser('invalid')).rejects.toThrow(/Invalid UUID/)
  })

  it('getFollowers returns array', async () => {
    const list = await getFollowers(targetUserId)
    expect(Array.isArray(list)).toBe(true)
  })

  it('getFollowing returns array', async () => {
    const list = await getFollowing(mockUserId)
    expect(Array.isArray(list)).toBe(true)
  })
})
