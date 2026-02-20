/**
 * Comments section for ArticlePage: list, form, replies, edit/delete, reactions.
 * Owns comment query, mutations, and local state; receives articleId, enableQuery, onAuthRequired, onReport.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  CornerUpLeft,
  ChevronDown,
  ChevronRight,
  Minimize2,
  MoreHorizontal,
  User,
  Clock,
  CornerDownRight,
  Flag,
  Pencil,
  Trash2,
  Info,
} from 'lucide-react'
import {
  getArticleComments,
  createComment,
  updateComment,
  deleteComment,
  reactToComment,
} from '@/api/comments'
import type { Comment as RemoteComment } from '@/api/comments'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'
import { useAuthStore } from '@/stores/authStore'
import { useGamificationStore } from '@/stores/gamificationStore'
import { getErrorMessage } from '@/lib/getErrorMessage'
import { useRateLimitHandler } from '@/hooks/useRateLimitHandler'
import { useLocalCommentsStore, selectLocalComments } from '@/stores/localCommentsStore'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ResponsiveModal } from '@/components/ui/responsive-modal'
import { ReactionBar } from '@/components/ReactionBar'
import { cn } from '@/lib/utils'

type CommentSource = 'remote' | 'local'

interface UnifiedComment extends RemoteComment {
  source: CommentSource
}

interface CommentNode extends UnifiedComment {
  replies: CommentNode[]
}

const MAX_VISIBLE_STRIPE_DEPTH = 6
const STRIPE_WIDTH = 2
const STRIPE_GAP = 4
const BASE_COMMENT_PADDING_MOBILE = 12
const MAX_COMMENT_LENGTH = 2000
const STRIPE_CLASSNAMES = [
  'bg-border/50',
  'bg-border/45',
  'bg-border/40',
  'bg-border/35',
  'bg-border/30',
  'bg-border/25',
]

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
  const user = useAuthStore((s) => s.user)
  const registerActivity = useGamificationStore((s) => s.registerActivity)
  const { toast } = useToast()
  const { t, language } = useTranslation()
  const queryClient = useQueryClient()
  const handleRateLimitError = useRateLimitHandler()

  const [commentText, setCommentText] = useState('')
  const [isCommentInputFocused, setIsCommentInputFocused] = useState(false)
  const [activeReply, setActiveReply] = useState<{ parentId: string; parentAuthor: string } | null>(null)
  const [replyText, setReplyText] = useState('')
  const [highlightDepth, setHighlightDepth] = useState<number | null>(null)
  const [collapsedMap, setCollapsedMap] = useState<Record<string, boolean>>({})
  const [threadRootId, setThreadRootId] = useState<string | null>(null)
  const [infoComment, setInfoComment] = useState<CommentNode | null>(null)
  const [isInfoOpen, setIsInfoOpen] = useState(false)
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState('')
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null)

  const commentInputRef = useRef<HTMLTextAreaElement | null>(null)
  const replyInputRefs = useRef<Map<string, HTMLTextAreaElement>>(new Map())
  const editInputRefs = useRef<Map<string, HTMLTextAreaElement>>(new Map())
  const replyHighlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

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
    const parentById = new Map<string, string | null>()
    combinedComments.forEach((comment) => {
      nodes.set(comment.id, { ...comment, replies: [] })
      parentById.set(comment.id, comment.parentId ?? null)
    })
    const roots: CommentNode[] = []
    nodes.forEach((node) => {
      const parentId = node.parentId
      if (parentId && nodes.has(parentId)) {
        nodes.get(parentId)!.replies.push(node)
      } else {
        roots.push(node)
      }
    })
    const sortBranch = (branch: CommentNode[]) => {
      branch.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      branch.forEach((child) => sortBranch(child.replies))
    }
    sortBranch(roots)
    const depthById = new Map<string, number>()
    const descendantCountById = new Map<string, number>()
    let maxDepth = 0
    const computeMeta = (node: CommentNode, depth: number): number => {
      depthById.set(node.id, depth)
      maxDepth = Math.max(maxDepth, depth)
      let total = 0
      node.replies.forEach((child) => {
        total += 1 + computeMeta(child, depth + 1)
      })
      descendantCountById.set(node.id, total)
      return total
    }
    roots.forEach((root) => computeMeta(root, 0))
    return {
      roots,
      lookup: nodes,
      parentById,
      depthById,
      descendantCountById,
      maxDepth,
    }
  }, [combinedComments])

  const commentTree = commentGraph.roots
  const nodeLookup = commentGraph.lookup
  const parentById = commentGraph.parentById
  const depthById = commentGraph.depthById
  const descendantCountById = commentGraph.descendantCountById

  useEffect(() => {
    setCollapsedMap((prev) => {
      const next: Record<string, boolean> = {}
      nodeLookup.forEach((_, id) => {
        if (prev[id]) next[id] = true
      })
      return next
    })
    if (threadRootId && !nodeLookup.has(threadRootId)) {
      setThreadRootId(null)
    }
    return () => {
      if (replyHighlightTimeoutRef.current) {
        clearTimeout(replyHighlightTimeoutRef.current)
        replyHighlightTimeoutRef.current = null
      }
    }
  }, [nodeLookup, threadRootId])

  useEffect(() => {
    if (!activeReply?.parentId) return
    const target = replyInputRefs.current.get(activeReply.parentId)
    if (target) {
      requestAnimationFrame(() => {
        target.focus()
        target.selectionStart = target.selectionEnd = target.value.length
      })
    }
  }, [activeReply])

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
      if (variables.parentId) {
        setReplyText('')
        setActiveReply(null)
      } else {
        setCommentText('')
      }
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId, user?.id] })
      toast({
        title: t('article.commentSaved'),
        description: t('article.commentSavedDescription'),
      })
    },
    onError: (error: unknown) => {
      if (handleRateLimitError(error)) return
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId, user?.id] })
      toast({
        title: t('article.commentError') || 'Ошибка',
        description: getErrorMessage(error, t),
        variant: 'destructive',
      })
    },
  })

  const updateCommentMutation = useMutation({
    mutationFn: ({ commentId, text }: { commentId: string; text: string }) =>
      updateComment(commentId, { text }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId, user?.id] })
      toast({
        title: t('article.commentUpdated') || 'Комментарий обновлен',
        description: t('article.commentUpdatedDescription') || 'Комментарий успешно обновлен',
      })
    },
    onError: (error: unknown) => {
      if (handleRateLimitError(error)) return
      toast({
        title: t('article.commentError') || 'Ошибка',
        description: getErrorMessage(error, t),
        variant: 'destructive',
      })
    },
  })

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) => deleteComment(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId, user?.id] })
      setDeletingCommentId(null)
      toast({
        title: t('article.commentDeleted') || 'Комментарий удален',
        description: t('article.commentDeletedDescription') || 'Комментарий успешно удален',
      })
    },
    onError: (error: unknown) => {
      if (handleRateLimitError(error)) return
      toast({
        title: t('article.commentError') || 'Ошибка',
        description: getErrorMessage(error, t),
        variant: 'destructive',
      })
    },
  })

  const reactCommentMutation = useMutation({
    mutationFn: ({ commentId, reaction }: { commentId: string; reaction: string }) =>
      reactToComment(commentId, reaction),
    onSuccess: (updatedComment) => {
      queryClient.setQueryData(['article-comments', articleId, user?.id], (old: any) => {
        if (!old) return old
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
        return { ...old, comments: updateCommentInList(old.comments || []) }
      })
    },
    onError: (error: unknown) => {
      if (handleRateLimitError(error)) return
      toast({
        title: t('article.reactionError') || 'Ошибка',
        description: getErrorMessage(error, t),
        variant: 'destructive',
      })
    },
  })

  const handleCommentReaction = (commentId: string, code: string) => {
    if (!user) {
      onAuthRequired()
      return
    }
    reactCommentMutation.mutate({ commentId, reaction: code })
  }

  const handleCommentAction = (
    comment: CommentNode,
    action: 'report' | 'edit' | 'delete' | 'info'
  ) => {
    switch (action) {
      case 'report':
        if (onReport) {
          onReport({ type: 'comment', id: comment.id, label: comment.author.username })
        }
        break
      case 'edit':
        setEditingCommentId(comment.id)
        setEditingText(comment.text)
        setTimeout(() => {
          const textarea = editInputRefs.current.get(comment.id)
          if (textarea) {
            textarea.focus()
            textarea.setSelectionRange(textarea.value.length, textarea.value.length)
          }
        }, 0)
        break
      case 'delete':
        setDeletingCommentId(comment.id)
        break
      case 'info':
        setInfoComment(comment)
        setIsInfoOpen(true)
        break
    }
  }

  const handleSaveEdit = () => {
    if (!editingCommentId || !editingText.trim()) {
      toast({
        title: t('article.commentError') || 'Ошибка',
        description: t('article.commentEmpty') || 'Комментарий не может быть пустым',
        variant: 'destructive',
      })
      return
    }
    const trimmedText = editingText.trim()
    if (trimmedText.length > MAX_COMMENT_LENGTH) {
      toast({
        title: t('article.commentTooLong') || 'Комментарий слишком длинный',
        description: t('article.commentTooLongDescription', { maxLength: MAX_COMMENT_LENGTH }) || `Максимальная длина комментария: ${MAX_COMMENT_LENGTH} символов`,
        variant: 'destructive',
      })
      return
    }
    updateCommentMutation.mutate(
      { commentId: editingCommentId, text: trimmedText },
      {
        onSuccess: () => {
          setEditingCommentId(null)
          setEditingText('')
        },
      }
    )
  }

  const handleCancelEdit = () => {
    setEditingCommentId(null)
    setEditingText('')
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
      toast({
        title: t('article.emptyComment'),
        description: t('article.emptyCommentDescription'),
        variant: 'destructive',
      })
      return
    }
    if (trimmedText.length > MAX_COMMENT_LENGTH) {
      toast({
        title: t('article.commentTooLong') || 'Комментарий слишком длинный',
        description: t('article.commentTooLongDescription', { maxLength: MAX_COMMENT_LENGTH }) || `Максимальная длина комментария: ${MAX_COMMENT_LENGTH} символов`,
        variant: 'destructive',
      })
      return
    }
    createCommentMutation.mutate({ text: trimmedText, parentId: null })
  }

  const handleReplyClick = (commentId: string, authorName: string) => {
    if (!ensureCommentAuth()) return
    setActiveReply({ parentId: commentId, parentAuthor: authorName })
    setReplyText('')
  }

  const handleCancelReply = () => {
    setActiveReply(null)
    setReplyText('')
  }

  const handleSubmitReply = () => {
    if (!activeReply) return
    if (!ensureCommentAuth()) return
    const trimmedText = replyText.trim()
    if (!trimmedText) {
      toast({
        title: t('article.emptyComment'),
        description: t('article.emptyCommentDescription'),
        variant: 'destructive',
      })
      return
    }
    if (trimmedText.length > MAX_COMMENT_LENGTH) {
      toast({
        title: t('article.commentTooLong') || 'Комментарий слишком длинный',
        description: t('article.commentTooLongDescription', { maxLength: MAX_COMMENT_LENGTH }) || `Максимальная длина комментария: ${MAX_COMMENT_LENGTH} символов`,
        variant: 'destructive',
      })
      return
    }
    createCommentMutation.mutate({ text: trimmedText, parentId: activeReply.parentId })
  }

  const infoReactions = infoComment
    ? {
        score: (infoComment.likes || 0) - (infoComment.dislikes || 0),
        positive: infoComment.likes || 0,
        negative: infoComment.dislikes || 0,
        userReaction: infoComment.userReaction || null,
      }
    : undefined
  const infoParent = infoComment?.parentId ? nodeLookup.get(infoComment.parentId) : undefined

  const renderCommentThread = (
    nodes: CommentNode[],
    depth = 0,
    options: { showConnectors?: boolean; threadMode?: boolean } = {}
  ): JSX.Element[] => {
    const { showConnectors = true, threadMode = false } = options

    return nodes.flatMap((node) => {
      const initials = (node.author.username ?? 'U').slice(0, 2).toUpperCase()
      const commentDepth = depth
      const stripeCount = showConnectors ? Math.min(depth, MAX_VISIBLE_STRIPE_DEPTH) : 0
      const overflowDepth = Math.max(depth - MAX_VISIBLE_STRIPE_DEPTH, 0)
      const gutterWidth = stripeCount * (STRIPE_WIDTH + STRIPE_GAP)
      const paddingLeft = showConnectors
        ? depth > 0
          ? BASE_COMMENT_PADDING_MOBILE + gutterWidth
          : 0
        : depth > 0
          ? BASE_COMMENT_PADDING_MOBILE + depth * 8
          : 0

      const containerStyle: CSSProperties = {
        paddingLeft: paddingLeft ? `${paddingLeft}px` : undefined,
        boxSizing: 'border-box',
      }

      const matchesHighlightDepth = highlightDepth !== null ? commentDepth >= highlightDepth : false
      const isCollapsed = collapsedMap[node.id] ?? false
      const parentId = parentById.get(node.id) ?? null
      const parentNode = parentId ? nodeLookup.get(parentId) : undefined
      const replyDescendants = descendantCountById.get(node.id) ?? node.replies.length
      const isOwnComment = user
        ? String(node.author.id) === String(user.id) ||
          (node.author.uuid && String(node.author.uuid) === String(user.id)) ||
          (node.author.username && node.author.username === user.nickname)
        : false
      const isDimmedByDepth = highlightDepth !== null && commentDepth < highlightDepth
      const dimClass = isDimmedByDepth ? 'opacity-60' : undefined

      const commentElement = (
        <div
          key={`comment-${node.id}`}
          id={`comment-${node.id}`}
          className="relative space-y-3"
          style={containerStyle}
        >
          {showConnectors && stripeCount > 0 && (
            <div aria-hidden className="pointer-events-auto absolute left-0 top-0 bottom-0 flex">
              {Array.from({ length: stripeCount }).map((_, stripeIndex) => {
                const stripeDepth = stripeIndex + 1
                const stripeActive = highlightDepth !== null ? stripeDepth >= highlightDepth : true
                const isLastStripe = stripeIndex === stripeCount - 1
                return (
                  <span
                    key={`stripe-${node.id}-${stripeIndex}`}
                    className={cn(
                      'h-full cursor-pointer rounded-[var(--radius-xs)] transition-colors',
                      STRIPE_CLASSNAMES[stripeIndex % STRIPE_CLASSNAMES.length],
                      stripeActive ? 'hover:bg-border/70' : 'opacity-50'
                    )}
                    style={{
                      width: STRIPE_WIDTH,
                      marginRight: isLastStripe ? 0 : STRIPE_GAP,
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      setHighlightDepth((prev) => (prev === stripeDepth ? null : stripeDepth))
                    }}
                  />
                )
              })}
            </div>
          )}
          {overflowDepth > 0 && (
            <span className="pointer-events-none absolute left-0 top-2 inline-flex -translate-x-3 select-none rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              +{overflowDepth}
            </span>
          )}
          <Card className={cn('border-none bg-muted/[0.06] shadow-none transition-all duration-700 rounded-[var(--radius-md)]', dimClass)}>
            <CardContent className="pt-3 sm:pt-4 space-y-2 sm:space-y-3 p-3 sm:p-6">
              <div className="flex items-start gap-2 sm:gap-3">
                <button
                  onClick={() => navigate(`/profile/${node.author.uuid || node.author.id}`)}
                  className="hover:opacity-80 transition-opacity shrink-0"
                >
                  <Avatar className="h-7 w-7 sm:h-9 sm:w-9">
                    {node.author.avatar ? (
                      <AvatarImage src={node.author.avatar} alt={node.author.username} />
                    ) : null}
                    <AvatarFallback className="text-xs sm:text-sm">{initials}</AvatarFallback>
                  </Avatar>
                </button>
                <div className="flex-1 space-y-1.5 sm:space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <button
                      onClick={() => navigate(`/profile/${node.author.uuid || node.author.id}`)}
                      className="text-xs sm:text-sm font-semibold text-foreground hover:underline"
                    >
                      {node.author.username}
                    </button>
                    <span className="text-[10px] sm:text-xs text-muted-foreground">
                      {formatCommentTimestamp(node.createdAt)}
                    </span>
                    {matchesHighlightDepth && (
                      <Badge variant="outline" className="text-[9px] sm:text-[10px] uppercase tracking-wide px-1 py-0">
                        {t('article.depth')} {commentDepth}
                      </Badge>
                    )}
                  </div>
                  {parentNode && (
                    <div className="flex items-center gap-1 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          const anchor = document.getElementById(`comment-${parentNode.id}`)
                          if (anchor) {
                            anchor.scrollIntoView({ behavior: 'smooth', block: 'center' })
                            if (replyHighlightTimeoutRef.current) clearTimeout(replyHighlightTimeoutRef.current)
                            const parentDepth = depthById.get(parentNode.id) ?? null
                            setHighlightDepth(parentDepth)
                            replyHighlightTimeoutRef.current = setTimeout(() => {
                              setHighlightDepth((prev) => (prev === parentDepth ? null : prev))
                            }, 2500)
                          }
                        }}
                        className="text-[10px] sm:text-[11px] text-muted-foreground hover:text-foreground hover:underline transition-colors"
                      >
                        → @{parentNode.author.username}
                      </button>
                    </div>
                  )}
                  {editingCommentId === node.id ? (
                    <div className="space-y-2">
                      <div className="space-y-1.5">
                        <textarea
                          value={editingText}
                          onChange={(e) => {
                            const value = e.target.value
                            if (value.length <= MAX_COMMENT_LENGTH) setEditingText(value)
                          }}
                          ref={(el) => {
                            if (el) editInputRefs.current.set(node.id, el)
                            else editInputRefs.current.delete(node.id)
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') handleCancelEdit()
                            else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                              e.preventDefault()
                              handleSaveEdit()
                            }
                          }}
                          maxLength={MAX_COMMENT_LENGTH}
                          className={cn(
                            'w-full min-h-[80px] sm:min-h-[100px] rounded-[var(--radius-md)] border bg-background p-2 sm:p-3 text-xs sm:text-sm leading-relaxed break-words break-all whitespace-pre-wrap resize-none focus:outline-none focus:ring-2 focus:ring-ring',
                            editingText.length > MAX_COMMENT_LENGTH && 'border-destructive focus:ring-destructive'
                          )}
                          placeholder={t('article.editComment') || 'Редактировать комментарий...'}
                        />
                        <div className="flex items-center justify-between px-1">
                          <div className="text-[10px] sm:text-xs text-muted-foreground">
                            {editingText.length > MAX_COMMENT_LENGTH * 0.9 && (
                              <span
                                className={cn(
                                  'transition-colors',
                                  editingText.length > MAX_COMMENT_LENGTH ? 'text-destructive font-medium' : 'text-muted-foreground'
                                )}
                              >
                                {editingText.length > MAX_COMMENT_LENGTH
                                  ? t('article.commentExceedsLimit') || `Превышен лимит на ${editingText.length - MAX_COMMENT_LENGTH} символов`
                                  : t('article.commentApproachingLimit') || `Осталось ${MAX_COMMENT_LENGTH - editingText.length} символов`}
                              </span>
                            )}
                          </div>
                          <div
                            className={cn(
                              'text-[10px] sm:text-xs transition-colors',
                              editingText.length > MAX_COMMENT_LENGTH
                                ? 'text-destructive font-medium'
                                : editingText.length > MAX_COMMENT_LENGTH * 0.9
                                  ? 'text-orange-500'
                                  : 'text-muted-foreground'
                            )}
                          >
                            {editingText.length} / {MAX_COMMENT_LENGTH}
                          </div>
                        </div>
                      </div>
                      <div className="flex justify-end gap-1.5 sm:gap-2">
                        <Button variant="ghost" size="sm" onClick={handleCancelEdit} disabled={updateCommentMutation.isPending} className="h-7 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm">
                          {t('common.cancel') || 'Отмена'}
                        </Button>
                        <Button
                          size="sm"
                          onClick={handleSaveEdit}
                          disabled={updateCommentMutation.isPending || !editingText.trim() || editingText.trim().length > MAX_COMMENT_LENGTH}
                          className="h-7 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
                        >
                          {updateCommentMutation.isPending ? t('common.saving') || 'Сохранение...' : t('common.save') || 'Сохранить'}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words" style={{ wordBreak: 'normal', overflowWrap: 'break-word' }}>
                      {node.text}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
                <div className="flex flex-wrap items-center gap-1 sm:gap-2">
                  <Button variant="ghost" size="sm" className="gap-1 h-7 sm:h-9 px-2 sm:px-3 text-[10px] sm:text-xs" onClick={() => handleReplyClick(node.id, node.author.username)}>
                    <CornerUpLeft className="h-3 w-3 shrink-0" />
                    <span className="hidden sm:inline">{t('article.reply')}</span>
                  </Button>
                  {node.replies.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1 h-7 sm:h-9 px-2 sm:px-3 text-[10px] sm:text-xs"
                      onClick={() =>
                        setCollapsedMap((prev) => ({
                          ...prev,
                          [node.id]: !isCollapsed,
                        }))
                      }
                    >
                      {isCollapsed ? (
                        <>
                          <ChevronRight className="h-3 w-3" />
                          <span className="hidden sm:inline">{t('article.showReplies', { count: replyDescendants })}</span>
                          <span className="sm:hidden">{replyDescendants}</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3 w-3" />
                          <span className="hidden sm:inline">{t('article.collapse', { count: replyDescendants })}</span>
                          <span className="sm:hidden">{replyDescendants}</span>
                        </>
                      )}
                    </Button>
                  )}
                  {threadMode && threadRootId === node.id && (
                    <Button variant="ghost" size="sm" className="gap-1 h-7 sm:h-9 px-2 sm:px-3 text-[10px] sm:text-xs" onClick={() => setThreadRootId(null)}>
                      <Minimize2 className="h-3 w-3" />
                      <span className="hidden sm:inline">{t('article.exit')}</span>
                    </Button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-6 w-6 sm:h-7 sm:w-7" aria-label={t('article.actions')}>
                        <MoreHorizontal className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" sideOffset={8} className="w-60 rounded-[calc(var(--radius)*1.05)] border border-border/60 bg-popover/95 p-2 shadow-lg backdrop-blur">
                      <DropdownMenuLabel className="px-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        @{node.author.tag || node.author.username}
                      </DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => navigate(`/profile/${node.author.uuid || node.author.id}`)} className="flex items-center gap-2 px-2 py-2 text-sm">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{t('article.viewProfile')}</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem className="flex items-start gap-2 px-2 py-2 text-xs text-muted-foreground" disabled>
                        <Clock className="mt-0.5 h-3.5 w-3.5" />
                        <span>{formatCommentTimestamp(node.createdAt)}</span>
                      </DropdownMenuItem>
                      {node.replies.length > 0 && (!threadMode || node.id !== threadRootId) && (
                        <DropdownMenuItem onClick={() => setThreadRootId(node.id)} className="flex items-center gap-2 px-2 py-2 text-sm">
                          <CornerDownRight className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>{t('article.openThread')}</span>
                        </DropdownMenuItem>
                      )}
                      {!isOwnComment && user && <DropdownMenuSeparator className="my-1" />}
                      {!isOwnComment && user && onReport && (
                        <DropdownMenuItem onClick={() => handleCommentAction(node, 'report')} className="flex items-center gap-2 px-2 py-2 text-sm">
                          <Flag className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>{t('article.report')}</span>
                        </DropdownMenuItem>
                      )}
                      {isOwnComment && (
                        <>
                          <DropdownMenuItem onClick={() => handleCommentAction(node, 'edit')} className="flex items-center gap-2 px-2 py-2 text-sm">
                            <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>{t('common.edit')}</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleCommentAction(node, 'delete')}
                            className="flex items-center gap-2 px-2 py-2 text-sm text-destructive focus:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>{t('common.delete')}</span>
                          </DropdownMenuItem>
                        </>
                      )}
                      {user && <DropdownMenuSeparator className="my-1" />}
                      <DropdownMenuItem onClick={() => handleCommentAction(node, 'info')} className="flex items-center gap-2 px-2 py-2 text-sm">
                        <Info className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{t('article.info')}</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <ReactionBar
                    userReaction={node.userReaction ?? null}
                    reactionCounts={node.reactionCounts}
                    onReact={(code) => handleCommentReaction(node.id, code)}
                    disabled={!user || reactCommentMutation.isPending}
                    primaryReactionCode="heart"
                  />
                </div>
              </div>
              {activeReply?.parentId === node.id && (
                <div
                  className={cn(
                    'rounded-[var(--radius-lg)] border overflow-hidden transition-colors',
                    replyText.length > MAX_COMMENT_LENGTH ? 'border-destructive' : 'border-border/60'
                  )}
                >
                  <textarea
                    placeholder={user ? t('article.writeReplyPlaceholder') : t('article.signInToComment')}
                    className="w-full min-h-[72px] sm:min-h-[80px] resize-none bg-transparent px-4 pt-3 pb-3 text-sm leading-relaxed break-words break-all whitespace-pre-wrap outline-none rounded-t-[var(--radius-lg)] placeholder:text-sm placeholder:text-muted-foreground"
                    value={replyText}
                    onChange={(event) => {
                      const value = event.target.value
                      if (value.length <= MAX_COMMENT_LENGTH) setReplyText(value)
                    }}
                    disabled={!user}
                    ref={(el) => {
                      if (el) replyInputRefs.current.set(node.id, el)
                      else replyInputRefs.current.delete(node.id)
                    }}
                    maxLength={MAX_COMMENT_LENGTH}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault()
                        handleSubmitReply()
                      }
                    }}
                  />
                  <div className="flex items-center justify-between gap-2 border-t border-border/50 pl-4 pr-2 py-2">
                    <span
                      className={cn(
                        'text-[10px] sm:text-xs tabular-nums',
                        replyText.length > MAX_COMMENT_LENGTH ? 'text-destructive font-medium' : 'text-muted-foreground'
                      )}
                    >
                      {replyText.length} / {MAX_COMMENT_LENGTH}
                    </span>
                    <div className="ml-auto flex items-center gap-1.5">
                      <Button variant="ghost" size="sm" onClick={handleCancelReply} className="h-7 px-2 sm:px-3 text-xs shrink-0 rounded-[var(--radius-sm)]" style={{ borderRadius: 'var(--radius-sm)' }}>
                        {t('common.cancel')}
                      </Button>
                      {user ? (
                        <Button
                          size="sm"
                          onClick={handleSubmitReply}
                          disabled={!replyText.trim() || replyText.trim().length > MAX_COMMENT_LENGTH}
                          className="h-7 px-2 sm:px-3 text-xs shrink-0 rounded-[var(--radius-sm)]"
                          style={{ borderRadius: 'var(--radius-sm)' }}
                        >
                          {t('article.send')}
                        </Button>
                      ) : (
                        <Button size="sm" onClick={() => navigate('/auth')} className="h-7 px-2 sm:px-3 text-xs shrink-0 rounded-[var(--radius-sm)]" style={{ borderRadius: 'var(--radius-sm)' }}>
                          {t('auth.signIn')}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )

      if (node.replies.length === 0 || isCollapsed) {
        if (isCollapsed && node.replies.length > 0) {
          return [
            commentElement,
            <div key={`collapsed-${node.id}`} className="ml-3 sm:ml-4 text-[10px] sm:text-xs text-muted-foreground">
              {t('article.repliesHidden')}
            </div>,
          ]
        }
        return [commentElement]
      }
      return [commentElement, ...renderCommentThread(node.replies, depth + 1, { showConnectors, threadMode })]
    })
  }

  if (!enableQuery) {
    return (
      <div className="space-y-3 sm:space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{t('article.commentsSectionTitle')}</h2>
        <p className="text-sm text-muted-foreground">{t('article.scrollToLoadComments')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
        {t('article.comments', { count: combinedComments.length })}
      </h2>

      <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
        {threadRootId && nodeLookup.has(threadRootId) && (
          <div className="flex flex-1 flex-wrap items-center justify-end gap-2 text-xs">
            <span className="text-muted-foreground">{t('article.threadFocus')}:</span>
            <div className="flex flex-wrap items-center gap-1">
              {(() => {
                const chain: CommentNode[] = []
                let cursor: string | null = threadRootId
                while (cursor) {
                  const node = nodeLookup.get(cursor)
                  if (!node) break
                  chain.unshift(node)
                  cursor = parentById.get(cursor) ?? null
                }
                return chain.map((node, index) => (
                  <div key={`crumb-${node.id}`} className="flex items-center gap-1">
                    <button
                      type="button"
                      className={cn(
                        'rounded-full border border-border/60 bg-background px-2 py-0.5 text-[11px] font-medium transition hover:bg-surface-hover hover:text-foreground',
                        node.id === threadRootId && 'border-primary/40 text-primary'
                      )}
                      onClick={() => {
                        setThreadRootId(node.id)
                        navigate(`/profile/${node.author.uuid || node.author.id}`)
                      }}
                    >
                      @{node.author.tag || node.author.username}
                    </button>
                    {index !== chain.length - 1 && <span className="text-muted-foreground/60">/</span>}
                  </div>
                ))
              })()}
            </div>
            <Button variant="ghost" size="sm" className="h-7 rounded-[var(--radius-sm)] px-2 text-xs" onClick={() => setThreadRootId(null)}>
              {t('article.exitFocus')}
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-3 sm:space-y-4">
        <div
          className={cn(
            'rounded-[var(--radius-lg)] border overflow-hidden transition-colors',
            commentText.length > MAX_COMMENT_LENGTH ? 'border-destructive' : 'border-border/60'
          )}
        >
          <textarea
            placeholder={user ? t('article.writeComment') : t('article.signInToComment')}
            className="min-h-[72px] sm:min-h-[80px] w-full resize-none bg-transparent px-4 pt-3 pb-3 text-sm leading-relaxed outline-none rounded-t-[var(--radius-lg)] placeholder:text-sm placeholder:text-muted-foreground"
            value={commentText}
            onChange={(event) => {
              const value = event.target.value
              if (value.length <= MAX_COMMENT_LENGTH) setCommentText(value)
            }}
            onFocus={() => setIsCommentInputFocused(true)}
            onBlur={() => setIsCommentInputFocused(false)}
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
          <div className="flex items-center justify-between gap-2 border-t border-border/50 pl-4 pr-2 py-2">
            <span
              className={cn('text-xs tabular-nums', commentText.length > MAX_COMMENT_LENGTH ? 'text-destructive font-medium' : 'text-muted-foreground')}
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
                  className="h-7 text-xs px-3 shrink-0 rounded-[var(--radius-sm)]"
                  style={{ borderRadius: 'var(--radius-sm)' }}
                >
                  {t('article.send')}
                </Button>
              ) : (
                <Button onClick={() => navigate('/auth')} size="sm" className="h-7 text-xs px-3 shrink-0 rounded-[var(--radius-sm)]" style={{ borderRadius: 'var(--radius-sm)' }}>
                  {t('auth.signIn')}
                </Button>
              )}
            </div>
          </div>
        </div>

        <Separator />

        {isCommentsLoading || isCommentsRefetching ? (
          <div className="space-y-3 sm:space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-2 sm:space-y-3">
                <div className="flex items-start gap-2 sm:gap-3">
                  <Skeleton className="h-7 w-7 sm:h-9 sm:w-9 rounded-[var(--radius-sm)] shrink-0" />
                  <div className="flex-1 space-y-1.5 sm:space-y-2 min-w-0">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <Skeleton className="h-3 sm:h-4 w-20 sm:w-24" />
                      <Skeleton className="h-2.5 sm:h-3 w-12 sm:w-16" />
                    </div>
                    <Skeleton className="h-3 sm:h-4 w-full" />
                    <Skeleton className="h-3 sm:h-4 w-3/4" />
                    <div className="flex items-center gap-2 sm:gap-4 pt-1">
                      <Skeleton className="h-5 sm:h-6 w-12 sm:w-16" />
                      <Skeleton className="h-5 sm:h-6 w-16 sm:w-20" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : combinedComments.length === 0 ? (
          <div className="py-8 sm:py-12 text-center text-xs sm:text-sm text-muted-foreground">
            {t('article.noComments')} {t('article.beFirst')}
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {renderCommentThread(
              threadRootId && nodeLookup.has(threadRootId) ? [nodeLookup.get(threadRootId)!] : commentTree,
              0,
              {
                showConnectors: !(threadRootId && nodeLookup.has(threadRootId)),
                threadMode: !!(threadRootId && nodeLookup.has(threadRootId)),
              }
            )}
          </div>
        )}
      </div>

      <ResponsiveModal
        open={isInfoOpen && !!infoComment}
        onOpenChange={(open) => {
          setIsInfoOpen(open)
          if (!open) setInfoComment(null)
        }}
      >
        <ResponsiveModal.Content className="sm:max-w-lg">
          <ResponsiveModal.Header className="space-y-1.5">
            <ResponsiveModal.Title>{t('article.commentInfo')}</ResponsiveModal.Title>
            <ResponsiveModal.Description>{t('article.commentInfoDescription')}</ResponsiveModal.Description>
          </ResponsiveModal.Header>
          {infoComment && (
            <div className="space-y-5">
              <div className="flex items-start gap-3 rounded-[calc(var(--radius)*1.1)] border border-border/60 bg-muted/30 p-3">
                <button onClick={() => navigate(`/profile/${infoComment.author.uuid || infoComment.author.id}`)} className="hover:opacity-80 transition-opacity">
                  <Avatar className="h-10 w-10">
                    {infoComment.author.avatar ? <AvatarImage src={infoComment.author.avatar} alt={infoComment.author.username} /> : null}
                    <AvatarFallback>
                      {infoComment.author.username
                        .split(' ')
                        .map((word) => word[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </button>
                <div className="space-y-1">
                  <button onClick={() => navigate(`/profile/${infoComment.author.uuid || infoComment.author.id}`)} className="text-sm font-semibold text-foreground hover:underline">
                    @{infoComment.author.username}
                  </button>
                  <p className="text-xs text-muted-foreground">
                    {formatCommentTimestamp(infoComment.createdAt)} · ID {infoComment.id}
                  </p>
                  {infoParent && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <span>{t('article.replyTo', { username: '' })}</span>
                      <button onClick={() => navigate(`/profile/${infoParent.author.uuid || infoParent.author.id}`)} className="hover:underline">
                        {infoParent.author.username}
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t('article.commentText')}</p>
                <div className="rounded-[calc(var(--radius)*1.1)] border border-border/60 bg-background/70 p-3 text-sm leading-relaxed break-words" style={{ wordBreak: 'normal', overflowWrap: 'break-word' }}>
                  {infoComment.text}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[calc(var(--radius)*1.1)] border border-border/60 bg-muted/25 p-3">
                  <p className="text-xs text-muted-foreground">{t('article.source')}</p>
                  <p className="text-sm font-medium text-foreground">{infoComment.source === 'local' ? t('article.localStorage') : t('article.source')}</p>
                </div>
                <div className="rounded-[calc(var(--radius)*1.1)] border border-border/60 bg-muted/25 p-3">
                  <p className="text-xs text-muted-foreground">{t('article.replies')}</p>
                  <p className="text-sm font-medium text-foreground">{infoComment.replies.length}</p>
                </div>
                <div className="rounded-[calc(var(--radius)*1.1)] border border-border/60 bg-muted/25 p-3">
                  <p className="text-xs text-muted-foreground">{t('article.reactions')}</p>
                  <p className="text-sm font-medium text-foreground">{infoReactions?.score ?? 0}</p>
                  <p className="text-xs text-muted-foreground">
                    +{infoReactions?.positive ?? 0} / -{infoReactions?.negative ?? 0}
                  </p>
                </div>
              </div>
            </div>
          )}
          <ResponsiveModal.Footer className="sm:justify-end">
            <Button variant="ghost" onClick={() => setIsInfoOpen(false)}>
              {t('common.close')}
            </Button>
          </ResponsiveModal.Footer>
        </ResponsiveModal.Content>
      </ResponsiveModal>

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
    </div>
  )
}
