"use client"

import { MessageSquare } from "lucide-react"
import { CommentComposer } from "./comment-composer"
import { CommentCard } from "./comment-card"
import type { CommentSectionProps } from "./types"

export function CommentSection({
  comments,
  currentUser,
  onSubmit,
  onEdit,
  onDelete,
  onReport,
  onReact,
  maxLength = 2000,
}: CommentSectionProps) {
  const commentCount = countComments(comments)

  return (
    <section aria-label="Comments" className="w-full">
      {/* Header */}
      <div className="flex items-center gap-2 mb-5 sm:mb-6">
        <h2 className="text-sm sm:text-base font-semibold text-foreground">
          {commentCount === 0
            ? "Comments"
            : `${commentCount} ${commentCount === 1 ? "Comment" : "Comments"}`}
        </h2>
      </div>

      {/* Composer */}
      <div className="mb-6 sm:mb-8">
        <CommentComposer
          currentUser={currentUser}
          onSubmit={(text) => onSubmit(text, undefined, undefined)}
          maxLength={maxLength}
        />
      </div>

      {/* Divider */}
      {comments.length > 0 && (
        <div className="border-t border-border mb-5 sm:mb-6" />
      )}

      {/* Comment list */}
      {comments.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border py-10 sm:py-12 text-center px-4">
          <MessageSquare className="mx-auto mb-2.5 size-6 sm:size-7 text-muted-foreground/30" />
          <p className="text-sm text-muted-foreground/60">
            No comments yet. Be the first to share your thoughts.
          </p>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-5">
          {comments.map((comment) => (
            <CommentCard
              key={comment.id}
              comment={comment}
              currentUser={currentUser}
              onSubmit={onSubmit}
              onEdit={onEdit}
              onDelete={onDelete}
              onReport={onReport}
              onReact={onReact}
              maxLength={maxLength}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function countComments(
  comments: CommentSectionProps["comments"]
): number {
  let count = 0
  for (const c of comments) {
    count += 1
    if (c.replies?.length) {
      count += countComments(c.replies)
    }
  }
  return count
}
