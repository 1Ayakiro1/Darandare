/**
 * Unified comments section for articles, posts, and discussions.
 * Same UI and behaviour everywhere: list, form, nested replies, edit/delete, reactions.
 */
import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ChatCircle } from '@phosphor-icons/react'
import { useRealmSlugOrDefault } from '@/hooks/useRealm'
import { getProfilePath, type RealmSlug } from '@/lib/realms'
import { supabase } from '@/lib/supabase'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getArticleComments,
  createComment,
  updateComment,
  deleteComment,
  reactToComment,
} from '@/api/comments'
import type { Comment as RemoteComment } from '@/api/comments'
import {
  getPostComments,
  createPostComment,
  updatePostComment,
  deletePostComment,
  reactToPostComment,
} from '@/api/posts'
import type { PostComment } from '@/types/post'
import {
  getDiscussionReplies,
  createReply,
  deleteReply,
  reactToReply,
} from '@/api/discussions'
import type { DiscussionReply } from '@/types/discussion'

/** Shape of the article-comments query data */
type ArticleCommentsQueryData = { comments: RemoteComment[]; meta?: { total?: number; start?: number; limit?: number } }
import { toast } from 'sonner'
import { useTranslation } from '@/hooks/useTranslation'
import { useAuthStore } from '@/stores/authStore'
import { useGamificationStore } from '@/stores/gamificationStore'
import { getErrorMessage } from '@/lib/getErrorMessage'
import { useRateLimitHandler } from '@/hooks/useRateLimitHandler'
import { useCommentMaxDepth } from '@/hooks/useCommentMaxDepth'
import { useLocalCommentsStore, selectLocalComments } from '@/stores/localCommentsStore'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ResponsiveModal } from '@/components/ui/responsive-modal'
import { CommentCard } from './comments/CommentCard'
import { cn } from '@/lib/utils'

export type CommentsEntityType = 'article' | 'post' | 'discussion'

type CommentSource = 'remote' | 'local'

interface UnifiedComment extends RemoteComment {
  source: CommentSource
}

interface CommentNode extends UnifiedComment {
  replies: CommentNode[]
  replyToAuthor?: string
}

const MAX_COMMENT_LENGTH = 2000

function postCommentToUnified(pc: PostComment): UnifiedComment {
  return {
    id: pc.id,
    text: pc.content,
    createdAt: pc.created_at,
    updatedAt: pc.updated_at,
    author: {
      id: pc.author.id,
      username: pc.author.username || '',
      avatar: pc.author.avatar_url ?? undefined,
      uuid: pc.author.id,
    },
    parentId: pc.parent_id ?? null,
    source: 'remote',
    likes: pc.likes_count ?? 0,
    dislikes: pc.dislikes_count ?? 0,
    userReaction: pc.user_reaction ?? null,
    reactionCounts: pc.reaction_counts ?? {},
  }
}

function discussionReplyToUnified(dr: DiscussionReply): UnifiedComment {
  return {
    id: dr.id,
    text: dr.content,
    createdAt: dr.created_at,
    updatedAt: dr.updated_at,
    author: {
      id: dr.author.id,
      username: dr.author.username || '',
      avatar: dr.author.avatar_url ?? undefined,
      uuid: dr.author.id,
    },
    parentId: dr.parent_id ?? null,
    source: 'remote',
    likes: dr.likes_count ?? 0,
    dislikes: dr.dislikes_count ?? 0,
    userReaction: dr.user_reaction ?? null,
    reactionCounts: dr.reaction_counts,
  }
}

export interface ArticleCommentsProps {
  /** Entity to attach comments to. For articles, use articleId (legacy) or entityType + entityId. */
  articleId?: string
  /** When set, entityId is required and comments are loaded from the corresponding API. */
  entityType?: CommentsEntityType
  entityId?: string
  enableQuery?: boolean
  onAuthRequired: () => void
  onReport?: (target: { type: 'comment'; id: string; label?: string }) => void
  /** Called after create/delete (and optionally refetch) for post/discussion so parent can update counts. */
  onCommentsChange?: () => void
  dateDisplay?: 'relative' | 'absolute'
}

export function ArticleComments({
  articleId: articleIdProp,
  entityType = 'article',
  entityId: entityIdProp,
  enableQuery = true,
  onAuthRequired,
  onReport,
  onCommentsChange,
  dateDisplay = 'relative',
}: ArticleCommentsProps) {
  // Для отладки в консоли браузера
  if (typeof window !== 'undefined') {
    (window as any).supabase = supabase
  }
  const entityId = entityIdProp ?? articleIdProp ?? ''
  const isArticle = entityType === 'article'
  const isPost = entityType === 'post'
  const isDiscussion = entityType === 'discussion'

  const navigate = useNavigate()
  const realmSlug = useRealmSlugOrDefault()
  const user = useAuthStore((s) => s.user)
  const registerActivity = useGamificationStore((s) => s.registerActivity)
  const { t, language } = useTranslation()
  const queryClient = useQueryClient()
  const handleRateLimitError = useRateLimitHandler()

  const [commentText, setCommentText] = useState('')
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null)

  const commentInputRef = useRef<HTMLTextAreaElement | null>(null)

  const articleCommentsQuery = useQuery({
    queryKey: ['article-comments', entityId, user?.id],
    queryFn: () => getArticleComments(entityId),
    enabled: isArticle && !!entityId && enableQuery,
    staleTime: 0,
    gcTime: 10 * 60 * 1000,
    refetchOnMount: true,
  })

  const postCommentsQuery = useQuery({
    queryKey: ['post-comments', entityId],
    queryFn: () => getPostComments(entityId),
    enabled: isPost && !!entityId && enableQuery,
    staleTime: 0,
    gcTime: 10 * 60 * 1000,
    refetchOnMount: true,
  })

  const discussionRepliesQuery = useQuery({
    queryKey: ['discussion-replies', entityId],
    queryFn: () => getDiscussionReplies(entityId),
    enabled: isDiscussion && !!entityId && enableQuery,
    staleTime: 0,
    gcTime: 10 * 60 * 1000,
    refetchOnMount: true,
  })

  const commentsResponse = articleCommentsQuery.data
  const isCommentsLoading =
    (isArticle && articleCommentsQuery.isLoading) ||
    (isPost && postCommentsQuery.isLoading) ||
    (isDiscussion && discussionRepliesQuery.isLoading)
  const isCommentsRefetching =
    (isArticle && articleCommentsQuery.isRefetching) ||
    (isPost && postCommentsQuery.isRefetching) ||
    (isDiscussion && discussionRepliesQuery.isRefetching)

  const localCommentsSelector = useMemo(
    () => (isArticle ? selectLocalComments(entityId) : () => []),
    [isArticle, entityId]
  )
  const localComments = useLocalCommentsStore(localCommentsSelector)

  const combinedComments = useMemo<UnifiedComment[]>(() => {
    if (isArticle) {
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
    }
    if (isPost) {
      const list = (postCommentsQuery.data ?? []).map(postCommentToUnified)
      return list.sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      )
    }
    if (isDiscussion) {
      const list = (discussionRepliesQuery.data ?? []).map(discussionReplyToUnified)
      return list.sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      )
    }
    return []
  }, [
    isArticle,
    isPost,
    isDiscussion,
    commentsResponse?.comments,
    localComments,
    postCommentsQuery.data,
    discussionRepliesQuery.data,
  ])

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

  const queryKey = isArticle
    ? ['article-comments', entityId, user?.id]
    : isPost
      ? ['post-comments', entityId]
      : ['discussion-replies', entityId]

  const createCommentMutation = useMutation({
    mutationFn: async ({ text, parentId }: { text: string; parentId?: string | null }) => {
      if (isArticle) return createComment({ articleId: entityId, text, parentId: parentId || null })
      if (isPost) return createPostComment(entityId, text, parentId ?? undefined).then(postCommentToUnified)
      if (isDiscussion) {
        const reply = await createReply(entityId, { content: text, parent_id: parentId ?? undefined })
        return discussionReplyToUnified(reply)
      }
      throw new Error('Unsupported entityType')
    },
    onSuccess: (_newComment, variables) => {
      registerActivity('add_comment')
      if (!variables.parentId) setCommentText('')
      queryClient.invalidateQueries({ queryKey })
      onCommentsChange?.()
      toast.success(t('article.commentSaved'))
    },
    onError: (error: unknown) => {
      if (handleRateLimitError(error)) return
      queryClient.invalidateQueries({ queryKey })
      toast.error(getErrorMessage(error, t) || t('article.commentError'))
    },
  })

  const updateCommentMutation = useMutation({
    mutationFn: async ({ commentId, text }: { commentId: string; text: string }) => {
      console.log('🔧 Updating comment:', { commentId, text })
      if (isArticle) {
        const result = await updateComment(commentId, { text })
        console.log('✅ Update result:', result)
        return result
      }
      if (isPost) return updatePostComment(commentId, text).then(postCommentToUnified)
      if (isDiscussion) return Promise.resolve(null as unknown as RemoteComment)
      throw new Error('Unsupported entityType')
    },
    onMutate: async ({ commentId, text }) => {
      const previous = queryClient.getQueryData<ArticleCommentsQueryData>(queryKey)
      if (!previous?.comments) return { previous }

      const updateOne = (comments: RemoteComment[]): RemoteComment[] =>
        comments.map((c) => {
          if (c.id !== commentId) return c
          return {
            ...c,
            text,
            updatedAt: new Date().toISOString(),
          }
        })

      queryClient.setQueryData<ArticleCommentsQueryData>(queryKey, {
        ...previous,
        comments: updateOne(previous.comments),
      })
      return { previous }
    },
    onSuccess: (updatedComment) => {
      console.log('🎉 Update success, updatedComment:', updatedComment)
      if ((isArticle || isPost) && updatedComment) {
        queryClient.setQueryData(
          queryKey,
          (old: ArticleCommentsQueryData | undefined) => {
            if (!old?.comments) return old ?? { comments: [] }
            const updateCommentInList = (comments: RemoteComment[]): RemoteComment[] =>
              comments.map((c) =>
                c.id === updatedComment.id
                  ? {
                      ...updatedComment,
                      author: c.author || updatedComment.author,
                      parentId: c.parentId,
                      createdAt: c.createdAt,
                    }
                  : c
              )
            const newData = { ...old, comments: updateCommentInList(old.comments) }
            console.log('🔄 Updated cache data:', newData.comments.find(c => c.id === updatedComment.id))
            return newData
          }
        )
      } else {
        console.log('🔄 Invalidating queries instead')
        queryClient.invalidateQueries({ queryKey })
      }
      toast.success(t('article.commentUpdated') || 'Комментарий обновлен')
    },
    onError: (error: unknown, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous)
      }
      if (handleRateLimitError(error)) return
      toast.error(getErrorMessage(error, t) || t('article.commentError'))
    },
  })

  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: string) => {
      if (isArticle) return deleteComment(commentId)
      if (isPost) return deletePostComment(commentId).then(() => true)
      if (isDiscussion) return deleteReply(commentId).then(() => true)
      throw new Error('Unsupported entityType')
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey })
      setDeletingCommentId(null)
      onCommentsChange?.()
      toast.success(t('article.commentDeleted') || 'Комментарий удален')
    },
    onError: (error: unknown) => {
      if (handleRateLimitError(error)) return
      toast.error(getErrorMessage(error, t) || t('article.commentError'))
    },
  })

  const reactCommentMutation = useMutation({
    mutationFn: async ({ commentId, reaction }: { commentId: string; reaction: string }) => {
      if (isArticle) return reactToComment(commentId, reaction)
      if (isPost) {
        const result = await reactToPostComment(commentId, reaction)
        return {
          id: commentId,
          text: '',
          createdAt: '',
          author: { id: '', username: '' },
          parentId: null,
          reactionCounts: result.reaction_counts,
          userReaction: result.user_reaction,
          likes: result.likes_count,
          dislikes: result.dislikes_count,
        } as RemoteComment
      }
      if (isDiscussion) {
        const result = await reactToReply(commentId, reaction)
        return {
          id: commentId,
          text: '',
          createdAt: '',
          author: { id: '', username: '' },
          parentId: null,
          reactionCounts: result.reaction_counts,
          userReaction: result.user_reaction,
          likes: result.likes_count,
          dislikes: result.dislikes_count,
        } as RemoteComment
      }
      throw new Error('Unsupported entityType')
    },
    onMutate: async ({ commentId, reaction }) => {
      const previous = queryClient.getQueryData<ArticleCommentsQueryData>(queryKey)
      if (!previous?.comments) return { previous }

      const updateOne = (comments: RemoteComment[]): RemoteComment[] =>
        comments.map((c) => {
          if (c.id !== commentId) return c
          const prevReaction = c.userReaction ?? null
          const newReaction = prevReaction === reaction ? null : reaction
          const counts = { ...(c.reactionCounts ?? {}) }
          if (prevReaction && counts[prevReaction] != null) {
            counts[prevReaction] = Math.max(0, (counts[prevReaction] ?? 0) - 1)
          }
          if (newReaction) {
            counts[newReaction] = (counts[newReaction] ?? 0) + 1
          }
          return {
            ...c,
            userReaction: newReaction,
            reactionCounts: counts,
          }
        })

      queryClient.setQueryData<ArticleCommentsQueryData>(queryKey, {
        ...previous,
        comments: updateOne(previous.comments),
      })
      return { previous }
    },
    onSuccess: (updatedComment) => {
      if ((isArticle || isPost) && updatedComment) {
        queryClient.setQueryData(
          queryKey,
          (old: ArticleCommentsQueryData | undefined) => {
            if (!old?.comments) return old ?? { comments: [] }
            const updateCommentInList = (comments: RemoteComment[]): RemoteComment[] =>
              comments.map((c) =>
                c.id === updatedComment.id
                  ? {
                      ...updatedComment,
                      author: c.author || updatedComment.author,
                      parentId: c.parentId,
                      createdAt: c.createdAt,
                    }
                  : c
              )
            return { ...old, comments: updateCommentInList(old.comments) }
          }
        )
      }
      if (isDiscussion) queryClient.invalidateQueries({ queryKey })
    },
    onError: (error: unknown, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous)
      }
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

  const displayRoots = commentTree
  const commentMaxDepth = useCommentMaxDepth()

  const currentUserForCard = user
    ? { id: String(user.id), username: user.username, uuid: user.uuid }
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
      <ChatCircle size={24} className="mx-auto mb-2.5 text-muted-foreground/30 sm:w-7 sm:h-7" aria-hidden />
      <p className="text-[13px] sm:text-sm text-muted-foreground/60 leading-relaxed">
        {t('article.noComments')} {t('article.beFirst')}
      </p>
                    </div>
                  ) : (
    <div className="space-y-4 sm:space-y-5">
      {displayRoots.map((root) => (
        <CommentCard
          key={root.id}
          comment={root}
          currentUser={currentUserForCard}
          formatTime={formatCommentTimestamp}
          navigate={navigate}
          getProfilePath={(realm, id) => getProfilePath(realm as RealmSlug | null, String(id))}
          realmSlug={realmSlug}
          onReplySubmit={(text, parentId) =>
            createCommentMutation.mutate({ text, parentId })
          }
          onEdit={
            isDiscussion
              ? () => {}
              : (commentId, text) => {
                  updateCommentMutation.mutate({ commentId, text })
                }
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
          isEditingPending={updateCommentMutation.isPending}
          maxDepth={commentMaxDepth}
        />
      ))}
        </div>
      )

  const sectionTitleLabel = isArticle
    ? t('article.commentsSectionTitle')
    : isPost
      ? t('community.comments')
      : t('community.replies')
  const commentsCountLabel =
    isArticle
      ? t('article.comments', { count: combinedComments.length })
      : isPost
        ? `${sectionTitleLabel} (${combinedComments.length})`
        : `${sectionTitleLabel} (${combinedComments.length})`
  const placeholder = user
    ? isArticle
      ? t('article.writeComment')
      : isPost
        ? t('community.writeComment')
        : t('community.writeReply')
    : isArticle
      ? t('article.signInToComment')
      : isPost
        ? t('community.loginToComment')
        : t('community.loginToReply')

  if (isArticle && !enableQuery) {
    return (
      <div className="space-y-3 sm:space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{sectionTitleLabel}</h2>
        <p className="text-sm text-muted-foreground">{t('article.scrollToLoadComments')}</p>
      </div>
    )
  }

  return (
    <section aria-label={sectionTitleLabel} className="w-full">
      {/* Header */}
      <div className="flex items-center gap-2 mb-5 sm:mb-6">
        <h2 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
          {commentsCountLabel}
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
            placeholder={placeholder}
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
          <div className="flex items-center justify-between gap-2 border-t border-border/50 pl-4 pr-2.5 py-2.5">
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
