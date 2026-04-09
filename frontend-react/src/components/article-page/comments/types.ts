/**
 * Comment tree node for article comments UI.
 * Matches the shape built from API Comment (flat list → tree) and used by CommentCard.
 */
export interface CommentAuthor {
  id: string | number
  username: string
  avatar_url?: string
  uuid?: string
  tag?: string
}

export interface CommentNode {
  id: string
  text: string
  createdAt: string
  updatedAt?: string
  author: CommentAuthor
  parentId?: string | null
  /** Author username of the comment we're replying to (for @tag in body) */
  replyToAuthor?: string
  replies: CommentNode[]
  reactionCounts?: Record<string, number>
  userReaction?: string | null
  likes?: number
  dislikes?: number
}
