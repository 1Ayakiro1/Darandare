import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  getArticleComments,
  createComment,
  reactToComment,
} from '../comments'

const mockUserId = '11111111-2222-4000-8000-333333333333'
const articleId = 'a1b2c3d4-0000-4000-8000-000000000001'
const commentId = 'c1111111-2222-4000-8000-333333333333'

const rpcCalls: { name: string; params: Record<string, unknown> }[] = []
const insertCalls: unknown[] = []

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
      if (table === 'comments') {
        return {
          select: () => ({
            eq: (key: string) => ({
              order: () => ({
                range: () =>
                  Promise.resolve({
                    data: [
                      {
                        id: commentId,
                        text: 'Hi',
                        created_at: '2024-01-01T00:00:00Z',
                        author_id: mockUserId,
                        author: { id: mockUserId, username: 'u', avatar: null },
                        parent_id: null,
                        likes_count: 0,
                        dislikes_count: 0,
                        user_reaction: null,
                        reaction_counts: {},
                      },
                    ],
                    error: null,
                  }),
              }),
            maybeSingle: () =>
              Promise.resolve({
                data: {
                  id: commentId,
                  text: 'Hi',
                  created_at: '2024-01-01T00:00:00Z',
                  author_id: mockUserId,
                  author: { id: mockUserId, username: 'u', avatar: null },
                  parent_id: null,
                  likes_count: 0,
                  dislikes_count: 0,
                  user_reaction: null,
                  reaction_counts: {},
                },
                error: null,
              }),
          }),
        }),
        insert: (row: unknown) => {
          insertCalls.push(row)
          return {
            select: () => ({
              single: () =>
                Promise.resolve({
                  data: {
                    id: commentId,
                    text: (row as { text?: string })?.text ?? '',
                    created_at: '2024-01-01T00:00:00Z',
                    author_id: mockUserId,
                    author: { id: mockUserId, username: 'u', avatar: null },
                    parent_id: (row as { parent_id?: string })?.parent_id ?? null,
                    likes_count: 0,
                    dislikes_count: 0,
                    user_reaction: null,
                    reaction_counts: {},
                  },
                  error: null,
                }),
            }),
          }
        },
      }
      }
      if (table === 'comment_reactions') {
        return {
          select: () => ({
            in: () => ({
              eq: () => Promise.resolve({ data: [], error: null }),
            }),
          }),
        }
      }
      return {}
    },
    rpc: (name: string, params: Record<string, unknown>) => {
      rpcCalls.push({ name, params })
      return Promise.resolve({
        data: {
          reaction_counts: { like: 1 },
          user_reaction: 'like',
          likes_count: 1,
          dislikes_count: 0,
        },
        error: null,
      })
    },
  },
}))

describe('comments API (mocked Supabase, verify payloads)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    rpcCalls.length = 0
    insertCalls.length = 0
  })

  it('getArticleComments returns comments and meta', async () => {
    const { comments, meta } = await getArticleComments(articleId)
    expect(Array.isArray(comments)).toBe(true)
    expect(comments[0]?.text).toBe('Hi')
    expect(meta).toBeDefined()
  })

  it('createComment sends correct payload to insert', async () => {
    await createComment({
      articleId,
      text: 'New comment text',
      parentId: null,
    })
    expect(insertCalls).toHaveLength(1)
    const row = insertCalls[0] as Record<string, unknown>
    expect(row.article_id).toBe(articleId)
    expect(row.text).toBe('New comment text')
    expect(row.author_id).toBe(mockUserId)
  })

  it('reactToComment calls rpc toggle_comment_reaction with p_comment_id, p_user_id, p_reaction', async () => {
    await reactToComment(commentId, 'like')
    expect(rpcCalls).toHaveLength(1)
    expect(rpcCalls[0].name).toBe('toggle_comment_reaction')
    expect(rpcCalls[0].params).toEqual({
      p_comment_id: commentId,
      p_user_id: mockUserId,
      p_reaction: 'like',
    })
  })
})
