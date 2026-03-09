import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getCurrentUser } from '../auth'

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () => Promise.resolve({ data: { session: null }, error: null }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () => Promise.resolve({ data: null, error: null }),
        }),
      }),
    }),
  },
}))

describe('auth API (integration with mocked Supabase)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('getCurrentUser returns null when no auth user', async () => {
    const user = await getCurrentUser()
    expect(user).toBeNull()
  })
})
