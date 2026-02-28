import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getNotificationPreferences,
  updateNotificationPreferences,
} from '../notifications'

const mockUserId = '11111111-2222-4000-8000-333333333333'
const notificationId = 'n1111111-2222-4000-8000-333333333333'

const updateCalls: unknown[] = []
const deleteCalls: { id?: string; user_id?: string }[] = []
let preferencesSelectReturnsNull = true
const upsertCalls: unknown[] = []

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
            const listResponse = {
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
            }
            const chain = {
              eq: () => chain,
              order: () => ({ range: () => Promise.resolve(listResponse) }),
            }
            return chain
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
      if (table === 'notification_preferences') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: () =>
                Promise.resolve({
                  data: preferencesSelectReturnsNull
                    ? null
                    : {
                        push_comments: true,
                        push_reactions: false,
                        push_add_to_collection: true,
                      },
                  error: null,
                }),
            }),
          }),
          upsert: (payload: unknown, _opts: unknown) => {
            upsertCalls.push(payload)
            return Promise.resolve({ data: null, error: null })
          },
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
    upsertCalls.length = 0
    preferencesSelectReturnsNull = true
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

  it('getNotificationPreferences returns defaults when no row', async () => {
    preferencesSelectReturnsNull = true
    const prefs = await getNotificationPreferences()
    expect(prefs).toEqual({
      push_comments: true,
      push_reactions: true,
      push_add_to_collection: true,
    })
  })

  it('getNotificationPreferences returns row when present', async () => {
    preferencesSelectReturnsNull = false
    const prefs = await getNotificationPreferences()
    expect(prefs.push_comments).toBe(true)
    expect(prefs.push_reactions).toBe(false)
    expect(prefs.push_add_to_collection).toBe(true)
  })

  it('updateNotificationPreferences sends upsert with user_id and booleans', async () => {
    await updateNotificationPreferences({
      push_comments: false,
      push_reactions: true,
      push_add_to_collection: false,
    })
    expect(upsertCalls).toHaveLength(1)
    const payload = upsertCalls[0] as Record<string, unknown>
    expect(payload.user_id).toBe(mockUserId)
    expect(payload.push_comments).toBe(false)
    expect(payload.push_reactions).toBe(true)
    expect(payload.push_add_to_collection).toBe(false)
  })
})
