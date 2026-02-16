import type { Article } from './article'

/** Collection row from DB (collections table). */
export interface Collection {
  id: string
  owner_id: string
  title: string
  description: string | null
  is_public: boolean
  slug: string | null
  created_at: string
  updated_at: string
}

/** Article entry inside a collection (with position and added_at). */
export interface CollectionArticleItem {
  article: Article
  position: number
  added_at: string
}

/** Collection with its articles (for detail page). */
export interface CollectionWithArticles extends Collection {
  articles: CollectionArticleItem[]
}

/** Payload for creating a collection. */
export interface CreateCollectionPayload {
  title: string
  description?: string | null
}

/** Payload for updating a collection. */
export interface UpdateCollectionPayload {
  title?: string
  description?: string | null
}
