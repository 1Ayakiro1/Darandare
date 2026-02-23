import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from '../notifications'

const mockUserId = '11111111-2222-4000-8000-333333333333'
const notificationId = 'n1111111-2222-4000-8000-333333333333'

const updateCalls: unknown[] = []
const deleteCalls: { id?: string; user_id?: string }[] = []

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () =>
        Promise.resolve({
          data: { session: { user: { id: mockUserId } } },
          error: null,
        }),
    },
    from: (table: string) => {
      if (table === 'notifications') {
        return {
          select: (cols?: string, opts?: { count?: string; head?: boolean }) => {
            const isCount = opts?.head === true
            if (isCount) {
              return {
                eq: () => ({
                  eq: () =>
                    Promise.resolve({ data: null, count: 3, error: null }),
                }),
              }
            }
            return {
              eq: () => ({
                order: () => ({
                  range: () =>
                    Promise.resolve({
                      data: [
                        {
                          id: notificationId,
                          type: 'comment',
                          actor_id: mockUserId,
                          actor: { id: mockUserId, username: 'u', avatar_url: null },
                          article_id: null,
                          article: null,
                          comment_id: null,
                          comment: null,
                          is_read: false,
                          read_at: null,
                          created_at: '2024-01-01T00:00:00Z',
                          metadata: null,
                        },
                      ],
                      error: null,
                    }),
                }),
              }),
            }
          },
          update: (row: unknown) => {
            updateCalls.push(row)
            return {
              eq: () => ({
                eq: () => ({
                  select: () => ({
                    single: () =>
                      Promise.resolve({
                        data: {
                          id: notificationId,
                          is_read: true,
                          read_at: new Date().toISOString(),
                        },
                        error: null,
                      }),
                  }),
                }),
                then: (resolve: (v: unknown) => void) =>
                  resolve({ data: null, error: null }),
              }),
            }
          },
          delete: () => ({
            eq: (col: string, val: string) => {
              deleteCalls.push({ [col]: val })
              return {
                eq: (col2: string, val2: string) => {
                  deleteCalls[deleteCalls.length - 1] = {
                    ...deleteCalls[deleteCalls.length - 1],
                    [col2]: val2,
                  }
                  return Promise.resolve({ data: null, error: null })
                },
              }
            },
          }),
        }
      }
      return {}
    },
  },
}))

describe('notifications API (mocked Supabase, verify payloads)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    updateCalls.length = 0
    deleteCalls.length = 0
  })

  it('getNotifications returns array', async () => {
    const list = await getNotifications(0, 50)
    expect(Array.isArray(list)).toBe(true)
    expect(list[0]?.type).toBe('comment')
  })

  it('getUnreadCount returns number', async () => {
    const count = await getUnreadCount()
    expect(typeof count).toBe('number')
  })

  it('markAsRead sends update with is_read and read_at', async () => {
    const result = await markAsRead(notificationId)
    expect(result.isRead).toBe(true)
    expect(updateCalls).toHaveLength(1)
    const row = updateCalls[0] as Record<string, unknown>
    expect(row.is_read).toBe(true)
    expect(typeof row.read_at).toBe('string')
  })

  it('markAllAsRead sends update with is_read true', async () => {
    await markAllAsRead()
    expect(updateCalls).toHaveLength(1)
    const row = updateCalls[0] as Record<string, unknown>
    expect(row.is_read).toBe(true)
  })

  it('deleteNotification sends delete with id and user_id', async () => {
    const result = await deleteNotification(notificationId)
    expect(result).toBe(true)
    expect(deleteCalls).toHaveLength(1)
    expect(deleteCalls[0]).toMatchObject({ id: notificationId, user_id: mockUserId })
  })
})
