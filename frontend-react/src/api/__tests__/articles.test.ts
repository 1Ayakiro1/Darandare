import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getArticle, transformArticle, createArticle, updateArticle } from '../articles'

const rawArticleFixture = {
  id: 'a1b2c3d4-0000-4000-8000-000000000001',
  title: 'Fixture Article',
  content: '<p>Hello</p>',
  author: {
    id: 'user-1',
    username: 'fixtureuser',
    nickname: 'Fixture User',
    tag: null,
    avatar: null,
  },
  author_id: 'user-1',
  created_at: '2024-01-01T00:00:00.000Z',
  updated_at: '2024-01-01T00:00:00.000Z',
  published_at: '2024-01-01T00:00:00.000Z',
  excerpt: null,
  tags: ['test'],
  difficulty: 'intermediate',
  likes_count: 0,
  dislikes_count: 0,
  views: 0,
  category: null,
  language: null,
}

const articleHubsInsertCalls: unknown[] = []
const articleHubsDeleteCalls: unknown[] = []

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: () => Promise.resolve({ data: { user: { id: 'user-1' } }, error: null }),
    },
    from: (table: string) => {
      if (table === 'article_hubs') {
        return {
          insert: (rows: unknown) => {
            articleHubsInsertCalls.push(rows)
            return Promise.resolve({ error: null })
          },
          delete: () => ({
            eq: (_key: string, articleId: unknown) => {
              articleHubsDeleteCalls.push(articleId)
              return Promise.resolve({ error: null })
            },
          }),
          select: () => ({
            eq: () => Promise.resolve({ data: [], error: null }),
          }),
        }
      }
      return {
        select: () => ({
          eq: () => ({
            single: () => Promise.resolve({ data: rawArticleFixture, error: null }),
            maybeSingle: () => Promise.resolve({ data: rawArticleFixture, error: null }),
          }),
        }),
        insert: () => ({
          select: () => ({
            single: () =>
              Promise.resolve({
                data: { id: 'new-id', ...rawArticleFixture },
                error: null,
              }),
          }),
        }),
        update: () => ({
          eq: () => ({
            select: () => ({
              single: () =>
                Promise.resolve({
                  data: { id: 'edit-id', ...rawArticleFixture },
                  error: null,
                }),
            }),
          }),
        }),
      }
    },
    rpc: () => Promise.resolve({ data: null, error: { message: 'mock' } }),
  },
}))

describe('articles API (integration with mocked Supabase)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    articleHubsInsertCalls.length = 0
    articleHubsDeleteCalls.length = 0
  })

  it('getArticle returns transformed article when Supabase returns fixture', async () => {
    const article = await getArticle('a1b2c3d4-0000-4000-8000-000000000001')
    expect(article).toBeDefined()
    expect(article.id).toBe(rawArticleFixture.id)
    expect(article.title).toBe(rawArticleFixture.title)
    expect(article.author.username).toBe('fixtureuser')
    expect(article.status).toBe('published')
  })

  it('transformArticle maps raw row to Article shape', () => {
    const article = transformArticle(rawArticleFixture)
    expect(article.id).toBe(String(rawArticleFixture.id))
    expect(article.title).toBe(rawArticleFixture.title)
    expect(article.author.username).toBe(rawArticleFixture.author.username)
    expect(article.tags).toEqual(rawArticleFixture.tags)
    expect(article.status).toBe('published')
  })

  it('transformArticle maps raw hubs array to article.hubs', () => {
    const rawWithHubs = {
      ...rawArticleFixture,
      hubs: [
        { id: 'hub-1', name: 'React', slug: 'react' },
        { id: 'hub-2', name: 'TypeScript', slug: 'typescript' },
      ],
    }
    const article = transformArticle(rawWithHubs)
    expect(article.hubs).toBeDefined()
    expect(article.hubs).toHaveLength(2)
    expect(article.hubs![0]).toEqual({ id: 'hub-1', name: 'React', slug: 'react' })
    expect(article.hubs![1]).toEqual({ id: 'hub-2', name: 'TypeScript', slug: 'typescript' })
  })

  it('createArticle with hubIds inserts into article_hubs', async () => {
    await createArticle({
      title: 'A title that is long enough',
      content: { blocks: [] },
      excerpt: 'Short excerpt',
      tags: ['tag1'],
      difficulty: 'intermediate',
      hubIds: ['hub-a', 'hub-b'],
    })
    expect(articleHubsInsertCalls).toHaveLength(1)
    const rows = articleHubsInsertCalls[0] as { article_id: string; hub_id: string }[]
    expect(rows).toHaveLength(2)
    expect(rows.map((r) => r.hub_id).sort()).toEqual(['hub-a', 'hub-b'])
    const articleId = (rawArticleFixture as { id: string }).id
    expect(rows.every((r) => r.article_id === articleId)).toBe(true)
  })

  it('createArticle with more than 3 hubIds throws and does not insert article_hubs', async () => {
    await expect(
      createArticle({
        title: 'A title that is long enough',
        content: { blocks: [] },
        excerpt: 'Short excerpt',
        tags: ['tag1'],
        difficulty: 'intermediate',
        hubIds: ['hub-a', 'hub-b', 'hub-c', 'hub-d'],
      })
    ).rejects.toThrow(/Max 3 hubs per article/)
    expect(articleHubsInsertCalls).toHaveLength(0)
  })

  it('updateArticle with hubIds deletes and inserts article_hubs', async () => {
    await updateArticle(rawArticleFixture.id as string, {
      title: 'Updated title that is long enough',
      hubIds: ['hub-x'],
    })
    expect(articleHubsDeleteCalls).toHaveLength(1)
    expect(articleHubsDeleteCalls[0]).toBe(rawArticleFixture.id)
    expect(articleHubsInsertCalls).toHaveLength(1)
    const rows = articleHubsInsertCalls[0] as { article_id: string; hub_id: string }[]
    expect(rows).toHaveLength(1)
    expect(rows[0]).toEqual({ article_id: rawArticleFixture.id, hub_id: 'hub-x' })
  })

  it('updateArticle with more than 3 hubIds throws and does not insert article_hubs', async () => {
    await expect(
      updateArticle(rawArticleFixture.id as string, {
        title: 'Updated title that is long enough',
        hubIds: ['hub-a', 'hub-b', 'hub-c', 'hub-d'],
      })
    ).rejects.toThrow(/Max 3 hubs per article/)
    expect(articleHubsInsertCalls).toHaveLength(0)
  })
})
