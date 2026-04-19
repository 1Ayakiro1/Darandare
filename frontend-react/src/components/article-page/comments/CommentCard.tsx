/**
 * Comment card (V0 design).
 *
 * Depth-capping strategy
 * ──────────────────────
 * Visual indentation comes from DOM nesting (each card adds ~38px from the avatar column).
 * The `depth` prop tracks the visual level:
 *   • depth < maxDepth  → children rendered INSIDE the flex container (DOM nesting → indent, thread-line works)
 *   • depth >= maxDepth → children rendered as React siblings via `<>` fragment — they share the
 *     same DOM level as the current card, so no additional visual indent is added.
 *
 * This means ALL comments are always visible; visual depth simply stops growing at maxDepth.
 * Context for flat children is provided by the existing @replyToAuthor tag in the comment body.
 *
 * Tree integrity
 * ──────────────
 * Replies are always saved with the real comment as parentId (not flattened in DB).
 * maxDepth is display-only and adapts live via useCommentMaxDepth() → useMediaQuery().
 */
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  Flag,
  ChatCircle,
  DotsThree,
  PencilSimple,
  Plus,
  Trash,
  User,
} from '@phosphor-icons/react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ReactionBar } from '@/components/ReactionBar'
import { UserCardPopover } from '@/components/community/UserCardPopover'
import { cn } from '@/lib/utils'
import { DEFAULT_VISIBLE_DEPTH } from './constants'
import { useAdminRole } from '@/hooks/useAdminRole'
import type { CommentNode } from './types'

/** Total number of comments in the subtree (this node's direct replies and all descendants). */
function countRepliesDeep(node: CommentNode): number {
  return node.replies.length + node.replies.reduce((sum, r) => sum + countRepliesDeep(r), 0)
}

type TFunction = (key: string, params?: Record<string, string | number>) => string

const MAX_COMMENT_LENGTH = 2000


export interface CommentCardProps {
  comment: CommentNode
  currentUser: { id: string; nickname?: string; uuid?: string } | null
  formatTime: (date: string) => string
  navigate: ReturnType<typeof useNavigate>
  getProfilePath: (realmSlug: string, id: string | number) => string
  realmSlug: string
  onReplySubmit: (text: string, parentId: string, replyToAuthor?: string) => void
  onEdit: (commentId: string, text: string) => void
  onDelete: (commentId: string) => void
  onReport?: (commentId: string) => void
  onReact: (commentId: string, emojiOrCode: string) => void
  t: TFunction
  isReplyPending?: boolean
  isEditingPending?: boolean
  /** Visual depth (0 = root). Incremented by parent until maxDepth is reached. */
  depth?: number
  /** Maximum visual nesting depth; beyond this children become DOM siblings (same indent). */
  maxDepth?: number
}

function getInitials(username: string): string {
  const s = (username ?? '')
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
  return s || '?'
}

export function CommentCard({
  comment,
  currentUser,
  formatTime,
  navigate,
  getProfilePath,
  realmSlug,
  onReplySubmit,
  onEdit,
  onDelete,
  onReport,
  onReact,
  t,
  isReplyPending = false,
  isEditingPending = false,
  depth = 0,
  maxDepth = 3,
}: CommentCardProps) {
  const [isReplying, setIsReplying] = useState(false)
  const [deeperRepliesExpanded, setDeeperRepliesExpanded] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(comment.text)
  const [replyText, setReplyText] = useState('')

  /**
   * atMaxDepth: visual cap reached.
   * When true, children are rendered as React siblings (outside this card's flex) to prevent
   * further DOM nesting indentation. All comments remain visible.
   */
  const atMaxDepth = depth >= maxDepth
  const hasReplies = comment.replies && comment.replies.length > 0
  /** At depth 1, direct children are depth 2; hide them behind "N more replies" until expanded. */
  const isAtDefaultVisibleDepth = depth === DEFAULT_VISIBLE_DEPTH
  const hasDeeperReplies = isAtDefaultVisibleDepth && hasReplies
  const deeperCount = hasDeeperReplies ? countRepliesDeep(comment) : 0
  const showMoreRepliesButton = hasDeeperReplies && !deeperRepliesExpanded
  const showRepliesTree = hasReplies && (!hasDeeperReplies || deeperRepliesExpanded)
  const showThreadLine = !atMaxDepth && (showRepliesTree || showMoreRepliesButton)

  const { isAdmin, isModerator } = useAdminRole()
  const isOwnComment =
    currentUser &&
    (String(comment.author.id) === String(currentUser.id) ||
      (comment.author as { uuid?: string }).uuid === currentUser.uuid ||
      isAdmin ||
      isModerator)
  const initials = getInitials(comment.author.username)
  const profilePath = getProfilePath(realmSlug, comment.author.uuid ?? comment.author.id)

  useEffect(() => {
    if (!isEditing) setEditText(comment.text)
  }, [comment.id, comment.text, isEditing])

  // Закрываем режим редактирования после успешного обновления
  useEffect(() => {
    if (!isEditingPending && isEditing) {
      setIsEditing(false)
    }
  }, [isEditingPending, isEditing])

  const handleReplySubmit = () => {
    const trimmed = replyText.trim()
    if (!trimmed || trimmed.length > MAX_COMMENT_LENGTH) return
    onReplySubmit(trimmed, comment.id, comment.author.username)
    setReplyText('')
    setIsReplying(false)
  }

  const handleSaveEdit = () => {
    const trimmed = editText.trim()
    if (!trimmed || trimmed.length > MAX_COMMENT_LENGTH) return
    onEdit(comment.id, trimmed)
    // Не закрываем режим редактирования здесь - ждем успешного обновления
  }

  const handleEditKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      handleSaveEdit()
    }
    if (e.key === 'Escape') {
      setIsEditing(false)
      setEditText(comment.text)
    }
  }

  /** Shared props for all child CommentCards */
  const childProps = {
    currentUser,
    formatTime,
    navigate,
    getProfilePath,
    realmSlug,
    onReplySubmit,
    onEdit,
    onDelete,
    onReport,
    onReact,
    t,
    isReplyPending,
    isEditingPending,
    maxDepth,
  }

  const renderedReplies = showRepliesTree
    ? comment.replies.map((reply) => (
        <CommentCard
          key={reply.id}
          comment={reply}
          depth={atMaxDepth ? maxDepth : depth + 1}
          {...childProps}
        />
      ))
    : null

  /**
   * Two variants of the children container:
   *   inlineChildren  — rendered INSIDE the flex (needs mt-4 since there is no parent space-y at that point).
   *   siblingChildren — rendered as a React sibling; the parent's space-y already provides the gap,
   *                     so mt-4 is omitted to avoid double-spacing.
   * When deeper replies are hidden (depth 1, !deeperRepliesExpanded), show "N more replies" button instead.
   */
  const moreRepliesButtonBlock = showMoreRepliesButton ? (
    <div className="mt-4 -ml-2">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setDeeperRepliesExpanded(true)}
        className="h-7 gap-1 px-2 text-[11px] sm:text-xs text-muted-foreground/60 hover:text-foreground"
        aria-expanded={false}
        aria-label={t('article.moreReplies', { count: deeperCount })}
      >
        <Plus className="size-3.5" aria-hidden />
        <span>{t('article.moreReplies', { count: deeperCount })}</span>
      </Button>
    </div>
  ) : null

  const inlineChildren = showMoreRepliesButton
    ? moreRepliesButtonBlock
    : renderedReplies
      ? (
          <div className="mt-4 space-y-4 sm:space-y-5">{renderedReplies}</div>
        )
      : null

  const siblingChildren = renderedReplies ? (
    <div className="space-y-4 sm:space-y-5">{renderedReplies}</div>
  ) : null

  return (
    <>
      <article
        id={`comment-${comment.id}`}
        role="article"
        aria-label={t('article.commentBy', { username: comment.author.username })}
        className="group/comment"
      >
        <div className="flex gap-2.5 sm:gap-3">
          {/* Avatar + thread line */}
          <div className="flex flex-col items-center shrink-0">
            <Avatar className="size-7 sm:size-8 ring-2 ring-background">
              {comment.author.avatar_url ? (
                <AvatarImage src={comment.author.avatar_url} alt={comment.author.username} />
              ) : null}
              <AvatarFallback className="text-[10px] sm:text-[11px] font-semibold bg-secondary text-muted-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
            {/*
             * Thread-line when there are nested children or the "N more replies" button.
             * At max depth, replies are on the same level (siblings) — no vertical line.
             * Top margin matches the gap before replies (mt-4) and between replies (space-y-4)
             * so the line has consistent vertical spacing above and below.
             */}
            {showThreadLine && (
              <div className="mt-4 w-px flex-1 bg-border" />
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0 pb-0.5 -mt-1.5 sm:-mt-2">
            {/* Header */}
            <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5">
              <UserCardPopover
                user={{
                  id: String(comment.author.id),
                  uuid: (comment.author as { uuid?: string }).uuid,
                  username: comment.author.username,
                  avatar_url: comment.author.avatar_url,
                }}
              >
                <Link
                  to={profilePath}
                  onClick={(e) => e.stopPropagation()}
                  className="text-[13px] sm:text-sm font-semibold text-foreground truncate max-w-[140px] sm:max-w-none hover:underline"
                >
                  {comment.author.username}
                </Link>
              </UserCardPopover>
              <span className="text-[11px] sm:text-xs text-muted-foreground shrink-0 tabular-nums">
                {formatTime(comment.createdAt)}
              </span>
              <div className="ml-auto">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-6 p-0 rounded-[var(--radius-sm)] text-muted-foreground/50 hover:text-foreground sm:opacity-0 sm:group-hover/comment:opacity-100 sm:focus-within:opacity-100 transition-opacity"
                      aria-label={t('article.actions')}
                    >
                      <DotsThree size={14} />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuLabel className="px-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      @{(comment.author as { tag?: string }).tag ?? comment.author.username}
                    </DropdownMenuLabel>
                    <DropdownMenuItem
                      onClick={() => navigate(profilePath)}
                      className="flex items-center gap-2 px-2 py-2 text-sm"
                    >
                      <User className="h-3.5 w-3.5 text-muted-foreground" />
                      {t('article.profile')}
                    </DropdownMenuItem>
                    {isOwnComment && <DropdownMenuSeparator className="my-1" />}
                    {isOwnComment && (
                      <DropdownMenuItem onClick={() => setIsEditing(true)}>
                        <PencilSimple size={14} />
                        {t('common.edit')}
                      </DropdownMenuItem>
                    )}
                    {isOwnComment && <DropdownMenuSeparator className="my-1" />}
                    {isOwnComment && (
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => onDelete(comment.id)}
                      >
                        <Trash size={14} />
                        {t('common.delete')}
                      </DropdownMenuItem>
                    )}
                    {onReport && !isOwnComment && (
                      <>
                        <DropdownMenuSeparator className="my-1" />
                        <DropdownMenuItem onClick={() => onReport(comment.id)}>
                          <Flag className="size-3.5" />
                          {t('article.report')}
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* Body */}
            {isEditing ? (
              <div className="mt-1.5 space-y-2">
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value.slice(0, MAX_COMMENT_LENGTH))}
                  onKeyDown={handleEditKeyDown}
                  className="flex w-full rounded-md border border-input bg-card px-3 py-2 text-[13px] sm:text-sm leading-relaxed shadow-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/30 focus-visible:ring-2 outline-none resize-none min-h-[72px]"
                  aria-label={t('article.editComment')}
                  autoFocus
                />
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    onClick={handleSaveEdit}
                    disabled={!editText.trim() || isEditingPending}
                    className="h-7 px-3 text-[11px] sm:text-xs"
                  >
                    {isEditingPending ? t('common.saving') : t('common.save')}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setIsEditing(false)
                      setEditText(comment.text)
                    }}
                    disabled={isEditingPending}
                    className="h-7 px-2.5 text-[11px] sm:text-xs text-muted-foreground"
                  >
                    {t('common.cancel')}
                  </Button>
                </div>
              </div>
            ) : (
              <p className="mt-0.5 text-[13px] sm:text-sm text-foreground/90 whitespace-pre-wrap break-words leading-relaxed">
                {comment.replyToAuthor && (
                  <span className="inline-flex items-baseline mr-1">
                    <span className="rounded bg-primary/5 text-primary px-1 py-px text-[11px] sm:text-xs font-medium">
                      @{comment.replyToAuthor}
                    </span>
                  </span>
                )}
                {comment.text}
              </p>
            )}

            {/* Reactions: when there are pills, they're on first row; add reaction + Reply on second row */}
            {!isEditing && (
              <div className="mt-2.5">
                <ReactionBar
                  userReaction={comment.userReaction ?? null}
                  reactionCounts={comment.reactionCounts ?? {}}
                  onReact={(code) => onReact(comment.id, code)}
                  disabled={!currentUser}
                  showAddButton={!!currentUser}
                  stackWhenPills
                  actions={
                    currentUser ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1 px-2 rounded-[var(--radius-sm)] text-[11px] sm:text-xs font-normal text-muted-foreground/60 hover:text-foreground hover:bg-accent transition-colors shrink-0"
                        onClick={() => setIsReplying(!isReplying)}
                        aria-label={t('article.reply')}
                      >
                        <ChatCircle size={14} />
                        <span className="hidden sm:inline">{t('article.reply')}</span>
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            )}

            {/* Reply composer */}
            {isReplying && (
              <div className="mt-3">
                <div
                  className={cn(
                    'rounded-[var(--radius-lg)] border overflow-hidden transition-colors',
                    replyText.length > MAX_COMMENT_LENGTH ? 'border-destructive' : 'border-border/60'
                  )}
                >
                  <textarea
                    placeholder={t('article.writeReplyPlaceholder')}
                    className="w-full min-h-[72px] sm:min-h-[80px] resize-none bg-transparent px-4 pt-3 pb-3 text-[13px] sm:text-sm leading-relaxed break-words break-all whitespace-pre-wrap outline-none rounded-t-[var(--radius-lg)] placeholder:text-[13px] sm:placeholder:text-sm placeholder:text-muted-foreground"
                    value={replyText}
                    onChange={(e) => {
                      const v = e.target.value
                      if (v.length <= MAX_COMMENT_LENGTH) setReplyText(v)
                    }}
                    disabled={!currentUser}
                    maxLength={MAX_COMMENT_LENGTH}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault()
                        handleReplySubmit()
                      }
                    }}
                    aria-label={t('article.writeReplyPlaceholder')}
                  />
                  <div className="flex items-center justify-between gap-2 border-t border-border/50 pl-4 pr-2.5 py-2.5">
                    <span
                      className={cn(
                        'text-[11px] sm:text-xs tabular-nums',
                        replyText.length > MAX_COMMENT_LENGTH
                          ? 'text-destructive font-medium'
                          : 'text-muted-foreground'
                      )}
                    >
                      {replyText.length} / {MAX_COMMENT_LENGTH}
                    </span>
                    <div className="ml-auto flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setReplyText('')
                          setIsReplying(false)
                        }}
                        className="h-7 px-2 sm:px-3 text-[11px] sm:text-xs shrink-0 rounded-md"
                      >
                        {t('common.cancel')}
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleReplySubmit}
                        disabled={
                          !replyText.trim() ||
                          replyText.trim().length > MAX_COMMENT_LENGTH ||
                          isReplyPending
                        }
                        className="h-7 px-2 sm:px-3 text-[11px] sm:text-xs shrink-0 rounded-md"
                      >
                        {isReplyPending ? t('common.saving') : t('article.send')}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/*
             * Children INSIDE the flex — only when depth < maxDepth.
             * DOM nesting here is intentional: it creates visual indent and enables the thread-line.
             */}
            {!atMaxDepth && inlineChildren}
          </div>
        </div>
      </article>

      {/*
       * Children as React SIBLINGS — only when depth >= maxDepth (atMaxDepth).
       * Rendered outside the <article>'s flex container, so they share the same DOM level
       * as the current card. No additional avatar column is stacked → no extra visual indent.
       * Context is conveyed via the @replyToAuthor tag inside each child's body.
       */}
      {atMaxDepth && siblingChildren}
    </>
  )
}
