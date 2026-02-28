/**
 * Comment card aligned with V0: layout, dropdown, body, ReactionPill + EmojiPickerGrid, Reply/Collapse.
 * Only the reply composer block is our own (0/2000, Отмена, Отправить).
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  ChevronDown,
  ChevronUp,
  Flag,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  SmilePlus,
  Trash2,
  User,
} from 'lucide-react'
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import type { CommentNode } from './types'

type TFunction = (key: string, params?: Record<string, string | number>) => string

const MAX_COMMENT_LENGTH = 2000

/** After N nesting levels we reset visual hierarchy (Mangalib-style). Indent = depth % N. */
const HIERARCHY_RESET_AFTER_LEVELS = 5

/** All thread indent/line sizes use CSS var(--comment-thread-indent) and --comment-thread-line-bridge in index.css (rem, responsive). */

const EMOJI_CATEGORIES = [
  {
    label: 'Common',
    emojis: [
      { emoji: '\uD83D\uDC4D', label: 'thumbs up' },
      { emoji: '\uD83D\uDC4E', label: 'thumbs down' },
      { emoji: '\u2764\uFE0F', label: 'heart' },
      { emoji: '\uD83D\uDE02', label: 'laughing' },
      { emoji: '\uD83D\uDE2E', label: 'surprised' },
      { emoji: '\uD83D\uDE22', label: 'sad' },
    ],
  },
  {
    label: 'Hype',
    emojis: [
      { emoji: '\uD83D\uDD25', label: 'fire' },
      { emoji: '\uD83C\uDF89', label: 'party' },
      { emoji: '\uD83D\uDE4F', label: 'pray' },
      { emoji: '\uD83D\uDC40', label: 'eyes' },
      { emoji: '\uD83D\uDE80', label: 'rocket' },
      { emoji: '\u2705', label: 'check' },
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
                type="button"
                onClick={() => onPick(emoji)}
                className="flex items-center justify-center size-10 rounded-[var(--radius-sm)] hover:bg-accent active:scale-90 transition-all duration-100 cursor-pointer"
                aria-label={`React with ${label}`}
              >
                <span
                  className="text-[22px] leading-[0] pt-[2px] select-none"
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
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 h-[30px] px-2 rounded-[var(--radius-sm)] text-sm transition-all duration-100 select-none cursor-pointer active:scale-95',
        active
          ? 'bg-primary/[0.08] ring-1 ring-primary/20 text-foreground'
          : 'bg-secondary/80 text-muted-foreground hover:bg-secondary hover:text-foreground'
      )}
      aria-label={active ? 'Remove reaction' : `Add ${emoji} reaction`}
    >
      <span
        className="text-[17px] leading-[0] pt-[2px]"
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
  depth?: number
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
  depth = 0,
}: CommentCardProps) {
  const [isReplying, setIsReplying] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(comment.text)
  const [replyText, setReplyText] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)

  const hasReplies = comment.replies && comment.replies.length > 0
  const isOwnComment =
    currentUser &&
    (String(comment.author.id) === String(currentUser.id) ||
      (comment.author as { uuid?: string }).uuid === currentUser.uuid ||
      comment.author.username === currentUser.nickname)
  const initials = getInitials(comment.author.username)
  const profilePath = getProfilePath(realmSlug, comment.author.uuid ?? comment.author.id)

  // V0-style: reactions as { [emoji]: { count, hasReacted } }; we have reactionCounts + userReaction (emoji or code)
  const reactionEntries = (() => {
    const counts = comment.reactionCounts ?? {}
    return Object.entries(counts)
      .filter(([, c]) => c > 0)
      .map(([emoji, count]) => ({
        emoji,
        count,
        hasReacted: comment.userReaction === emoji,
      }))
  })()

  useEffect(() => {
    if (!isEditing) setEditText(comment.text)
  }, [comment.id, comment.text, isEditing])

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
    setIsEditing(false)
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

  const handleEmojiPick = (emoji: string) => {
    onReact(comment.id, emoji)
    setPickerOpen(false)
  }

  return (
    <article
      id={`comment-${comment.id}`}
      role="article"
      aria-label={t('article.commentBy', { username: comment.author.username })}
      className="group/comment"
    >
      <div className="flex gap-2.5 sm:gap-3">
        {/* Avatar + thread line — V0 */}
        <div className="flex flex-col items-center shrink-0">
          <div className="relative z-10">
            <Avatar className="size-7 sm:size-8 ring-2 ring-background">
              {comment.author.avatar ? (
                <AvatarImage src={comment.author.avatar} alt={comment.author.username} />
              ) : null}
              <AvatarFallback className="text-[10px] sm:text-[11px] font-semibold bg-secondary text-muted-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
          </div>
          {hasReplies && !isCollapsed && (() => {
            const nextDepth = depth + 1
            const willResetNext = nextDepth > 0 && nextDepth % HIERARCHY_RESET_AFTER_LEVELS === 0
            return (
              <div
                className={cn(
                  'mt-1.5 w-px bg-border/60',
                  willResetNext ? 'min-h-0' : 'flex-1'
                )}
                style={willResetNext ? { height: 'var(--comment-thread-line-bridge)' } : undefined}
              />
            )
          })()}
        </div>

        {/* Content — V0 */}
        <div className="flex-1 min-w-0 pb-0.5 -mt-1.5 sm:-mt-2">
          {/* Header row — V0 */}
          <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5">
            <span className="text-[13px] sm:text-sm font-semibold text-foreground truncate max-w-[140px] sm:max-w-none">
              {comment.author.username}
            </span>
            <span className="text-[11px] sm:text-xs text-muted-foreground shrink-0 tabular-nums">
              {formatTime(comment.createdAt)}
            </span>
            <div className="ml-auto">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="size-6 p-0 text-muted-foreground/50 hover:text-foreground sm:opacity-0 sm:group-hover/comment:opacity-100 sm:focus-within:opacity-100 transition-opacity"
                    aria-label={t('article.actions')}
                  >
                    <MoreHorizontal className="size-3.5" />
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
                      <Pencil className="size-3.5" />
                      {t('common.edit')}
                    </DropdownMenuItem>
                  )}
                  {isOwnComment && <DropdownMenuSeparator className="my-1" />}
                  {isOwnComment && (
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onDelete(comment.id)}
                    >
                      <Trash2 className="size-3.5" />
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

          {/* Body — V0 */}
          {isEditing ? (
            <div className="mt-1.5 space-y-2">
              <textarea
                value={editText}
                onChange={(e) =>
                  setEditText(e.target.value.slice(0, MAX_COMMENT_LENGTH))
                }
                onKeyDown={handleEditKeyDown}
                className="flex w-full rounded-md border border-input bg-card px-3 py-2 text-[13px] sm:text-sm leading-relaxed shadow-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/30 focus-visible:ring-2 outline-none resize-none min-h-[72px]"
                aria-label={t('article.editComment')}
                autoFocus
              />
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  onClick={handleSaveEdit}
                  disabled={!editText.trim()}
                  className="h-7 px-3 text-[11px] sm:text-xs"
                >
                  {t('common.save')}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setIsEditing(false)
                    setEditText(comment.text)
                  }}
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
                  <span className="rounded bg-primary/10 text-primary px-1 py-px text-[11px] sm:text-xs font-medium">
                    @{comment.replyToAuthor}
                  </span>
                </span>
              )}
              {comment.text}
            </p>
          )}

          {/* Reactions row — V0: only when there are reactions */}
          {!isEditing && reactionEntries.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {reactionEntries.map(({ emoji, count, hasReacted }) => (
                <ReactionPill
                  key={emoji}
                  emoji={emoji}
                  count={count}
                  active={hasReacted}
                  onClick={() => onReact(comment.id, emoji)}
                />
              ))}
              <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center justify-center size-[30px] rounded-[var(--radius-sm)] border border-dashed border-border/80 text-muted-foreground/40 hover:bg-secondary hover:text-muted-foreground hover:border-border transition-colors cursor-pointer"
                    aria-label={t('article.addReaction')}
                  >
                    <SmilePlus className="size-3.5" />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-auto p-0 rounded-[var(--radius-md)] shadow-lg"
                  sideOffset={6}
                >
                  <EmojiPickerGrid onPick={handleEmojiPick} />
                </PopoverContent>
              </Popover>
            </div>
          )}

          {/* Actions — V0: React (when no reactions), Reply, Collapse */}
          {!isEditing && (
            <div className="mt-1.5 flex items-center gap-0.5 -ml-2">
              {reactionEntries.length === 0 && (
                <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
className="h-7 gap-1 px-2 text-[11px] sm:text-xs text-muted-foreground/60 hover:text-foreground"
                    aria-label={t('article.addReaction')}
                    >
                      <SmilePlus className="size-3.5" />
                      <span className="hidden sm:inline">{t('article.react')}</span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="start"
className="w-auto p-0 rounded-[var(--radius-md)] shadow-lg"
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
                  className="h-7 gap-1 px-2 text-[11px] sm:text-xs text-muted-foreground/60 hover:text-foreground"
                  onClick={() => setIsReplying(!isReplying)}
                  aria-label={t('article.reply')}
                >
                  <MessageSquare className="size-3.5" />
                  <span className="hidden sm:inline">{t('article.reply')}</span>
                </Button>
              )}
              {hasReplies && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 text-[11px] sm:text-xs text-muted-foreground/60 hover:text-foreground"
                  onClick={() => setIsCollapsed(!isCollapsed)}
                  aria-expanded={!isCollapsed}
                  aria-label={
                    isCollapsed
                      ? t('article.showReplies', { count: comment.replies.length })
                      : t('article.collapse', { count: comment.replies.length })
                  }
                >
                  {isCollapsed ? (
                    <>
                      <ChevronDown className="size-3.5" />
                      <span className="sm:hidden tabular-nums">
                        {comment.replies.length}
                      </span>
                      <span className="hidden sm:inline">
                        {t('article.showReplies', { count: comment.replies.length })}
                      </span>
                    </>
                  ) : (
                    <>
                      <ChevronUp className="size-3.5" />
                      <span className="hidden sm:inline">{t('article.collapseLabel')}</span>
                    </>
                  )}
                </Button>
              )}
            </div>
          )}

          {/* Reply composer — our block (0/2000, Отмена, Отправить) */}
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
                <div className="flex items-center justify-between gap-2 border-t border-border/50 px-4 py-2.5">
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

          {/* Nested replies */}
          {hasReplies && !isCollapsed && (() => {
            const childDepth = depth + 1
            const needReset =
              childDepth > 0 &&
              childDepth % HIERARCHY_RESET_AFTER_LEVELS === 0

            if (needReset) {
              const isFirstReset = childDepth === HIERARCHY_RESET_AFTER_LEVELS
              const resetLevels = isFirstReset ? HIERARCHY_RESET_AFTER_LEVELS - 1 : HIERARCHY_RESET_AFTER_LEVELS
              const barLevels = isFirstReset ? HIERARCHY_RESET_AFTER_LEVELS - 2 : HIERARCHY_RESET_AFTER_LEVELS - 1

              return (
                <div
                  className="relative z-10 bg-background mt-4 sm:mt-5"
                  style={{
                    marginLeft: `calc(-1 * var(--comment-thread-indent) * ${resetLevels})`,
                  }}
                >
                  {/* Horizontal bar: connects the first vertical of the segment to the last vertical of the segment. */}
                  <div
                    className="absolute top-0 left-0 h-px bg-border/60"
                    style={{
                      width: `calc(var(--comment-thread-indent) * ${barLevels} + var(--comment-avatar-center))`,
                    }}
                    aria-hidden
                  />
                  <div className="pt-4 sm:pt-5 space-y-4 sm:space-y-5">
                    {comment.replies.map((reply) => (
                      <CommentCard
                        key={reply.id}
                        comment={reply}
                        currentUser={currentUser}
                        formatTime={formatTime}
                        navigate={navigate}
                        getProfilePath={getProfilePath}
                        realmSlug={realmSlug}
                        onReplySubmit={onReplySubmit}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        onReport={onReport}
                        onReact={onReact}
                        t={t}
                        isReplyPending={isReplyPending}
                        depth={childDepth}
                      />
                    ))}
                  </div>
                </div>
              )
            }

            return (
              <div className="mt-4 sm:mt-5 space-y-4 sm:space-y-5">
                {comment.replies.map((reply) => (
                  <CommentCard
                    key={reply.id}
                    comment={reply}
                    currentUser={currentUser}
                    formatTime={formatTime}
                    navigate={navigate}
                    getProfilePath={getProfilePath}
                    realmSlug={realmSlug}
                    onReplySubmit={onReplySubmit}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onReport={onReport}
                    onReact={onReact}
                    t={t}
                    isReplyPending={isReplyPending}
                    depth={childDepth}
                  />
                ))}
              </div>
            )
          })()}
        </div>
      </div>
    </article>
  )
}
