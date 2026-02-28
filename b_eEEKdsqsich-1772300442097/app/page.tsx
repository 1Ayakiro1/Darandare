"use client"

import { useState, useCallback } from "react"
import { CommentSection } from "@/components/comments"
import type { Comment, Author, Reaction } from "@/components/comments"

const currentUser: Author = {
  id: "user-1",
  username: "You",
  avatarUrl: "",
}

const initialComments: Comment[] = [
  {
    id: "c1",
    author: {
      id: "user-2",
      username: "Alice Chen",
      avatarUrl: "",
    },
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    text: "This is a really well-written article! I especially liked the section on nested components. The examples were clear and easy to follow.",
    parentId: null,
    replies: [
      {
        id: "c1-r1",
        author: {
          id: "user-3",
          username: "Bob Martinez",
          avatarUrl: "",
        },
        createdAt: new Date(
          Date.now() - 1.5 * 24 * 60 * 60 * 1000
        ).toISOString(),
        text: "Agreed! The diagrams really helped me understand the data flow between parent and child components.",
        parentId: "c1",
        replyToAuthor: "Alice Chen",
        replies: [
          {
            id: "c1-r1-r1",
            author: {
              id: "user-2",
              username: "Alice Chen",
              avatarUrl: "",
            },
            createdAt: new Date(
              Date.now() - 1 * 24 * 60 * 60 * 1000
            ).toISOString(),
            text: "Right? I've bookmarked a few of those diagrams for reference. The one about prop drilling vs context was especially useful.",
            parentId: "c1-r1",
            replyToAuthor: "Bob Martinez",
            replies: [],
            reactions: {
              "\uD83D\uDC4D": { emoji: "\uD83D\uDC4D", count: 2, hasReacted: false },
            },
          },
        ],
        reactions: {
          "\u2764\uFE0F": { emoji: "\u2764\uFE0F", count: 5, hasReacted: true },
          "\uD83D\uDD25": { emoji: "\uD83D\uDD25", count: 2, hasReacted: false },
        },
      },
      {
        id: "c1-r2",
        author: {
          id: "user-4",
          username: "Carol Davis",
          avatarUrl: "",
        },
        createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
        text: "Thanks for sharing your thoughts! I had the same experience working through the examples.",
        parentId: "c1",
        replyToAuthor: "Alice Chen",
        replies: [],
        reactions: {
          "\uD83D\uDE4F": { emoji: "\uD83D\uDE4F", count: 1, hasReacted: false },
        },
      },
    ],
    reactions: {
      "\u2764\uFE0F": { emoji: "\u2764\uFE0F", count: 12, hasReacted: false },
      "\uD83D\uDE80": { emoji: "\uD83D\uDE80", count: 4, hasReacted: false },
      "\uD83D\uDC4D": { emoji: "\uD83D\uDC4D", count: 3, hasReacted: true },
    },
  },
  {
    id: "c2",
    author: {
      id: "user-5",
      username: "David Kim",
      avatarUrl: "",
    },
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    text: "Great overview! One small suggestion: it might be helpful to add a section comparing this approach with other state management libraries like Zustand or Jotai.",
    parentId: null,
    replies: [],
    reactions: {
      "\uD83D\uDC4D": { emoji: "\uD83D\uDC4D", count: 3, hasReacted: false },
      "\uD83D\uDC40": { emoji: "\uD83D\uDC40", count: 1, hasReacted: false },
    },
  },
  {
    id: "c3",
    author: {
      id: "user-1",
      username: "You",
      avatarUrl: "",
    },
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    text: "I just implemented this pattern in my project and it works beautifully. The TypeScript types made refactoring a breeze.",
    parentId: null,
    replies: [],
    reactions: {},
  },
]

let nextId = 100

export default function Page() {
  const [comments, setComments] = useState<Comment[]>(initialComments)

  const handleSubmit = useCallback(
    (text: string, parentId?: string, replyToAuthor?: string) => {
      const newComment: Comment = {
        id: `c-${nextId++}`,
        author: currentUser,
        createdAt: new Date().toISOString(),
        text,
        parentId: parentId ?? null,
        replyToAuthor: replyToAuthor ?? undefined,
        replies: [],
        reactions: {},
      }

      if (!parentId) {
        setComments((prev) => [newComment, ...prev])
      } else {
        setComments((prev) => addReply(prev, parentId, newComment))
      }
    },
    []
  )

  const handleEdit = useCallback((commentId: string, newText: string) => {
    setComments((prev) => editComment(prev, commentId, newText))
  }, [])

  const handleDelete = useCallback((commentId: string) => {
    setComments((prev) => deleteComment(prev, commentId))
  }, [])

  const handleReport = useCallback((commentId: string) => {
    alert(`Reported comment ${commentId}`)
  }, [])

  const handleReact = useCallback((commentId: string, emoji: string) => {
    setComments((prev) => toggleReaction(prev, commentId, emoji))
  }, [])

  return (
    <main className="min-h-screen bg-background">
      {/* Article header */}
      <header className="border-b border-border">
        <div className="mx-auto max-w-[640px] px-4 sm:px-6 pt-8 sm:pt-14 pb-6 sm:pb-10">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2.5 sm:mb-3">
            Engineering Blog
          </p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground leading-tight text-balance">
            Building Composable UI Components with React and TypeScript
          </h1>
          <p className="mt-2 sm:mt-3 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">
            A deep dive into patterns for building flexible, type-safe component
            systems that scale with your application.
          </p>
        </div>
      </header>

      {/* Comments */}
      <div className="mx-auto max-w-[640px] px-4 sm:px-6 py-6 sm:py-10">
        <CommentSection
          comments={comments}
          currentUser={currentUser}
          onSubmit={handleSubmit}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onReport={handleReport}
          onReact={handleReact}
        />
      </div>
    </main>
  )
}

// --- Helper functions for immutable state updates ---

function addReply(
  comments: Comment[],
  parentId: string,
  reply: Comment
): Comment[] {
  return comments.map((c) => {
    if (c.id === parentId) {
      return { ...c, replies: [...c.replies, reply] }
    }
    if (c.replies.length > 0) {
      return { ...c, replies: addReply(c.replies, parentId, reply) }
    }
    return c
  })
}

function editComment(
  comments: Comment[],
  commentId: string,
  newText: string
): Comment[] {
  return comments.map((c) => {
    if (c.id === commentId) {
      return { ...c, text: newText }
    }
    if (c.replies.length > 0) {
      return { ...c, replies: editComment(c.replies, commentId, newText) }
    }
    return c
  })
}

function deleteComment(comments: Comment[], commentId: string): Comment[] {
  return comments
    .filter((c) => c.id !== commentId)
    .map((c) => ({
      ...c,
      replies: deleteComment(c.replies, commentId),
    }))
}

function toggleReaction(
  comments: Comment[],
  commentId: string,
  emoji: string
): Comment[] {
  return comments.map((c) => {
    if (c.id === commentId) {
      const existing: Reaction | undefined = c.reactions[emoji]
      const hadReacted = existing?.hasReacted ?? false
      const newCount = (existing?.count ?? 0) + (hadReacted ? -1 : 1)
      const newReactions = { ...c.reactions }

      if (newCount <= 0) {
        delete newReactions[emoji]
      } else {
        newReactions[emoji] = {
          emoji,
          count: newCount,
          hasReacted: !hadReacted,
        }
      }

      return { ...c, reactions: newReactions }
    }
    if (c.replies.length > 0) {
      return { ...c, replies: toggleReaction(c.replies, commentId, emoji) }
    }
    return c
  })
}
