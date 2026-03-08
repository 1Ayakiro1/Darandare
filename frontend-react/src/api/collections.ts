/**
 * Collections API — private collections of articles (phase 1).
 * Supabase: collections, collection_articles. RLS enforces owner-only access.
 */
import { supabase } from '@/lib/supabase'
import { logger } from '@/lib/logger'
import { transformArticle } from './articles'
import type {
  Collection,
  CollectionWithArticles,
  CreateCollectionPayload,
  UpdateCollectionPayload,
  CollectionArticleItem,
} from '@/types/collection'

function validateUuid(id: string, name: string): string {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (!id || typeof id !== 'string' || !uuidRegex.test(id)) {
    throw new Error(`Invalid UUID format for ${name}: ${id}`)
  }
  return id
}

function mapCollectionRow(row: any): Collection {
  return {
    id: row.id,
    owner_id: row.owner_id,
    title: row.title,
    description: row.description ?? null,
    is_public: row.is_public ?? false,
    slug: row.slug ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

/**
 * List current user's collections (order: updated_at desc).
 */
export async function getMyCollections(): Promise<Collection[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('collections')
    .select('*')
    .eq('owner_id', user.id)
    .order('updated_at', { ascending: false })

  if (error) {
    logger.error('Error fetching collections', error)
    throw error
  }
  return (data || []).map(mapCollectionRow)
}

/**
 * Get article counts per collection (for list view). Returns map collectionId -> count.
 */
export async function getCollectionArticleCounts(
  collectionIds: string[]
): Promise<Record<string, number>> {
  if (collectionIds.length === 0) return {}
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return {}

  const { data, error } = await supabase
    .from('collection_articles')
    .select('collection_id')
    .in('collection_id', collectionIds)

  if (error) {
    logger.error('Error fetching collection article counts', error)
    return {}
  }
  const counts: Record<string, number> = {}
  for (const id of collectionIds) counts[id] = 0
  for (const row of data || []) {
    const cid = row.collection_id as string
    if (cid in counts) counts[cid]++
  }
  return counts
}

/**
 * Get IDs of current user's collections that contain the given article.
 */
export async function getCollectionIdsContainingArticle(
  articleId: string
): Promise<string[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return []

  const aid = validateUuid(articleId, 'articleId')
  const myCollections = await getMyCollections()
  const myIds = myCollections.map((c) => c.id)
  if (myIds.length === 0) return []

  const { data, error } = await supabase
    .from('collection_articles')
    .select('collection_id')
    .eq('article_id', aid)
    .in('collection_id', myIds)

  if (error) {
    logger.error('Error fetching collections containing article', error)
    return []
  }
  return (data || []).map((row) => row.collection_id as string)
}

/**
 * Get a single collection by id (must be owner; RLS enforces).
 */
export async function getCollection(id: string): Promise<Collection | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const cid = validateUuid(id, 'collectionId')
  const { data, error } = await supabase
    .from('collections')
    .select('*')
    .eq('id', cid)
    .eq('owner_id', user.id)
    .maybeSingle()

  if (error) {
    logger.error('Error fetching collection', error)
    throw error
  }
  return data ? mapCollectionRow(data) : null
}

/**
 * Get collection with articles (ordered by position, then added_at).
 */
export async function getCollectionWithArticles(
  id: string
): Promise<CollectionWithArticles | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const cid = validateUuid(id, 'collectionId')
  const coll = await getCollection(cid)
  if (!coll) return null

  const { data: rows, error } = await supabase
    .from('collection_articles')
    .select(
      `
      position,
      added_at,
      article:articles!collection_articles_article_id_fkey (
        *,
        author:profiles!articles_author_id_fkey (
          id,
          username,
          nickname,
          tag,
          avatar
        )
      )
    `
    )
    .eq('collection_id', cid)
    .order('position', { ascending: true })
    .order('added_at', { ascending: true })

  if (error) {
    logger.error('Error fetching collection articles', error)
    throw error
  }

  const articles: CollectionArticleItem[] = (rows || [])
    .filter((r: any) => r.article)
    .map((r: any) => ({
      article: transformArticle(r.article, user.id),
      position: r.position ?? 0,
      added_at: r.added_at,
    }))

  return { ...coll, articles }
}

/**
 * Create a new collection.
 */
export async function createCollection(
  payload: CreateCollectionPayload
): Promise<Collection> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('collections')
    .insert({
      owner_id: user.id,
      title: payload.title.trim(),
      description: payload.description?.trim() || null,
    })
    .select()
    .single()

  if (error) {
    logger.error('Error creating collection', error)
    throw error
  }
  return mapCollectionRow(data)
}

/**
 * Update collection title/description.
 */
export async function updateCollection(
  id: string,
  payload: UpdateCollectionPayload
): Promise<Collection> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const cid = validateUuid(id, 'collectionId')
  const updates: Record<string, unknown> = {}
  if (payload.title !== undefined) updates.title = payload.title.trim()
  if (payload.description !== undefined)
    updates.description = payload.description?.trim() || null

  if (Object.keys(updates).length === 0) {
    const existing = await getCollection(cid)
    if (!existing) throw new Error('Collection not found')
    return existing
  }

  const { data, error } = await supabase
    .from('collections')
    .update(updates)
    .eq('id', cid)
    .eq('owner_id', user.id)
    .select()
    .single()

  if (error) {
    logger.error('Error updating collection', error)
    throw error
  }
  return mapCollectionRow(data)
}

/**
 * Delete a collection (cascade deletes collection_articles).
 */
export async function deleteCollection(id: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const cid = validateUuid(id, 'collectionId')
  const { error } = await supabase
    .from('collections')
    .delete()
    .eq('id', cid)
    .eq('owner_id', user.id)

  if (error) {
    logger.error('Error deleting collection', error)
    throw error
  }
}

/**
 * Add an article to a collection. Position = max(position)+1.
 */
export async function addArticleToCollection(
  collectionId: string,
  articleId: string
): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const cid = validateUuid(collectionId, 'collectionId')
  const aid = validateUuid(articleId, 'articleId')

  const { data: maxRow } = await supabase
    .from('collection_articles')
    .select('position')
    .eq('collection_id', cid)
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle()

  const nextPosition = (maxRow?.position ?? -1) + 1

  const { error } = await supabase.from('collection_articles').insert({
    collection_id: cid,
    article_id: aid,
    position: nextPosition,
  })

  if (error) {
    // 23505 = unique_violation: статья уже в коллекции — UI покажет «Уже в этой коллекции»
    if (error.code !== '23505') logger.error('Error adding article to collection', error)
    throw error
  }
}

/**
 * Remove an article from a collection.
 */
export async function removeArticleFromCollection(
  collectionId: string,
  articleId: string
): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const cid = validateUuid(collectionId, 'collectionId')
  const aid = validateUuid(articleId, 'articleId')

  const { error } = await supabase
    .from('collection_articles')
    .delete()
    .eq('collection_id', cid)
    .eq('article_id', aid)

  if (error) {
    logger.error('Error removing article from collection', error)
    throw error
  }
}

/**
 * Reorder articles in a collection by a new ordered list of article ids.
 */
export async function reorderCollectionArticles(
  collectionId: string,
  articleIds: string[]
): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const cid = validateUuid(collectionId, 'collectionId')
  const validatedIds = articleIds.map((id) => validateUuid(id, 'articleId'))

  for (let i = 0; i < validatedIds.length; i++) {
    const { error } = await supabase
      .from('collection_articles')
      .update({ position: i })
      .eq('collection_id', cid)
      .eq('article_id', validatedIds[i])

    if (error) {
      logger.error('Error reordering collection articles', error)
      throw error
    }
  }
}
