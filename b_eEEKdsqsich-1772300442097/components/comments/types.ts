export interface Author {
  id: string
  username: string
  avatarUrl?: string
}

export interface Reaction {
  emoji: string
  count: number
  hasReacted: boolean
}

export interface Comment {
  id: string
  author: Author
  createdAt: string | Date
  text: string
  parentId: string | null
  replyToAuthor?: string
  replies: Comment[]
  reactions: Record<string, Reaction>
}

export interface CommentSectionProps {
  comments: Comment[]
  currentUser: Author | null
  onSubmit: (text: string, parentId?: string, replyToAuthor?: string) => void
  onReply?: (commentId: string) => void
  onEdit?: (commentId: string, newText: string) => void
  onDelete?: (commentId: string) => void
  onReport?: (commentId: string) => void
  onReact?: (commentId: string, emoji: string) => void
  maxLength?: number
}
