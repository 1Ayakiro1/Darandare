import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  getDrafts,
  getDraft,
  createDraft,
  updateDraft,
  deleteDraft,
} from '../drafts'

const mockUserId = 'user-uuid-1111-2222-333333333333'
const draftId = 'draft-uuid-aaaa-bbbb-cccccccccccc'

const insertCalls: unknown[] = []
const updateCalls: unknown[] = []
const deleteCalls: unknown[] = []

vi.mock('@/pages/create-edit/utils', () => ({
  getPlainTextFromBlocks: () => 'short text',
}))

vi.mock('@/pages/create-edit/constants', () => ({
  CONTENT_MAX_LENGTH: 20000,
}))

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
      if (table === 'drafts') {
        return {
          select: (cols?: string) => {
            if (cols === 'author_id') {
              return {
                eq: () => ({
                  single: () =>
                    Promise.resolve({
                      data: { author_id: mockUserId },
                      error: null,
                    }),
              }),
              }
            }
            return {
            eq: () => ({
              order: () => ({
                range: () =>
                  Promise.resolve({ data: [], error: null }),
              }),
              eq: () => ({
                single: () =>
                  Promise.resolve({
                    data: {
                      id: draftId,
                      author_id: mockUserId,
                      title: 'Draft',
                      content: '[]',
                      summary: '',
                      cover_url: null,
                      tags: [],
                      created_at: '2024-01-01T00:00:00Z',
                      updated_at: '2024-01-01T00:00:00Z',
                      author: { id: mockUserId, username: 'u', avatar: null },
                    },
                    error: null,
                  }),
              }),
            }),
          }
          },
          insert: (row: unknown) => {
            insertCalls.push(row)
            return {
              select: () => ({
                single: () =>
                  Promise.resolve({
                    data: {
                      id: draftId,
                      author_id: mockUserId,
                      title: (row as { title?: string })?.title ?? 'Draft',
                      content: (row as { content?: string })?.content ?? '[]',
                      summary: (row as { summary?: string })?.summary ?? '',
                      cover_url: (row as { cover_url?: string })?.cover_url ?? null,
                      tags: (row as { tags?: string[] })?.tags ?? [],
                      created_at: '2024-01-01T00:00:00Z',
                      updated_at: '2024-01-01T00:00:00Z',
                      author: { id: mockUserId, username: 'u', avatar: null },
                    },
                    error: null,
                  }),
              }),
            }
          },
          update: (row: unknown) => {
            updateCalls.push(row)
            return {
              eq: () => ({
                select: () => ({
                  single: () =>
                    Promise.resolve({
                      data: {
                        id: draftId,
                        author_id: mockUserId,
                        title: 'Updated',
                        content: '[]',
                        summary: '',
                        cover_url: null,
                        tags: [],
                        created_at: '2024-01-01T00:00:00Z',
                        updated_at: '2024-01-02T00:00:00Z',
                        author: { id: mockUserId, username: 'u', avatar: null },
                      },
                      error: null,
                    }),
                  }),
                }),
            }
          },
          delete: () => ({
            eq: (_key: string, id: unknown) => {
              deleteCalls.push(id)
              return Promise.resolve({ error: null })
            },
          }),
        }
      }
      return {}
    },
  },
}))

describe('drafts API (mocked Supabase, verify payloads)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    insertCalls.length = 0
    updateCalls.length = 0
    deleteCalls.length = 0
  })

  it('getDrafts returns array from mock', async () => {
    const list = await getDrafts(0, 10)
    expect(Array.isArray(list)).toBe(true)
  })

  it('getDraft returns draft by id', async () => {
    const draft = await getDraft(draftId)
    expect(draft).toBeDefined()
    expect(draft.id).toBe(draftId)
    expect(draft.status).toBe('draft')
  })

  it('createDraft sends correct payload to insert', async () => {
    const result = await createDraft({
      title: 'My draft title',
      content: { blocks: [] },
      excerpt: 'Excerpt',
      tags: ['tag1'],
      difficulty: 'intermediate',
    })
    expect(result.status).toBe('draft')
    expect(insertCalls).toHaveLength(1)
    const row = insertCalls[0] as Record<string, unknown>
    expect(row.title).toBe('My draft title')
    expect(row.summary).toBe('Excerpt')
    expect(row.author_id).toBe(mockUserId)
    expect(Array.isArray(row.tags)).toBe(true)
  })

  it('updateDraft sends correct payload to update', async () => {
    await updateDraft(draftId, {
      title: 'Updated title',
      excerpt: 'New excerpt',
    })
    expect(updateCalls).toHaveLength(1)
    const row = updateCalls[0] as Record<string, unknown>
    expect(row.title).toBe('Updated title')
    expect(row.summary).toBe('New excerpt')
  })

  it('deleteDraft calls delete with draft id', async () => {
    const ok = await deleteDraft(draftId)
    expect(ok).toBe(true)
    expect(deleteCalls).toHaveLength(1)
    expect(deleteCalls[0]).toBe(draftId)
  })
})
