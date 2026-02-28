"use client"

import { useState } from "react"
import {
  SmilePlus,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Trash2,
  Flag,
  ChevronDown,
  ChevronUp,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { CommentComposer } from "./comment-composer"
import type { Author, Comment } from "./types"
import { formatRelativeTime } from "./utils"

const EMOJI_CATEGORIES = [
  {
    label: "Common",
    emojis: [
      { emoji: "\uD83D\uDC4D", label: "thumbs up" },
      { emoji: "\uD83D\uDC4E", label: "thumbs down" },
      { emoji: "\u2764\uFE0F", label: "heart" },
      { emoji: "\uD83D\uDE02", label: "laughing" },
      { emoji: "\uD83D\uDE2E", label: "surprised" },
      { emoji: "\uD83D\uDE22", label: "sad" },
    ],
  },
  {
    label: "Hype",
    emojis: [
      { emoji: "\uD83D\uDD25", label: "fire" },
      { emoji: "\uD83C\uDF89", label: "party" },
      { emoji: "\uD83D\uDE4F", label: "pray" },
      { emoji: "\uD83D\uDC40", label: "eyes" },
      { emoji: "\uD83D\uDE80", label: "rocket" },
      { emoji: "\u2705", label: "check" },
    ],
  },
]

const EMOJI_FONT =
  "'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', 'Twemoji Mozilla', sans-serif"

function EmojiPickerGrid({ onPick }: { onPick: (emoji: string) => void }) {
  return (
    <div className="p-2 space-y-1.5">
      {EMOJI_CATEGORIES.map((cat) => (
        <div key={cat.label}>
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/60 px-1 mb-1">
            {cat.label}
          </p>
          <div className="grid grid-cols-6 gap-px">
            {cat.emojis.map(({ emoji, label }) => (
              <button
                key={emoji}
                onClick={() => onPick(emoji)}
                className="flex items-center justify-center size-10 rounded-lg hover:bg-accent active:scale-90 transition-all duration-100 cursor-pointer"
                aria-label={`React with ${label}`}
              >
                <span
                  className="text-[22px] leading-none select-none"
                  role="img"
                  aria-label={label}
                  style={{ fontFamily: EMOJI_FONT }}
                >
                  {emoji}
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function ReactionPill({
  emoji,
  count,
  active,
  onClick,
}: {
  emoji: string
  count: number
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`
        inline-flex items-center gap-1.5 h-[30px] px-2 rounded-lg
        text-sm transition-all duration-100 select-none cursor-pointer
        active:scale-95
        ${
          active
            ? "bg-primary/[0.08] ring-1 ring-primary/20 text-foreground"
            : "bg-secondary/80 text-muted-foreground hover:bg-secondary hover:text-foreground"
        }
      `}
      aria-label={`${active ? "Remove" : "Add"} ${emoji} reaction`}
    >
      <span
        className="text-[17px] leading-none"
        role="img"
        style={{ fontFamily: EMOJI_FONT }}
      >
        {emoji}
      </span>
      <span className="tabular-nums text-xs font-medium leading-none">
        {count}
      </span>
    </button>
  )
}

interface CommentCardProps {
  comment: Comment
  currentUser: Author | null
  depth?: number
  maxDepth?: number
  onSubmit: (text: string, parentId?: string, replyToAuthor?: string) => void
  onEdit?: (commentId: string, newText: string) => void
  onDelete?: (commentId: string) => void
  onReport?: (commentId: string) => void
  onReact?: (commentId: string, emoji: string) => void
  maxLength?: number
}

export function CommentCard({
  comment,
  currentUser,
  depth = 0,
  maxDepth = 3,
  onSubmit,
  onEdit,
  onDelete,
  onReport,
  onReact,
  maxLength = 2000,
}: CommentCardProps) {
  const [isReplying, setIsReplying] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(comment.text)
  const [pickerOpen, setPickerOpen] = useState(false)

  const hasReplies = comment.replies && comment.replies.length > 0
  const isOwnComment = currentUser?.id === comment.author.id
  const atMaxDepth = depth >= maxDepth
  const initials = comment.author.username
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

  const reactions = comment.reactions ?? {}
  const reactionEntries = Object.entries(reactions).filter(
    ([, r]) => r.count > 0
  )

  const handleReply = (text: string) => {
    if (atMaxDepth) {
      onSubmit(text, comment.parentId ?? comment.id, comment.author.username)
    } else {
      onSubmit(text, comment.id, comment.author.username)
    }
    setIsReplying(false)
  }

  const handleEditSave = () => {
    const trimmed = editText.trim()
    if (trimmed && onEdit) {
      onEdit(comment.id, trimmed)
    }
    setIsEditing(false)
  }

  const handleEditKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      handleEditSave()
    }
    if (e.key === "Escape") {
      setIsEditing(false)
      setEditText(comment.text)
    }
  }

  const handleEmojiPick = (emoji: string) => {
    onReact?.(comment.id, emoji)
    setPickerOpen(false)
  }

  return (
    <article
      role="article"
      aria-label={`Comment by ${comment.author.username}`}
      className="group/comment"
    >
      <div className="flex gap-2.5 sm:gap-3">
        {/* Avatar + thread line */}
        <div className="flex flex-col items-center shrink-0">
          <Avatar className="size-7 sm:size-8 ring-2 ring-background">
            {comment.author.avatarUrl && (
              <AvatarImage
                src={comment.author.avatarUrl}
                alt={comment.author.username}
              />
            )}
            <AvatarFallback className="text-[10px] sm:text-[11px] font-semibold bg-secondary text-muted-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          {hasReplies && !isCollapsed && (
            <div className="mt-1.5 w-px flex-1 bg-border" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 pb-0.5">
          {/* Header row */}
          <div className="flex items-center gap-1.5 sm:gap-2 h-7">
            <span className="text-[13px] sm:text-sm font-semibold text-foreground truncate max-w-[140px] sm:max-w-none">
              {comment.author.username}
            </span>
            <span className="text-[11px] sm:text-xs text-muted-foreground shrink-0 tabular-nums">
              {formatRelativeTime(comment.createdAt)}
            </span>

            <div className="ml-auto">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="size-6 p-0 text-muted-foreground/50 hover:text-foreground sm:opacity-0 sm:group-hover/comment:opacity-100 sm:focus-within:opacity-100 transition-opacity"
                    aria-label="More actions"
                  >
                    <MoreHorizontal className="size-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-36">
                  {isOwnComment && onEdit && (
                    <DropdownMenuItem onClick={() => setIsEditing(true)}>
                      <Pencil className="size-3.5" />
                      Edit
                    </DropdownMenuItem>
                  )}
                  {isOwnComment && onDelete && (
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onDelete(comment.id)}
                    >
                      <Trash2 className="size-3.5" />
                      Delete
                    </DropdownMenuItem>
                  )}
                  {isOwnComment && (onEdit || onDelete) && onReport && (
                    <DropdownMenuSeparator />
                  )}
                  {onReport && !isOwnComment && (
                    <DropdownMenuItem onClick={() => onReport(comment.id)}>
                      <Flag className="size-3.5" />
                      Report
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Body */}
          {isEditing ? (
            <div className="mt-1 space-y-2">
              <textarea
                value={editText}
                onChange={(e) =>
                  setEditText(e.target.value.slice(0, maxLength))
                }
                onKeyDown={handleEditKeyDown}
                className="flex w-full rounded-md border border-input bg-card px-3 py-2 text-sm leading-relaxed shadow-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/30 focus-visible:ring-2 outline-none resize-none min-h-[72px]"
                aria-label="Edit comment"
                autoFocus
              />
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  onClick={handleEditSave}
                  disabled={!editText.trim()}
                  className="h-7 px-3 text-xs"
                >
                  Save
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setIsEditing(false)
                    setEditText(comment.text)
                  }}
                  className="h-7 px-2.5 text-xs text-muted-foreground"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-[13px] sm:text-sm text-foreground/90 whitespace-pre-wrap break-words leading-relaxed">
              {comment.replyToAuthor && (
                <span className="inline-flex items-baseline mr-1">
                  <span className="rounded bg-accent text-accent-foreground px-1 py-px text-[11px] sm:text-xs font-medium">
                    @{comment.replyToAuthor}
                  </span>
                </span>
              )}
              {comment.text}
            </p>
          )}

          {/* Reactions row */}
          {!isEditing && reactionEntries.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {reactionEntries.map(([emoji, reaction]) => (
                <ReactionPill
                  key={emoji}
                  emoji={emoji}
                  count={reaction.count}
                  active={reaction.hasReacted}
                  onClick={() => onReact?.(comment.id, emoji)}
                />
              ))}

              <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
                <PopoverTrigger asChild>
                  <button
                    className="inline-flex items-center justify-center size-[30px] rounded-lg border border-dashed border-border/80 text-muted-foreground/40 hover:bg-secondary hover:text-muted-foreground hover:border-border transition-colors cursor-pointer"
                    aria-label="Add reaction"
                  >
                    <SmilePlus className="size-3.5" />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-auto p-0 rounded-xl shadow-lg"
                  sideOffset={6}
                >
                  <EmojiPickerGrid onPick={handleEmojiPick} />
                </PopoverContent>
              </Popover>
            </div>
          )}

          {/* Actions */}
          {!isEditing && (
            <div className="mt-1 flex items-center gap-0.5 -ml-2">
              {onReact && reactionEntries.length === 0 && (
                <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1 px-2 text-xs text-muted-foreground/60 hover:text-foreground"
                      aria-label="Add reaction"
                    >
                      <SmilePlus className="size-3.5" />
                      <span className="hidden sm:inline">React</span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="start"
                    className="w-auto p-0 rounded-xl shadow-lg"
                    sideOffset={6}
                  >
                    <EmojiPickerGrid onPick={handleEmojiPick} />
                  </PopoverContent>
                </Popover>
              )}

              {currentUser && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 text-xs text-muted-foreground/60 hover:text-foreground"
                  onClick={() => setIsReplying(!isReplying)}
                  aria-label="Reply to comment"
                >
                  <MessageSquare className="size-3.5" />
                  <span className="hidden sm:inline">Reply</span>
                </Button>
              )}

              {hasReplies && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 text-xs text-muted-foreground/60 hover:text-foreground"
                  onClick={() => setIsCollapsed(!isCollapsed)}
                  aria-expanded={!isCollapsed}
                  aria-label={
                    isCollapsed
                      ? `Show ${comment.replies.length} replies`
                      : `Collapse replies`
                  }
                >
                  {isCollapsed ? (
                    <>
                      <ChevronDown className="size-3.5" />
                      <span className="sm:hidden tabular-nums">
                        {comment.replies.length}
                      </span>
                      <span className="hidden sm:inline">
                        Show {comment.replies.length}{" "}
                        {comment.replies.length === 1 ? "reply" : "replies"}
                      </span>
                    </>
                  ) : (
                    <>
                      <ChevronUp className="size-3.5" />
                      <span className="hidden sm:inline">Collapse</span>
                    </>
                  )}
                </Button>
              )}
            </div>
          )}

          {/* Reply composer */}
          {isReplying && (
            <div className="mt-2.5">
              <CommentComposer
                currentUser={currentUser}
                onSubmit={handleReply}
                placeholder={`Reply to ${comment.author.username}...`}
                maxLength={maxLength}
                autoFocus
                compact
              />
            </div>
          )}

          {/* Nested replies */}
          {hasReplies && !isCollapsed && (
            <div className="mt-3 space-y-3 sm:space-y-4">
              {comment.replies.map((reply) => (
                <CommentCard
                  key={reply.id}
                  comment={reply}
                  currentUser={currentUser}
                  depth={depth + 1}
                  maxDepth={maxDepth}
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
        </div>
      </div>
    </article>
  )
}
