/**
 * Comments section for ArticlePage: list, form, replies, edit/delete, reactions.
 * Owns comment query, mutations, and local state; receives articleId, enableQuery, onAuthRequired, onReport.
 */
import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { MessageSquare } from 'lucide-react'
import { useRealmSlugOrDefault } from '@/hooks/useRealm'
import { getProfilePath, type RealmSlug } from '@/lib/realms'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getArticleComments,
  createComment,
  updateComment,
  deleteComment,
  reactToComment,
} from '@/api/comments'
import type { Comment as RemoteComment } from '@/api/comments'

/** Shape of the article-comments query data */
type ArticleCommentsQueryData = { comments: RemoteComment[]; meta?: { total?: number; start?: number; limit?: number } }
import { toast } from 'sonner'
import { useTranslation } from '@/hooks/useTranslation'
import { useAuthStore } from '@/stores/authStore'
import { useGamificationStore } from '@/stores/gamificationStore'
import { getErrorMessage } from '@/lib/getErrorMessage'
import { useRateLimitHandler } from '@/hooks/useRateLimitHandler'
import { useLocalCommentsStore, selectLocalComments } from '@/stores/localCommentsStore'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ResponsiveModal } from '@/components/ui/responsive-modal'
import { CommentCard } from './comments/CommentCard'
import { flattenCommentTree } from './comments/flattenCommentTree'
import { COMMENT_INDENT_PX } from './comments/constants'
import { useCommentMaxDepth } from '@/hooks/useCommentMaxDepth'
import { cn } from '@/lib/utils'

type CommentSource = 'remote' | 'local'

interface UnifiedComment extends RemoteComment {
  source: CommentSource
}

interface CommentNode extends UnifiedComment {
  replies: CommentNode[]
  replyToAuthor?: string
}

const MAX_COMMENT_LENGTH = 2000

export interface ArticleCommentsProps {
  articleId: string
  enableQuery: boolean
  onAuthRequired: () => void
  onReport?: (target: { type: 'comment'; id: string; label?: string }) => void
  dateDisplay?: 'relative' | 'absolute'
}

export function ArticleComments({
  articleId,
  enableQuery,
  onAuthRequired,
  onReport,
  dateDisplay = 'relative',
}: ArticleCommentsProps) {
  const navigate = useNavigate()
  const realmSlug = useRealmSlugOrDefault()
  const user = useAuthStore((s) => s.user)
  const registerActivity = useGamificationStore((s) => s.registerActivity)
  const { t, language } = useTranslation()
  const queryClient = useQueryClient()
  const handleRateLimitError = useRateLimitHandler()

  const [commentText, setCommentText] = useState('')
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null)
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set())

  const maxDepth = useCommentMaxDepth()
  const onToggleCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const commentInputRef = useRef<HTMLTextAreaElement | null>(null)

  const {
    data: commentsResponse,
    isLoading: isCommentsLoading,
    isRefetching: isCommentsRefetching,
  } = useQuery({
    queryKey: ['article-comments', articleId, user?.id],
    queryFn: () => getArticleComments(articleId),
    enabled: !!articleId && enableQuery,
    staleTime: 0,
    gcTime: 10 * 60 * 1000,
    refetchOnMount: true,
  })

  const localCommentsSelector = useMemo(() => selectLocalComments(articleId), [articleId])
  const localComments = useLocalCommentsStore(localCommentsSelector)

  const combinedComments = useMemo<UnifiedComment[]>(() => {
    const remote: UnifiedComment[] = (commentsResponse?.comments ?? []).map((comment) => ({
      ...comment,
      source: 'remote' as const,
    }))
    const local: UnifiedComment[] = localComments.map((comment) => ({
      id: comment.id,
      text: comment.text,
      createdAt: comment.createdAt,
      updatedAt: undefined,
      author: {
        id: comment.author.id,
        username: comment.author.username,
        avatar: comment.author.avatar,
      },
      parentId: comment.parentId ?? null,
      source: 'local' as const,
      likes: 0,
      dislikes: 0,
      userReaction: null,
    }))
    const merged = [...remote, ...local]
    return merged.sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    )
  }, [commentsResponse?.comments, localComments])

  const commentGraph = useMemo(() => {
    const nodes = new Map<string, CommentNode>()
    combinedComments.forEach((comment) => {
      nodes.set(comment.id, { ...comment, replies: [] })
    })
    const roots: CommentNode[] = []
    nodes.forEach((node) => {
      const parentId = node.parentId
      if (parentId && nodes.has(parentId)) {
        const parent = nodes.get(parentId)!
        node.replyToAuthor = parent.author.username
        parent.replies.push(node)
      } else {
        roots.push(node)
      }
    })
    const sortBranch = (branch: CommentNode[]) => {
      branch.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      branch.forEach((child) => sortBranch(child.replies))
    }
    sortBranch(roots)
    return { roots, lookup: nodes }
  }, [combinedComments])

  const commentTree = commentGraph.roots

  const flatList = useMemo(
    () => flattenCommentTree(commentTree as import('./comments/types').CommentNode[], collapsedIds),
    [commentTree, collapsedIds]
  )

  const formatRelativeTime = (date: string) => {
    const now = new Date()
    const past = new Date(date)
    const diffInMs = now.getTime() - past.getTime()
    const diffInSeconds = Math.floor(diffInMs / 1000)
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60))
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60))
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24))
    const diffInMonths = Math.floor(diffInDays / 30)
    const diffInYears = Math.floor(diffInDays / 365)
    if (diffInSeconds < 1) return t('time.justNow')
    if (diffInSeconds < 60) return t('time.secondsAgo', { count: diffInSeconds })
    if (diffInMinutes < 60) return t('time.minutesAgo', { count: diffInMinutes })
    if (diffInHours < 24) return t('time.hoursAgo', { count: diffInHours })
    if (diffInDays < 30) return t('time.daysAgo', { count: diffInDays })
    if (diffInMonths < 12) return t('time.monthsAgo', { count: diffInMonths })
    return t('time.yearsAgo', { count: diffInYears })
  }

  const formatCommentTimestamp = (date: string) =>
    dateDisplay === 'relative'
      ? formatRelativeTime(date)
      : new Date(date).toLocaleString(language === 'ru' ? 'ru-RU' : 'en-US', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })

  const ensureCommentAuth = () => {
    if (!user) {
      onAuthRequired()
      return false
    }
    return true
  }

  const createCommentMutation = useMutation({
    mutationFn: ({ text, parentId }: { text: string; parentId?: string | null }) =>
      createComment({ articleId, text, parentId: parentId || null }),
    onSuccess: (_newComment, variables) => {
      registerActivity('add_comment')
      if (!variables.parentId) setCommentText('')
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId, user?.id] })
      toast.success(t('article.commentSaved'))
    },
    onError: (error: unknown) => {
      if (handleRateLimitError(error)) return
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId, user?.id] })
      toast.error(getErrorMessage(error, t) || t('article.commentError'))
    },
  })

  const updateCommentMutation = useMutation({
    mutationFn: ({ commentId, text }: { commentId: string; text: string }) =>
      updateComment(commentId, { text }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId, user?.id] })
      toast.success(t('article.commentUpdated') || 'Комментарий обновлен')
    },
    onError: (error: unknown) => {
      if (handleRateLimitError(error)) return
      toast.error(getErrorMessage(error, t) || t('article.commentError'))
    },
  })

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) => deleteComment(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId, user?.id] })
      setDeletingCommentId(null)
      toast.success(t('article.commentDeleted') || 'Комментарий удален')
    },
    onError: (error: unknown) => {
      if (handleRateLimitError(error)) return
      toast.error(getErrorMessage(error, t) || t('article.commentError'))
    },
  })

  const reactCommentMutation = useMutation({
    mutationFn: ({ commentId, reaction }: { commentId: string; reaction: string }) =>
      reactToComment(commentId, reaction),
    onSuccess: (updatedComment) => {
      queryClient.setQueryData(
        ['article-comments', articleId, user?.id],
        (old: ArticleCommentsQueryData | undefined) => {
          if (!old?.comments) return old ?? { comments: [] }
          const updateCommentInList = (comments: RemoteComment[]): RemoteComment[] =>
            comments.map((comment) => {
              if (comment.id === updatedComment.id) {
                const existingParentId = comment.parentId !== undefined ? comment.parentId : null
                return {
                  ...updatedComment,
                  author: comment.author || updatedComment.author,
                  parentId: existingParentId,
                  createdAt: comment.createdAt || updatedComment.createdAt,
                  reactionCounts: updatedComment.reactionCounts,
                  userReaction: updatedComment.userReaction ?? null,
                  likes: updatedComment.likes,
                  dislikes: updatedComment.dislikes,
                }
              }
              return comment
            })
          return { ...old, comments: updateCommentInList(old.comments) }
        }
      );
    },
    onError: (error: unknown) => {
      if (handleRateLimitError(error)) return
      toast.error(getErrorMessage(error, t) || t('article.reactionError'))
    },
  })

  const handleCommentReaction = (commentId: string, code: string) => {
    if (!user) {
      onAuthRequired()
      return
    }
    reactCommentMutation.mutate({ commentId, reaction: code })
  }

  const handleConfirmDelete = () => {
    if (deletingCommentId) {
      deleteCommentMutation.mutate(deletingCommentId)
    }
  }

  const handleSubmitComment = () => {
    if (!ensureCommentAuth()) return
    const trimmedText = commentText.trim()
    if (!trimmedText) {
      toast.error(t('article.emptyComment'))
      return
    }
    if (trimmedText.length > MAX_COMMENT_LENGTH) {
      toast.error(t('article.commentTooLong') || 'Комментарий слишком длинный')
      return
    }
    createCommentMutation.mutate({ text: trimmedText, parentId: null })
  }

  const currentUserForCard = user
    ? { id: String(user.id), nickname: user.nickname, uuid: user.uuid }
    : null

  const commentsList = isCommentsLoading || isCommentsRefetching ? (
    <div className="space-y-4 sm:space-y-5">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex gap-2.5 sm:gap-3">
          <Skeleton className="h-7 w-7 sm:h-8 sm:w-8 rounded-full shrink-0" />
          <div className="flex-1 min-w-0 space-y-2 -mt-1.5 sm:-mt-2">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Skeleton className="h-3.5 w-24 sm:w-28" />
              <Skeleton className="h-3 w-14 sm:w-16" />
            </div>
            <Skeleton className="h-3.5 w-full max-w-[90%]" />
            <Skeleton className="h-3.5 w-full max-w-[70%]" />
            <div className="flex items-center gap-1.5 pt-0.5">
              <Skeleton className="h-6 w-14" />
              <Skeleton className="h-6 w-12" />
            </div>
          </div>
        </div>
      ))}
    </div>
  ) : combinedComments.length === 0 ? (
    <div className="rounded-lg border border-dashed border-border py-10 sm:py-12 text-center px-4">
      <MessageSquare className="mx-auto mb-2.5 size-6 sm:size-7 text-muted-foreground/30" aria-hidden />
      <p className="text-[13px] sm:text-sm text-muted-foreground/60 leading-relaxed">
        {t('article.noComments')} {t('article.beFirst')}
      </p>
    </div>
  ) : (
    <div className="space-y-4 sm:space-y-5">
      {flatList.map((item) => {
        const displayDepth = Math.min(item.depth, maxDepth)
        const parentIdForReply =
          item.depth >= maxDepth
            ? (item.node.parentId ?? item.node.id)
            : item.node.id
        return (
          <div
            key={item.node.id}
            style={{ marginLeft: displayDepth * COMMENT_INDENT_PX }}
          >
            <CommentCard
              comment={item.node as import('./comments/types').CommentNode}
              currentUser={currentUserForCard}
              formatTime={formatCommentTimestamp}
              navigate={navigate}
              getProfilePath={(realm, id) =>
                getProfilePath(realm as RealmSlug | null, String(id))
              }
              realmSlug={realmSlug}
              onReplySubmit={(text, parentId) =>
                createCommentMutation.mutate({ text, parentId })
              }
              onEdit={(commentId, text) =>
                updateCommentMutation.mutate({ commentId, text })
              }
              onDelete={setDeletingCommentId}
              onReport={
                onReport
                  ? (commentId) =>
                      onReport({ type: 'comment', id: commentId })
                  : undefined
              }
              onReact={handleCommentReaction}
              t={t}
              isReplyPending={createCommentMutation.isPending}
              displayDepth={displayDepth}
              replyCount={item.replyCount}
              isCollapsed={item.isCollapsed}
              onToggleCollapse={onToggleCollapse}
              parentIdForReply={parentIdForReply}
            />
          </div>
        )
      })}
    </div>
  )

  if (!enableQuery) {
    return (
      <div className="space-y-3 sm:space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{t('article.commentsSectionTitle')}</h2>
        <p className="text-sm text-muted-foreground">{t('article.scrollToLoadComments')}</p>
      </div>
    )
  }

  return (
    <section aria-label={t('article.commentsSectionTitle')} className="w-full">
      {/* Header */}
      <div className="flex items-center gap-2 mb-5 sm:mb-6">
        <h2 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
          {t('article.comments', { count: combinedComments.length })}
        </h2>
      </div>

      {/* Main composer — our block (0/2000, Отправить) */}
      <div className="mb-6 sm:mb-8">
        <div
          className={cn(
            'rounded-[var(--radius-lg)] border overflow-hidden transition-colors',
            commentText.length > MAX_COMMENT_LENGTH ? 'border-destructive' : 'border-border/60'
          )}
        >
          <textarea
            placeholder={user ? t('article.writeComment') : t('article.signInToComment')}
            className="min-h-[72px] sm:min-h-[80px] w-full resize-none bg-transparent px-4 pt-3 pb-3 text-[13px] sm:text-sm leading-relaxed outline-none rounded-t-[var(--radius-lg)] placeholder:text-[13px] sm:placeholder:text-sm placeholder:text-muted-foreground"
            value={commentText}
            onChange={(event) => {
              const value = event.target.value
              if (value.length <= MAX_COMMENT_LENGTH) setCommentText(value)
            }}
            disabled={!user}
            ref={commentInputRef}
            maxLength={MAX_COMMENT_LENGTH}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                handleSubmitComment()
              }
            }}
          />
          <div className="flex items-center justify-between gap-2 border-t border-border/50 px-4 py-2.5">
            <span
              className={cn('text-[11px] sm:text-xs tabular-nums', commentText.length > MAX_COMMENT_LENGTH ? 'text-destructive font-medium' : 'text-muted-foreground')}
              aria-hidden
            >
              {commentText.length} / {MAX_COMMENT_LENGTH}
            </span>
            <div className="ml-auto flex items-center gap-2">
              {user ? (
                <Button
                  onClick={handleSubmitComment}
                  disabled={!commentText.trim() || commentText.trim().length > MAX_COMMENT_LENGTH}
                  size="sm"
                  className="h-7 text-[11px] sm:text-xs px-3 shrink-0 rounded-md"
                >
                  {t('article.send')}
                </Button>
              ) : (
                <Button onClick={() => navigate('/auth')} size="sm" className="h-7 text-[11px] sm:text-xs px-3 shrink-0 rounded-md">
                  {t('auth.signIn')}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Divider — V0 */}
      {combinedComments.length > 0 && (
        <div className="border-t border-border mb-5 sm:mb-6" />
      )}

      {/* Comment list — V0: space-y-4 sm:space-y-5 */}
      {commentsList}

      <ResponsiveModal
        open={deletingCommentId !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingCommentId(null)
        }}
      >
        <ResponsiveModal.Content className="sm:max-w-md">
          <ResponsiveModal.Header>
            <ResponsiveModal.Title>{t('article.deleteComment') || 'Удалить комментарий'}</ResponsiveModal.Title>
            <ResponsiveModal.Description>
              {t('article.deleteCommentDescription') || 'Вы уверены, что хотите удалить этот комментарий? Это действие нельзя отменить.'}
            </ResponsiveModal.Description>
          </ResponsiveModal.Header>
          <ResponsiveModal.Footer className="sm:justify-end gap-2">
            <Button variant="outline" onClick={() => setDeletingCommentId(null)} disabled={deleteCommentMutation.isPending}>
              {t('common.cancel') || 'Отмена'}
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete} disabled={deleteCommentMutation.isPending}>
              {deleteCommentMutation.isPending ? t('common.deleting') || 'Удаление...' : t('common.delete') || 'Удалить'}
            </Button>
          </ResponsiveModal.Footer>
        </ResponsiveModal.Content>
      </ResponsiveModal>
    </section>
  );
}
