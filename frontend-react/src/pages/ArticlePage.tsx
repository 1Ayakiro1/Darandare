
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router'
import { useCommunityBasePath, useRealmSlugOrDefault, useRealmId } from '@/hooks/useRealm'
import { useAdminRole } from '@/hooks/useAdminRole'
import { getProfilePath } from '@/lib/realms'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Calendar,
  Clock,
  Share,
  Bookmark,
  Check,
  CaretLeft,
  DotsThree,
  Plus,
  Flag,
  PencilSimple,
  Trash,
  Link as LinkIcon,
  Eye,
  MagnifyingGlassPlus,
  Gear,
  ArrowsOut,
  Crop,
  SquaresFour,
  ArrowCounterClockwise,
  X,
  FolderPlus,
  CheckCircle,
  XCircle,
} from '@phosphor-icons/react'
import { getArticle, deleteArticle, deleteArticleAsAdmin, incrementArticleViews, getArticleFromListCache } from '@/api/articles'
import { adminPanelApi } from '@/api/adminPanel'
import { useArticleReactionMutation } from '@/hooks/useArticleReactionMutation'
import { normalizeR2Url } from '@/lib/r2-url-helper'
import { queryKeys } from '@/lib/queryConstants'
import type { Article } from '@/types/article'
import { useAuthStore } from '@/stores/authStore'
import { useGamificationStore } from '@/stores/gamificationStore'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { getHttpStatus } from '@/lib/errors'
import { getErrorMessage } from '@/lib/getErrorMessage'
import { useRateLimitHandler } from '@/hooks/useRateLimitHandler'
import { useScrollToComment } from '@/hooks/useScrollToComment'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { MOBILE_BREAKPOINT } from '@/lib/constants'
import { sanitizeHtml } from '@/lib/sanitize'

import { AccountSheet } from '@/components/AccountSheet'
import { addBookmark, removeBookmark, isBookmarked } from '@/api/bookmarks'
import { getMyCollections, getCollectionIdsContainingArticle, createCollection, addArticleToCollection, removeArticleFromCollection } from '@/api/collections'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { ResponsiveModal } from '@/components/ui/responsive-modal'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { AuthRequiredDialog } from '@/components/AuthRequiredDialog'
import { ReactionBar } from '@/components/ReactionBar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { motion } from 'motion/react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useAppShell } from '@/components/app-shell/AppShellContext'
import { logger } from '@/lib/logger'
import { removeFromPersistentCache } from '@/lib/queryCache'
import { BlockNoteArticleViewer } from '@/components/BlockNoteArticleViewer'
import { ReportDialog, type ReportTargetType } from '@/components/ReportDialog'
import { ArticleSharePanel, ArticleComments } from '@/components/article-page'

export default function ArticlePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const communityBase = useCommunityBasePath()
  const realmSlug = useRealmSlugOrDefault()
  const realmId = useRealmId()

  // Scroll to top when opening an article
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  useScrollToComment()

  const user = useAuthStore((s) => s.user)
  const registerActivity = useGamificationStore((s) => s.registerActivity)
  const { t, language } = useTranslation()
  const queryClient = useQueryClient()
  const { setPageTitle, setLeftActions, setRightActions } = useAppShell()
  const handleRateLimitError = useRateLimitHandler()

  const [isShareOpen, setIsShareOpen] = useState(false)
  const [shareUrl, setShareUrl] = useState('')
  const [isDeleteArticleDialogOpen, setIsDeleteArticleDialogOpen] = useState(false)
  const [deleteReason, setDeleteReason] = useState('')
  const [modRejectOpen, setModRejectOpen] = useState(false)
  const [modRejectReason, setModRejectReason] = useState('')
  const [isAuthRequiredDialogOpen, setIsAuthRequiredDialogOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState<{ type: ReportTargetType; id: string; label?: string } | null>(null)
  const articleContentRef = useRef<HTMLDivElement | null>(null)
  const shouldLoadComments = true
  const [previewZoomOpen, setPreviewZoomOpen] = useState(false)
  const [coverAspectRatio, setCoverAspectRatio] = useState<number | null>(null)
  const [articleSettingsOpen, setArticleSettingsOpen] = useState(false)
  const [addToCollectionOpen, setAddToCollectionOpen] = useState(false)

  const [newCollectionTitle, setNewCollectionTitle] = useState('')
  const [newCollectionDescription, setNewCollectionDescription] = useState('')
  const [showCreateCollectionForm, setShowCreateCollectionForm] = useState(false)
  // 'overlay' = info on top of image, 'classic' = info below image. Defaults for SSR; sync from localStorage in useEffect to avoid hydration mismatch (#418).
  const [headerStyle, setHeaderStyle] = useState<'overlay' | 'classic'>('overlay')
  const [editedStyle, setEditedStyle] = useState<'underline' | 'icon'>('underline')
  const [contentWidth, setContentWidth] = useState<'narrow' | 'standard' | 'wide'>('wide')
  const [previewStyle, setPreviewStyle] = useState<'original' | 'contain' | 'cover' | 'fade'>('contain')
  const [dateDisplay, setDateDisplay] = useState<'relative' | 'absolute'>('relative')
  const [isDisplaySettingsMobile, setIsDisplaySettingsMobile] = useState(false)

  useEffect(() => {
    setHeaderStyle((localStorage.getItem('articleHeaderStyle') as 'overlay' | 'classic') || 'overlay')
    setEditedStyle((localStorage.getItem('articleEditedStyle') as 'underline' | 'icon') || 'underline')
    setContentWidth((localStorage.getItem('articleContentWidth') as 'narrow' | 'standard' | 'wide') || 'wide')
    setPreviewStyle((localStorage.getItem('articlePreviewStyle') as 'original' | 'contain' | 'cover' | 'fade') || 'contain')
    setDateDisplay((localStorage.getItem('articleDateDisplay') as 'relative' | 'absolute') || 'relative')
    setIsDisplaySettingsMobile(window.innerWidth < 768)
  }, [])
  useEffect(() => {
    const handleResize = () => setIsDisplaySettingsMobile(window.innerWidth < 768)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)
  // На мобилках всегда «Под картинкой»; на десктопе — выбор пользователя
  const effectiveHeaderStyle = isMobile ? 'classic' : headerStyle

  const handleResetDisplaySettings = useCallback(() => {
    setHeaderStyle('overlay')
    setContentWidth('standard')
    setEditedStyle('underline')
    setDateDisplay('relative')
    setPreviewStyle('contain')
  }, [])

  // Save preferences
  useEffect(() => {
    localStorage.setItem('articleHeaderStyle', headerStyle)
  }, [headerStyle])

  useEffect(() => {
    localStorage.setItem('articleEditedStyle', editedStyle)
  }, [editedStyle])

  useEffect(() => {
    localStorage.setItem('articleContentWidth', contentWidth)
  }, [contentWidth])

  useEffect(() => {
    localStorage.setItem('articlePreviewStyle', previewStyle)
  }, [previewStyle])

  useEffect(() => {
    localStorage.setItem('articleDateDisplay', dateDisplay)
  }, [dateDisplay])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setShareUrl(window.location.href)
    }
  }, [])

  const cachedArticle = useMemo(
    () => (id ? getArticleFromListCache(queryClient, id) : null),
    [queryClient, id]
  )

  // Всегда запрашиваем полную статью (getArticle), чтобы контент гарантированно подгружался. Из списка показываем кэш как placeholder до прихода полных данных.
  const { data: article, isLoading, error } = useQuery({
    queryKey: queryKeys.article(id!, user?.id?.toString()),
    queryFn: () => getArticle(id as string),
    enabled: !!id,
    placeholderData: cachedArticle ?? undefined,
    staleTime: 2 * 60 * 1000, // Уменьшаем время до 2 минут для более свежих данных
    gcTime: 30 * 60 * 1000, // Уменьшаем до 30 минут
    refetchOnMount: true,
    retry: (failureCount, err: any) => {
      const status = getHttpStatus(err)
      if (status === 404) return false
      if (status != null && status >= 400 && status < 500) return false
      return failureCount < 2 // Уменьшаем количество попыток
    },
    retryDelay: (attemptIndex) => Math.min(500 * 2 ** attemptIndex, 5000), // Уменьшаем задержку между попытками
  })

  // Синхронизируем views из загруженной статьи во все кэши (лента, for-you, trending)
  // Чтобы карточки показывали актуальное количество просмотров
  useEffect(() => {
    if (!article?.id || article.views == null) return
    const articleViews = article.views

    // Обновляем кэш списка статей (лента, хаб, профиль)
    queryClient.setQueriesData<{ data: Article[]; total: number }>(
      { queryKey: queryKeys.articlesPrefix(), exact: false },
      (old) => {
        if (!old?.data) return old
        const idx = old.data.findIndex((a) => a.id === article.id)
        if (idx === -1) return old
        if (old.data[idx].views === articleViews) return old // уже актуально
        const list = [...old.data]
        list[idx] = { ...list[idx], views: articleViews }
        return { ...old, data: list }
      }
    )
    // Обновляем кэш for-you ленты
    queryClient.setQueriesData<any>(
      { predicate: (q) => q.queryKey[0] === 'for-you' },
      (old: any) => {
        if (!old?.data) return old
        const idx = old.data.findIndex((item: any) => item.type === 'article' && item.data?.id === article.id)
        if (idx === -1) return old
        if (old.data[idx].data?.views === articleViews) return old
        const list = [...old.data]
        list[idx] = { ...list[idx], data: { ...list[idx].data, views: articleViews } }
        return { ...old, data: list }
      }
    )
    // Обновляем кэш trending-articles
    queryClient.setQueriesData<any>(
      { predicate: (q) => q.queryKey[0] === 'trending-articles-snapshot' },
      (old: any) => {
        if (!old?.data) return old
        const idx = old.data.findIndex((a: any) => a.id === article.id)
        if (idx === -1) return old
        if (old.data[idx].views === articleViews) return old
        const list = [...old.data]
        list[idx] = { ...list[idx], views: articleViews }
        return { ...old, data: list }
      }
    )
  }, [article?.id, article?.views, queryClient])

  const effectiveArticle = article
  // Один пустой параграф от slateToBlockNote([]) не считаем контентом — иначе кэш списка (без content) даёт hasRealContent=true и показываются действия до загрузки тела.
  const blocks = (article as any)?.blockNoteBlocks
  const hasNonEmptyBlocks =
    Array.isArray(blocks) &&
    blocks.length > 0 &&
    (blocks.length > 1 ||
      (() => {
        const b = blocks[0]
        return (b?.content?.length ?? 0) > 0 || (b?.children?.length ?? 0) > 0
      })())
  const hasRealContent =
    (typeof article?.content === 'string' && article.content.trim().length > 0) ||
    hasNonEmptyBlocks ||
    ((article as any)?.contentJSON?.content?.length ?? 0) > 0
  const contentLoading = !!article && !hasRealContent

  const DEFAULT_ARTICLE_BANNER = '/nothing_image_preview.png'
  const ERROR_ARTICLE_IMAGE = '/load_preview_error.png'

  const previewSrc = useMemo(() => {
    if (!article) return null
    const raw =
      (article as any).previewImage ?? (article as any).preview_image ?? null
    return normalizeR2Url(raw) ?? null
  }, [article])

  useEffect(() => {
    setCoverAspectRatio(null)
  }, [previewSrc])

  useDocumentTitle(effectiveArticle?.title)

  // Drive TopBar title (back button from AppShellTopBar when !leftActions)
  useEffect(() => {
    setPageTitle(article?.title ?? t('article.pageTitle'))
    
    const isFromNews = location.state?.fromNews
    
    if (isFromNews) {
      setLeftActions(
        <Button
          variant="ghost"
          size="icon"
          className="h-10 min-h-[44px] min-w-[44px] shrink-0 rounded-md active:scale-[0.98] active:opacity-90 mr-2"
          onClick={() => navigate(`${communityBase}/more`)}
          aria-label={t('common.back')}
        >
          <CaretLeft size={24} weight="bold" className="shrink-0" aria-hidden />
        </Button>
      )
    } else {
      setLeftActions(null)
    }

    return () => {
      setPageTitle(null)
      setLeftActions(null)
      setRightActions(null)
    }
  }, [article?.title, t, setPageTitle, setLeftActions, setRightActions, location.state, navigate, communityBase])

  const viewedArticleIdRef = useRef<Set<string>>(new Set())
  useEffect(() => {
    if (!article || !id) return
    if (viewedArticleIdRef.current.has(id)) return
    viewedArticleIdRef.current.add(id)

    const timer = setTimeout(() => {
      incrementArticleViews(article.id, user?.id?.toString())
        .then((actualViews) => {
          if (actualViews === null) return
          const nextViews = actualViews
          // Обновляем кэш детали статьи
          queryClient.setQueryData<Article>(queryKeys.article(id!, user?.id?.toString()), { ...article, views: nextViews })
          // Обновляем кэш списка статей (лента, хаб, профиль)
          queryClient.setQueriesData<{ data: Article[]; total: number }>(
            { queryKey: queryKeys.articlesPrefix(), exact: false },
            (old) => {
              if (!old?.data) return old
              const idx = old.data.findIndex((a) => a.id === id)
              if (idx === -1) return old
              const list = [...old.data]
              list[idx] = { ...list[idx], views: nextViews }
              return { ...old, data: list }
            }
          )
          // Обновляем кэш for-you ленты
          queryClient.setQueriesData<any>(
            { predicate: (q) => q.queryKey[0] === 'for-you' },
            (old: any) => {
              if (!old?.data) return old
              const idx = old.data.findIndex((item: any) => item.type === 'article' && item.data?.id === id)
              if (idx === -1) return old
              const list = [...old.data]
              list[idx] = { ...list[idx], data: { ...list[idx].data, views: nextViews } }
              return { ...old, data: list }
            }
          )
          // Обновляем кэш trending-articles
          queryClient.setQueriesData<any>(
            { predicate: (q) => q.queryKey[0] === 'trending-articles-snapshot' },
            (old: any) => {
              if (!old?.data) return old
              const idx = old.data.findIndex((a: any) => a.id === id)
              if (idx === -1) return old
              const list = [...old.data]
              list[idx] = { ...list[idx], views: nextViews }
              return { ...old, data: list }
            }
          )
        })
        .catch((err) => logger.warn('[ArticlePage] Failed to increment views:', err))
    }, 10000)

    return () => clearTimeout(timer)
  }, [article?.id, id, user?.id?.toString(), article, queryClient])

  const authorName = useMemo(
    () =>
      article?.author?.username?.trim() ||
      (article as any)?.author_username ||
      (article as any)?.username ||
      'User',
    [article?.author?.username, article?.id]
  )

  // Просмотр засчитывается в useEffect выше (стр.295) через incrementArticleViews

  // Рефетчим статью и комментарии после загрузки пользователя, чтобы получить userReaction
  useEffect(() => {
    if (user?.id && id) {
      // Небольшая задержка, чтобы убедиться, что пользователь полностью загружен
      const timeoutId = setTimeout(() => {
        const articleData = queryClient.getQueryData(['article', id, user.id]) as any
        const commentsData = queryClient.getQueryData(['article-comments', id, user.id]) as any
        
        // Рефетчим статью, если:
        // 1. Данных нет
        // 2. userReaction не определен (undefined) - значит данные были загружены до загрузки пользователя
        // 3. Или если статья была загружена без userId в queryKey (старая версия кеша)
        const articleDataWithoutUser = queryClient.getQueryData(['article', id]) as any
        // Проверяем, была ли статья загружена с userId - если нет, нужно рефетчить
        const wasLoadedWithUser = articleData && 'userReaction' in articleData
        const needsArticleRefetch = !articleData || 
          !wasLoadedWithUser ||
          (!!articleDataWithoutUser && !articleData)
        // Рефетчим комментарии только если они уже загружены (пользователь долистал), чтобы подтянуть userReaction
        const needsCommentsRefetch = !!commentsData
        
        if (needsArticleRefetch) {
          // Инвалидируем старый кеш без userId и рефетчим с userId
          queryClient.invalidateQueries({ queryKey: queryKeys.article(id!, undefined) })
          queryClient.refetchQueries({ queryKey: queryKeys.article(id!, user.id?.toString()) })
        }
        
        if (needsCommentsRefetch) {
          queryClient.refetchQueries({ queryKey: ['article-comments', id, user.id?.toString()] })
        }
      }, 100) // Небольшая задержка для стабилизации
      
      return () => clearTimeout(timeoutId)
    }
  }, [user?.id?.toString(), id, queryClient])

  // Обработка кнопок копирования кода
  useEffect(() => {
    if (!article || !articleContentRef.current) return

    const handleCopyCode = async (button: HTMLElement) => {
      const codeBlock = button.closest('.code-block-wrapper')
      if (!codeBlock) return

      const codeElement = codeBlock.querySelector('code')
      if (!codeElement) return

      // Получаем текст из code элемента (учитываем HTML entities)
      const codeContent = codeElement.textContent || codeElement.innerText || ''

      try {
        await navigator.clipboard.writeText(codeContent)
        
        // Показываем иконку "галочка"
        const copyIcon = button.querySelector('.copy-icon')
        const checkIcon = button.querySelector('.check-icon')
        
        if (copyIcon && checkIcon) {
          copyIcon.classList.add('hidden')
          checkIcon.classList.remove('hidden')
          
          setTimeout(() => {
            copyIcon.classList.remove('hidden')
            checkIcon.classList.add('hidden')
          }, 2000)
        }
      } catch (err) {
        logger.warn('Failed to copy code:', err)
      }
    }

    // Добавляем обработчики для всех кнопок копирования
    // Используем setTimeout, чтобы убедиться, что HTML уже отрендерен
    const timeoutId = setTimeout(() => {
      const copyButtons = articleContentRef.current?.querySelectorAll('.code-block-copy-btn')
      copyButtons?.forEach((button) => {
        const handler = (e: Event) => {
          e.preventDefault()
          e.stopPropagation()
          handleCopyCode(button as HTMLElement)
        }
        button.addEventListener('click', handler)
        
        // Сохраняем обработчик для последующего удаления
        ;(button as any)._copyHandler = handler
      })
    }, 100)

    return () => {
      clearTimeout(timeoutId)
      // Очищаем обработчики при размонтировании
      const copyButtons = articleContentRef.current?.querySelectorAll('.code-block-copy-btn')
      copyButtons?.forEach((button) => {
        const handler = (button as any)._copyHandler
        if (handler) {
          button.removeEventListener('click', handler)
          delete (button as any)._copyHandler
        }
      })
    }
  }, [article])


  const reactMutation = useArticleReactionMutation(article?.id || id!, { currentArticle: article ?? undefined })

  const handleReaction = (reaction: string) => {
    if (!user) {
      setIsAuthRequiredDialogOpen(true)
      return
    }
    if (!article) {
      toast.warning(t('article.wait'), {
        description: t('article.waitDescription'),
      })
      return
    }
    reactMutation.mutate(
      { reaction },
      {
        onError: (error: unknown) => {
          if (handleRateLimitError(error)) return
          toast.error(t('article.reactionError') || 'Ошибка', {
            description: getErrorMessage(error, t),
          })
        },
      }
    )
  }

  // Check if article is bookmarked (стабильный строковый id для ключа кеша)
  const articleIdStr = article?.id != null ? String(article.id) : undefined
  const { data: isSaved = false, isFetched: bookmarkFetched } = useQuery({
    queryKey: ['bookmark', articleIdStr, user?.id?.toString()],
    queryFn: () => (articleIdStr ? isBookmarked(articleIdStr) : Promise.resolve(false)),
    enabled: !!articleIdStr && !!user,
    staleTime: 30 * 1000, // Кешируем на 30 секунд
    refetchOnMount: false, // Не обновляем при монтировании для скорости
    refetchOnWindowFocus: false, // Не обновляем при фокусе для скорости
    gcTime: 2 * 60 * 1000, // Кешируем 2 минуты
  })

  // Bookmark mutation
  const bookmarkMutation = useMutation({
    mutationFn: async ({ articleId, currentlySaved }: { articleId: string; currentlySaved: boolean }) => {
      if (currentlySaved) {
        return await removeBookmark(articleId)
      } else {
        return await addBookmark(articleId)
      }
    },
    onMutate: async ({ currentlySaved, articleId }) => {
      // Optimistic update: сразу обновляем состояние в кеше
      const queryKey = ['bookmark', articleId, user?.id?.toString()]
      await queryClient.cancelQueries({ queryKey })
      const previousValue = queryClient.getQueryData(queryKey) ?? false
      // Инвертируем текущее состояние
      const newValue = !currentlySaved
      queryClient.setQueryData(queryKey, newValue)
      return { previousValue, queryKey, newValue }
    },
    onSuccess: async (_data, variables, context) => {
      const queryKey = ['bookmark', variables.articleId, user?.id?.toString()]
      const newValue = context?.newValue ?? !variables.currentlySaved

      if (variables.currentlySaved === false) registerActivity('add_bookmark')
      
      // Инвалидируем список закладок для обновления на странице ReadingList
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
      
      // Устанавливаем новое значение в кеш для немедленного обновления UI
      queryClient.setQueryData(queryKey, newValue)
      
      // Также обновляем кеш для конкретной статьи, если она есть
      queryClient.invalidateQueries({ queryKey: queryKeys.article(variables.articleId, user?.id?.toString()), refetchType: 'none' })
    },
    onError: (error, _variables, context) => {
      // Откатываем optimistic update при ошибке
      logger.error('[Bookmark] Mutation error:', error)
      if (context?.previousValue !== undefined && context?.queryKey) {
        queryClient.setQueryData(context.queryKey, context.previousValue)
      }
    },
  })
  // Add to collection dialog: fetch user's collections when dialog opens
  const { data: myCollections = [] } = useQuery({
    queryKey: ['collections'],
    queryFn: getMyCollections,
    enabled: !!user && addToCollectionOpen,
    staleTime: 2 * 60 * 1000,
  })
  // Collection IDs that contain this article (for "Save to" button accent state)
  const { data: collectionIdsContainingArticle = [], isFetched: collectionsContainingFetched } = useQuery({
    queryKey: ['collections-containing-article', articleIdStr, user?.id?.toString()],
    queryFn: () => (articleIdStr ? getCollectionIdsContainingArticle(articleIdStr) : Promise.resolve([])),
    enabled: !!user && !!articleIdStr,
    staleTime: 60 * 1000, // Кешируем на 1 минуту
    refetchOnMount: false, // Не обновляем при монтировании для скорости
  })
  // Показываем «сохранено» только после успешного ответа запросов, чтобы не светить кнопку из кеша другой статьи
  const isInReadingListOrCollection =
    (bookmarkFetched && isSaved) || (collectionsContainingFetched && collectionIdsContainingArticle.length > 0)
  const addToCollectionMutation = useMutation({
    mutationFn: ({ collectionId, articleId }: { collectionId: string; articleId: string }) =>
      addArticleToCollection(collectionId, articleId),
    onSuccess: (_, { articleId }) => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      queryClient.invalidateQueries({ queryKey: ['collections-containing-article', articleId] })
      setAddToCollectionOpen(false)
      toast.success(t('collections.addedToCollection'))
    },
    onError: (error: unknown, variables) => {
      const err = error as { code?: string; message?: string }
      const isDuplicate = err?.code === '23505' || (typeof err?.message === 'string' && err.message.includes('duplicate key'))
      if (isDuplicate) {
        queryClient.invalidateQueries({ queryKey: ['collections'] })
        queryClient.invalidateQueries({ queryKey: ['collections-containing-article', variables.articleId] })
        setAddToCollectionOpen(false)
        toast.info(t('collections.alreadyInCollection'))
        return
      }
      if (handleRateLimitError(error)) return
      logger.error('Add to collection failed', error)
      toast.error(t('common.error'), {
        description: getErrorMessage(error, t),
      })
    },
  })
  const removeFromCollectionMutation = useMutation({
    mutationFn: ({ collectionId, articleId }: { collectionId: string; articleId: string }) =>
      removeArticleFromCollection(collectionId, articleId),
    onSuccess: (_, { articleId }) => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      queryClient.invalidateQueries({ queryKey: ['collections-containing-article', articleId] })
      toast.success(t('collections.removedFromCollection'))
    },
    onError: (error) => {
      if (handleRateLimitError(error)) return
      logger.error('Remove from collection failed', error)
      toast.error(t('common.error'), {
        description: t('collections.removeError'),
      })
    },
  })
  const createCollectionMutation = useMutation({
    mutationFn: (payload: { title: string; description?: string }) => createCollection(payload),
    onSuccess: async (newColl) => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      if (article?.id) {
        queryClient.invalidateQueries({ queryKey: ['collections-containing-article', article.id] })
        addToCollectionMutation.mutate({ collectionId: newColl.id, articleId: article.id })
      }
      setNewCollectionTitle('')
      setNewCollectionDescription('')
      setShowCreateCollectionForm(false)
    },
    onError: (error) => {
      if (handleRateLimitError(error)) return
      logger.error('Create collection failed', error)
      toast.error(t('common.error'), {
        description: getErrorMessage(error, t),
      })
    },
  })
  const handleAddToCollection = (collectionId: string) => {
    if (!article?.id) return
    addToCollectionMutation.mutate({ collectionId, articleId: article.id })
  }
  const handleCreateCollectionAndAdd = () => {
    const title = newCollectionTitle.trim()
    if (!title) return
    createCollectionMutation.mutate({
      title,
      description: newCollectionDescription.trim() || undefined,
    })
  }

  // КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Защита от спама - debounce и проверка isPending
  const bookmarkTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  
  // Очищаем таймер при размонтировании
  useEffect(() => {
    return () => {
      if (bookmarkTimeoutRef.current) {
        clearTimeout(bookmarkTimeoutRef.current)
      }
    }
  }, [])
  
  const handleBookmark = useCallback(() => {
    // Если мутация уже выполняется, игнорируем клик
    if (bookmarkMutation.isPending) {
      return
    }

    // Очищаем предыдущий таймер, если он есть
    if (bookmarkTimeoutRef.current) {
      clearTimeout(bookmarkTimeoutRef.current)
      bookmarkTimeoutRef.current = null
    }

    // Debounce: ждем 300ms перед выполнением
    bookmarkTimeoutRef.current = setTimeout(() => {
    if (!user) {
      toast.warning(t('article.authRequired'), {
          description: t('article.authRequiredToBookmark'),
      })
        navigate('/auth')
      return
    }

      if (!article?.id) {
    toast.warning(t('article.wait'), {
          description: t('article.waitDescription'),
      })
      return
    }

      // КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Сохраняем текущее состояние ДО optimistic update
    const wasSaved = isSaved

      bookmarkMutation.mutate(
        { articleId: article.id, currentlySaved: wasSaved },
        {
          onSuccess: () => {
            // Используем сохраненное значение wasSaved для правильного toast
    toast.success(wasSaved ? t('article.removedFromBookmarks') : t('article.savedToBookmarks'), {
      description: wasSaved
                ? t('article.removedFromBookmarksDescription')
                : t('article.savedToBookmarksDescription'),
            })
          },
          onError: (error) => {
            if (handleRateLimitError(error)) {
              return
            }
            logger.error('Failed to toggle bookmark:', error)
            toast.error(t('common.error'), {
              description: t('article.bookmarkError'),
            })
          },
        }
      )
    }, 300)
  }, [user, article?.id, isSaved, bookmarkMutation, navigate, t, toast])

  const { isAdmin, isModerator } = useAdminRole();

  const isAuthor = !!(
    user &&
    article?.author &&
    ((article.author.id != null && String(article.author.id) === String(user.id)) ||
      (article.author.uuid && String(article.author.uuid) === String(user?.uuid)) ||
      (article.author.username && user.username && article.author.username === user.username))
  )
  const isAdminDeleting = !isAuthor && (isAdmin || isModerator)
  const isPendingReview = article?.moderationStatus === 'pending_review'
  const canModerate = (isAdmin || isModerator) && isPendingReview

  const handleApproveArticle = useCallback(async () => {
    if (!article?.id) return
    try {
      await adminPanelApi('moderation.approve', { content_type: 'article', content_id: String(article.id) })
      toast.success(t('admin.moderation.approved'))
      // Инвалидируем все кэши, связанные со статьями
      queryClient.invalidateQueries({ queryKey: queryKeys.article(id!, undefined) })
      queryClient.invalidateQueries({ queryKey: queryKeys.articlesPrefix() })
      queryClient.invalidateQueries({ queryKey: queryKeys.forYou() })
      queryClient.invalidateQueries({ queryKey: queryKeys.trendingArticlesSnapshotPrefix() })
      queryClient.invalidateQueries({ queryKey: ['user-articles-formatted'] })
      queryClient.invalidateQueries({ queryKey: ['user-articles-stats'] })
    } catch (e: any) {
      toast.error(e?.message || t('common.error'))
    }
  }, [article?.id, id, queryClient, t])

  const handleRejectArticle = useCallback(async (reason: string) => {
    if (!article?.id) return
    try {
      await adminPanelApi('moderation.reject', { content_type: 'article', content_id: String(article.id), reason })
      toast.success(t('admin.moderation.rejected'))
      queryClient.invalidateQueries({ queryKey: queryKeys.article(id!, undefined) })
      queryClient.invalidateQueries({ queryKey: queryKeys.articlesPrefix() })
      queryClient.invalidateQueries({ queryKey: queryKeys.forYou() })
      queryClient.invalidateQueries({ queryKey: queryKeys.trendingArticlesSnapshotPrefix() })
      queryClient.invalidateQueries({ queryKey: ['user-articles-formatted'] })
      queryClient.invalidateQueries({ queryKey: ['user-articles-stats'] })
    } catch (e: any) {
      toast.error(e?.message || t('common.error'))
    }
  }, [article?.id, id, queryClient, t])

  const deleteArticleMutation = useMutation({
    mutationFn: (articleId: string) => {
      return deleteArticle(articleId)
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.articlesPrefix() })
      queryClient.removeQueries({ queryKey: queryKeys.article(id!, undefined) })
      queryClient.removeQueries({ queryKey: ['trending-articles'] })
      queryClient.removeQueries({ queryKey: ['for-you'] })
      removeFromPersistentCache('articles', 'trending-articles', 'trending-articles-snapshot', 'article', 'for-you')
      toast.success(t('article.deleted') || 'Статья удалена', {
        description: t('article.deletedDescription') || 'Статья успешно удалена',
      })
      setIsDeleteArticleDialogOpen(false)
      setDeleteReason('')
      navigate(`${communityBase}/articles`, { replace: true })
    },
    onError: (error: unknown) => {
      if (handleRateLimitError(error)) return
      logger.error('Failed to delete article:', error)
      toast.error(t('article.articleError') || 'Ошибка', {
        description: getErrorMessage(error, t),
      })
    },
  })

  const deleteArticleAsAdminMutation = useMutation({
    mutationFn: ({ articleId, reason }: { articleId: string; reason: string }) => {
      return deleteArticleAsAdmin(articleId, reason)
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.articlesPrefix() })
      queryClient.removeQueries({ queryKey: queryKeys.article(id!, undefined) })
      queryClient.removeQueries({ queryKey: ['trending-articles'] })
      queryClient.removeQueries({ queryKey: ['for-you'] })
      removeFromPersistentCache('articles', 'trending-articles', 'trending-articles-snapshot', 'article', 'for-you')
      toast.success(t('article.deleted') || 'Статья удалена', {
        description: t('article.deletedDescription') || 'Статья успешно удалена',
      })
      setIsDeleteArticleDialogOpen(false)
      setDeleteReason('')
      navigate(`${communityBase}/articles`, { replace: true })
    },
    onError: (error: unknown) => {
      if (handleRateLimitError(error)) return
      logger.error('Failed to delete article as admin:', error)
      toast.error(t('article.articleError') || 'Ошибка', {
        description: getErrorMessage(error, t),
      })
    },
  })

  const handleDeleteArticle = () => {
    if (!article?.id) return
    if (isAdminDeleting) {
      deleteArticleAsAdminMutation.mutate({ articleId: String(article.id), reason: deleteReason })
    } else {
      deleteArticleMutation.mutate(String(article.id))
    }
  }

  const isDeletePending = deleteArticleMutation.isPending || deleteArticleAsAdminMutation.isPending

  const handleShare = useCallback(() => {
    setIsShareOpen(true)
  }, [])

  // TopBar right actions (Save, More) — after isInReadingListOrCollection and handleShare
  useEffect(() => {
    if (!article) {
      setRightActions(null)
      return
    }
    const canEditArticle = isAuthor;
    const canDeleteArticle = isAuthor || isAdmin || isModerator;
    setRightActions(
      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => (user ? setAddToCollectionOpen(true) : setIsAuthRequiredDialogOpen(true))}
          className={cn(
            'h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 rounded-md hover:bg-muted/60 transition-colors active:scale-[0.98] active:opacity-90 [&_svg]:!size-5 [&_svg]:shrink-0',
            isInReadingListOrCollection ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
          )}
          aria-label={t('article.saveTo')}
          aria-pressed={isInReadingListOrCollection}
        >
          <Bookmark weight={isInReadingListOrCollection ? 'fill' : 'regular'} />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.98] active:opacity-90 [&_svg]:!size-5 [&_svg]:shrink-0"
              aria-label={t('common.moreOptions') || 'More options'}
            >
              <DotsThree size={20} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleShare() }} className="gap-2">
              <Share size={16} />
              <span className="flex-1 truncate">{t('article.share')}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setArticleSettingsOpen(true) }} className="gap-2">
              <Gear size={16} />
              <span className="flex-1 truncate">{t('article.displaySettings')}</span>
            </DropdownMenuItem>
            {canEditArticle && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={(e) => { e.preventDefault(); navigate(`${communityBase}/articles/${article.id}/edit`) }}
                  className="gap-2"
                >
                  <PencilSimple size={16} />
                  <span className="flex-1 truncate">{t('article.edit') || 'Редактировать'}</span>
                </DropdownMenuItem>
              </>
            )}
            {canDeleteArticle && (
              <>
                {!canEditArticle && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  onSelect={(e) => { e.preventDefault(); setIsDeleteArticleDialogOpen(true) }}
                  className="gap-2 text-destructive focus:text-destructive"
                >
                  <Trash size={16} />
                  <span className="flex-1 truncate">{t('article.deleteArticle') || 'Удалить'}</span>
                </DropdownMenuItem>
              </>
            )}
            {user && article && !canDeleteArticle && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={(e) => { e.preventDefault(); setReportTarget({ type: 'article', id: article.id, label: article.title }); setReportOpen(true) }}
                  className="gap-2 text-destructive focus:text-destructive"
                >
                  <Flag className="h-4 w-4" />
                  <span className="flex-1 truncate">{t('article.report') || 'Пожаловаться'}</span>
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    )
    return () => setRightActions(null)
  }, [
    article,
    user,
    isInReadingListOrCollection,
    t,
    setRightActions,
    handleShare,
    setArticleSettingsOpen,
    setAddToCollectionOpen,
    setIsAuthRequiredDialogOpen,
    setIsDeleteArticleDialogOpen,
    setReportTarget,
    setReportOpen,
    navigate,
    communityBase,
  ])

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


  const formatDate = (date: string) => {
    if (dateDisplay === 'relative') return formatRelativeTime(date)
    return new Date(date).toLocaleDateString(language === 'ru' ? 'ru-RU' : 'en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const getReadMinutes = () => {
    const source = effectiveArticle ?? article
    if (!source) return 1
    const apiMinutesRaw =
      source.readTimeMinutes ??
      (source as any).read_time_minutes ??
      (source as any).read_time ??
      (source as any).read_minutes ??
      (source as any).readTime ??
      undefined
    const apiMinutesNum = Number(apiMinutesRaw)
    return Number.isFinite(apiMinutesNum) && apiMinutesNum > 0
      ? Math.max(1, Math.round(apiMinutesNum * 2) / 2)
      : 1 // fallback to 1 minute if API doesn't provide value
  }

  const formatReadMinutes = (minutes: number) => (Number.isInteger(minutes) ? minutes : minutes.toFixed(1))

  // Map old difficulty values to new ones for backward compatibility
  const getDifficultyKey = (difficulty: string | undefined): string => {
    if (!difficulty) return ''
    const difficultyMap: Record<string, string> = {
      'easy': 'beginner',
      'medium': 'intermediate',
      'hard': 'advanced',
      'beginner': 'beginner',
      'intermediate': 'intermediate',
      'advanced': 'advanced',
    }
    return difficultyMap[difficulty.toLowerCase()] || difficulty
  }

  const shareTitle = article ? t('article.shareTitle', { title: article.title }) : t('article.shareTitleDefault')

  // Пока нет контента статьи — только спиннер «Загрузка статьи». Контент, теги и комментарии появляются одновременно.
  if (contentLoading || (isLoading && !article)) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <main id="main" className="flex-1 flex flex-col items-center justify-center w-full px-4">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden />
          <p className="mt-4 text-sm font-medium text-muted-foreground">{t('article.loading')}</p>
        </main>
      </div>
    )
  }

  // Обработка ошибок с retry кнопкой
  if (error) {
    const status = getHttpStatus(error)
    const isNotFound = status === 404
    const isRateLimit = status === 429

    return (
      <div className="min-h-screen bg-background">
        <main id="main" className="container space-y-6 sm:space-y-8 lg:space-y-10 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6">
          <Card className={cn(
            'border-dashed',
            isNotFound ? '' : 'border-destructive/50'
          )}>
            <CardContent className="flex flex-col items-center justify-center py-12 sm:py-12 text-center px-4">
              <h2 className="text-lg sm:text-lg font-medium text-foreground">
                {isNotFound
                  ? t('article.notFound')
                  : isRateLimit
                  ? t('article.rateLimit') || 'Rate Limit Exceeded'
                  : t('article.error') || 'Error'}
              </h2>
              <p className="mt-2 text-sm sm:text-sm text-muted-foreground">
                {isNotFound
                  ? t('article.notFoundDescription')
                  : isRateLimit
                  ? t('article.rateLimitDescription') || 'Too many requests. Please try again later.'
                  : t('article.errorDescription') || 'An error occurred while loading the article.'}
              </p>
              <div className="flex flex-wrap gap-2 justify-center mt-4">
                {!isNotFound && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      queryClient.invalidateQueries({ queryKey: queryKeys.article(id!, user?.id?.toString()) })
                    }}
                    className="h-10 sm:h-10 text-sm sm:text-sm"
                  >
                    {t('article.retry') || 'Retry'}
                  </Button>
                )}
                <Button variant="outline" onClick={() => navigate(`${communityBase}/articles`)} className="h-10 sm:h-10 text-sm sm:text-sm">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  {t('article.backToHome')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  if (!article) {
    return (
      <div className="min-h-screen bg-background">
        <main id="main" className="container space-y-6 sm:space-y-8 lg:space-y-10 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6 flex items-center justify-center min-h-[60vh]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </main>
      </div>
    )
  }

  return (
    <TooltipProvider delayDuration={150}>
    <div className="min-h-screen bg-background">
      <main id="main" className="container space-y-6 sm:space-y-8 lg:space-y-10 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6">
        <article className="w-full flex flex-col">
          {/* Cover, meta, content — единый блок с gap (без margin collapse) */}
          <div className="flex flex-col gap-4 sm:gap-8">
          {/* Cover Image with Zoom button */}
          <div className="group relative overflow-hidden rounded-[var(--radius-lg)] border border-border/50 bg-surface-subtle w-full shrink-0">
              {/* Contain: img in flow (w-full h-auto) — container wraps image exactly, no letterboxing; scales proportionally when width changes */}
              {previewStyle === 'contain' && (
                <>
                  {previewSrc && (
                  <div className="absolute inset-0 overflow-hidden" aria-hidden>
                    <img
                      loading="lazy"
                      src={previewSrc ?? undefined}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover blur-md scale-[2.5] brightness-110 saturate-[1.5] contrast-105"
                    />
                  </div>
                  )}
                  <img
                    loading="lazy"
                    src={previewSrc ?? DEFAULT_ARTICLE_BANNER}
                    alt={article.title}
                    onLoad={(e) => {
                      const img = e.currentTarget
                      if (img.naturalWidth && img.naturalHeight) {
                        setCoverAspectRatio(img.naturalWidth / img.naturalHeight)
                      }
                    }}
                    onError={(e) => {
                      const target = e.target as HTMLImageElement
                      target.src = ERROR_ARTICLE_IMAGE
                    }}
                    className="relative block w-full h-auto"
                  />
                </>
              )}
              {/* Original / cover / fade: inner wrapper with max-height */}
              {previewStyle !== 'contain' && (
                <div
                  className={cn(
                    'relative',
                    previewStyle !== 'original' && 'overflow-hidden max-h-[65vh]'
                  )}
                >
                  <img
                    loading="lazy"
                    src={previewSrc ?? DEFAULT_ARTICLE_BANNER}
                    alt={article.title}
                    onError={(e) => {
                      const target = e.target as HTMLImageElement
                      target.src = ERROR_ARTICLE_IMAGE
                    }}
                    className={cn(
                      'w-full relative',
                      previewStyle === 'original' && 'h-auto object-contain',
                      previewStyle === 'cover' && 'h-[65vh] object-cover',
                      previewStyle === 'fade' && 'h-auto object-contain'
                    )}
                  />
                  {previewStyle === 'fade' && (
                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-muted/95 via-muted/60 to-transparent pointer-events-none" />
                  )}
                </div>
              )}
              
              {/* Zoom button - appears on hover (only for real preview images) */}
              {previewSrc && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setPreviewZoomOpen(true)
                }}
                className="absolute bottom-2 right-2 z-20 flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border border-border/60 bg-background/80 text-muted-foreground backdrop-blur-sm opacity-0 transition-all duration-200 group-hover:opacity-100 hover:bg-background hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                aria-label={t('article.viewPreview')}
              >
                <MagnifyingGlassPlus size={16} />
              </button>
              )}

              {/* Overlay mode: info on image (only on desktop; mobile always classic) */}
              {effectiveHeaderStyle === 'overlay' && (
                <div className="absolute inset-x-0 bottom-0">
                  {/* Gradient background */}
                  <div className="absolute inset-x-0 bottom-0 h-32 sm:h-40 bg-gradient-to-t from-background/95 via-background/70 to-transparent pointer-events-none" />
                  
                  {/* Content */}
                  <div className="relative pb-3 sm:pb-4 px-4 sm:px-6 pt-6 sm:pt-8">
                    {/* Title */}
                    <h1 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold tracking-tight break-words overflow-wrap-anywhere leading-tight text-foreground mb-3 sm:mb-4" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                      {article.title}
                    </h1>

                    {/* Moderation banner for pending_review articles */}
                    {canModerate && (
                      <div className="flex flex-wrap items-center gap-2 mb-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                        <Badge variant="outline" className="text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-700">
                          {t('admin.moderation.pendingReview')}
                        </Badge>
                        <Button size="sm" variant="default" onClick={handleApproveArticle}>
                          <CheckCircle className="h-4 w-4 mr-1" />
                          {t('admin.moderation.approve')}
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => { setModRejectOpen(true); setModRejectReason(''); }}>
                          <XCircle className="h-4 w-4 mr-1" />
                          {t('admin.moderation.reject')}
                        </Button>
                      </div>
                    )}

                    {/* Meta Info */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 sm:gap-x-3 text-xs sm:text-sm text-muted-foreground">
                      {/* Author */}
                      <button
                        onClick={() => navigate(getProfilePath(realmSlug, String(article.author.uuid || article.author.id)))}
                        className="flex items-center gap-1.5 sm:gap-2 hover:opacity-80 transition-opacity"
                      >
                        <Avatar className="h-5 w-5 sm:h-6 sm:w-6 ring-2 ring-background">
                          {article.author.avatar_url ? (
                            <AvatarImage src={article.author.avatar_url} alt={authorName} />
                          ) : null}
                          <AvatarFallback className="text-[10px] sm:text-xs">
                            {authorName
                              .split(' ')
                              .map((word: string) => (word ? word[0] : ''))
                              .join('')
                              .slice(0, 2)
                              .toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium hover:underline text-xs sm:text-sm text-foreground">{authorName}</span>
                      </button>

                      <span className="text-muted-foreground/60">•</span>

                      {/* Date */}
                      {(() => {
                        const created = article.createdAt ? new Date(article.createdAt).getTime() : 0
                        const updated = article.updatedAt ? new Date(article.updatedAt).getTime() : 0
                        const isEdited = updated - created > 60_000
                        
                        if (!isEdited) {
                          return (
                            <div className="flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              <span>{formatDate(article.createdAt)}</span>
                            </div>
                          )
                        }
                        
                        // Edited article - show based on editedStyle
                        return editedStyle === 'underline' ? (
                          <Tooltip>
                            <TooltipTrigger>
                              <div className="flex items-center gap-1.5 cursor-default">
                                <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                <span className="underline decoration-dotted decoration-muted-foreground/50 underline-offset-2">
                                  {formatDate(article.createdAt)}
                                </span>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{t('article.edited')}: {formatDate(article.updatedAt ?? '')}</p>
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            <span>{formatDate(article.createdAt)}</span>
                          </div>
                        )
                      })()}

                      {/* Edited indicator: dot + pencil after date */}
                      {(() => {
                        const isEdited = article.updatedAt && article.updatedAt !== article.createdAt
                        if (!isEdited || editedStyle !== 'icon') return null
                        return (
                          <>
                            <span className="text-muted-foreground/60">•</span>
                            <Tooltip>
                              <TooltipTrigger>
                                <span className="inline-flex items-center cursor-default opacity-70" aria-label={t('article.edited')}>
                                  <PencilSimple size={14} className="sm:w-4 sm:h-4 shrink-0 text-muted-foreground" />
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{t('article.edited')}: {formatDate(article.updatedAt ?? '')}</p>
                              </TooltipContent>
                            </Tooltip>
                          </>
                        )
                      })()}

                      <span className="text-muted-foreground/60">•</span>

                      {/* Read time */}
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        <span>{formatReadMinutes(getReadMinutes())} {t('article.readTime')}</span>
                      </div>

                      <span className="text-muted-foreground/60">•</span>

                      {/* Views */}
                      {(() => {
                        const viewsCount =
                          article.views ??
                          (article as any).views_count ??
                          (article as any).view_count ??
                          (article as any).viewsCount ??
                          (article as any).stats?.views ??
                          0
                        return (
                          <div className="flex items-center gap-1.5">
                            <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            <span>{viewsCount}</span>
                          </div>
                        )
                      })()}

                      {/* Difficulty badge */}
                      {article.difficulty && (
                        <>
                          <span className="text-muted-foreground/60 hidden sm:inline">•</span>
                          <Badge variant="secondary" className="bg-primary/5 text-primary text-[10px] sm:text-xs px-2.5 py-0.5 font-semibold capitalize border border-transparent hover:bg-primary/10">
                            {t(`createArticle.difficultyOptions.${getDifficultyKey(article.difficulty)}`)}
                          </Badge>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

          {/* Preview Zoom Dialog */}
          {previewSrc && (
            <Dialog open={previewZoomOpen} onOpenChange={setPreviewZoomOpen}>
              <DialogContent className="max-w-4xl w-[95vw] p-0 overflow-hidden border-0 bg-transparent shadow-none" aria-describedby="preview-zoom-description">
                <DialogTitle className="sr-only">{t('article.previewZoomDescription')}</DialogTitle>
                <DialogDescription id="preview-zoom-description" className="sr-only">
                  {t('article.previewZoomDescription')}
                </DialogDescription>
                <button
                  type="button"
                  onClick={() => setPreviewZoomOpen(false)}
                  className="block w-full focus:outline-none focus:ring-0"
                >
                  <img
                    loading="lazy"
                    src={previewSrc}
                    alt={article.title}
                    className="w-full h-auto max-h-[90vh] object-contain rounded-[var(--radius-md)]"
                  />
                </button>
              </DialogContent>
            </Dialog>
          )}

          {/* Article Display Settings: drawer on mobile, modal on desktop */}
          {(() => {
            const displaySettingsContent = (
              <div className="flex flex-col max-h-[92vh] overflow-hidden">
                <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
                  <h2 className="text-lg font-semibold truncate min-w-0">{t('article.displaySettings')}</h2>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={handleResetDisplaySettings} className="gap-1.5 h-8 shrink-0">
                      <ArrowCounterClockwise size={14} className="shrink-0" />
                      <span className="hidden sm:inline">{t('article.displaySettingsReset')}</span>
                    </Button>
                    <button
                      type="button"
                      onClick={() => setArticleSettingsOpen(false)}
                      className="inline-flex items-center justify-center h-8 w-8 rounded-[var(--radius-sm)] hover:bg-surface-hover transition-colors shrink-0"
                      style={{ minWidth: 32, minHeight: 32 }}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="overflow-y-auto overflow-x-hidden p-4 pb-6 max-h-[calc(92vh-5rem)] min-w-0">
                {/* Rows with Select: label left (wraps), control right (fixed width) */}
                {(() => {
                  const row = 'flex items-center justify-between gap-3 py-2.5 min-w-0'
                  const labelClass = 'text-sm flex-1 min-w-0 pr-2'
                  const controlClass = 'shrink-0 min-w-[160px] w-[160px] sm:w-[180px]'
                  const selectClass = 'h-8 w-full min-w-0 text-sm'
                  const SettingRow = ({ children, label, htmlFor }: { children: React.ReactNode; label: string; htmlFor?: string }) => (
                    <div className={row}>
                      <Label htmlFor={htmlFor} className={labelClass}>{label}</Label>
                      <div className={controlClass}>{children}</div>
                    </div>
                  )
                  return (
                    <Accordion type="single" collapsible defaultValue="header-content" className="w-full min-w-0">
                      <AccordionItem value="header-content" className="border-b border-border/60">
                        <AccordionTrigger className="py-3 text-sm font-medium hover:no-underline min-w-0">
                          {t('article.displaySettingsHeaderSection')}
                        </AccordionTrigger>
                        <AccordionContent className="pb-3 pt-0">
                          <div className="space-y-0 min-w-0">
                            {!isMobile && (
                              <SettingRow label={t('article.headerStyle')}>
                                <Select value={headerStyle} onValueChange={(v) => setHeaderStyle(v as 'overlay' | 'classic')}>
                                  <SelectTrigger className={selectClass}><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="overlay">{t('article.headerOverlay')}</SelectItem>
                                    <SelectItem value="classic">{t('article.headerClassic')}</SelectItem>
                                  </SelectContent>
                                </Select>
                              </SettingRow>
                            )}
                            <SettingRow label={t('article.contentWidth')}>
                              <Select value={contentWidth} onValueChange={(v) => setContentWidth(v as 'narrow' | 'standard' | 'wide')}>
                                <SelectTrigger className={selectClass}><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="narrow">{t('article.widthNarrow')}</SelectItem>
                                  <SelectItem value="standard">{t('article.widthStandard')}</SelectItem>
                                  <SelectItem value="wide">{t('article.widthWide')}</SelectItem>
                                </SelectContent>
                              </Select>
                            </SettingRow>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="display" className="border-b border-border/60">
                        <AccordionTrigger className="py-3 text-sm font-medium hover:no-underline min-w-0">
                          {t('article.displaySettingsDisplaySection')}
                        </AccordionTrigger>
                        <AccordionContent className="pb-3 pt-0">
                          <div className="space-y-0 min-w-0">
                            <SettingRow label={t('article.editedIndicator')}>
                              <Select value={editedStyle} onValueChange={(v) => setEditedStyle(v as 'underline' | 'icon')}>
                                <SelectTrigger className={selectClass}><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="underline">{t('article.editedUnderline')}</SelectItem>
                                  <SelectItem value="icon">{t('article.editedIcon')}</SelectItem>
                                </SelectContent>
                              </Select>
                            </SettingRow>
                            <SettingRow label={t('article.dateDisplay')}>
                              <Select value={dateDisplay} onValueChange={(v) => setDateDisplay(v as 'relative' | 'absolute')}>
                                <SelectTrigger className={selectClass}><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="relative">{t('article.dateRelative')}</SelectItem>
                                  <SelectItem value="absolute">{t('article.dateAbsolute')}</SelectItem>
                                </SelectContent>
                              </Select>
                            </SettingRow>
                            <SettingRow label={t('article.previewStyle')}>
                              <Select value={previewStyle} onValueChange={(v) => setPreviewStyle(v as 'original' | 'contain' | 'cover' | 'fade')}>
                                <SelectTrigger className={selectClass}><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="original">{t('article.previewStyleOriginal')}</SelectItem>
                                  <SelectItem value="contain">{t('article.previewStyleContain')}</SelectItem>
                                  <SelectItem value="cover">{t('article.previewStyleCover')}</SelectItem>
                                  <SelectItem value="fade">{t('article.previewStyleFade')}</SelectItem>
                                </SelectContent>
                              </Select>
                            </SettingRow>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  )
                })()}
                </div>
              </div>
            )

            if (isDisplaySettingsMobile) {
              return (
                <Sheet open={articleSettingsOpen} onOpenChange={setArticleSettingsOpen}>
                  <SheetContent side="bottom" className="max-h-[92vh] p-0 gap-0 overflow-hidden flex flex-col" hideCloseButton>
                    <SheetHeader className="sr-only">
                      <SheetTitle>{t('article.displaySettings')}</SheetTitle>
                      <SheetDescription>{t('article.displaySettingsDescription')}</SheetDescription>
                    </SheetHeader>
                    {displaySettingsContent}
                  </SheetContent>
                </Sheet>
              )
            }
            return (
              <Dialog open={articleSettingsOpen} onOpenChange={setArticleSettingsOpen}>
                <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md h-[90vh] max-h-[90vh] p-0 gap-0 overflow-hidden flex flex-col" hideCloseButton>
                  <DialogHeader className="sr-only">
                    <DialogTitle>{t('article.displaySettings')}</DialogTitle>
                    <DialogDescription>{t('article.displaySettingsDescription')}</DialogDescription>
                  </DialogHeader>
                  {displaySettingsContent}
                </DialogContent>
              </Dialog>
            )
          })()}

          {/* Save to (reading list + collections) — drawer on mobile, dialog on desktop (стиль как у exit-unsaved) */}
          <ResponsiveModal open={addToCollectionOpen} onOpenChange={(open) => {
            setAddToCollectionOpen(open)
            if (open && articleIdStr) {
              queryClient.invalidateQueries({ queryKey: ['collections-containing-article', articleIdStr, user?.id?.toString()] })
            }
            if (!open) {
              setShowCreateCollectionForm(false)
              setNewCollectionTitle('')
              setNewCollectionDescription('')
            }
          }}>
            <ResponsiveModal.Content className="max-w-[min(480px,calc(100vw-2rem))] w-[min(100%,calc(100vw-2rem))] p-0 gap-0 overflow-hidden flex flex-col max-h-[90vh] rounded-[var(--radius-md)] sm:rounded-[var(--radius-lg)] sm:max-h-[90vh]" hideCloseButton>
              <ResponsiveModal.Title className="sr-only">{t('article.saveToTitle')}</ResponsiveModal.Title>
              <ResponsiveModal.Description className="sr-only">{t('article.saveToDescription')}</ResponsiveModal.Description>
              <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
                <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
                  <h2 className="text-lg font-semibold truncate min-w-0 pr-2">{t('article.saveToTitle')}</h2>
                  <button
                    type="button"
                    onClick={() => setAddToCollectionOpen(false)}
                    className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-surface-hover transition-colors shrink-0"
                    aria-label={t('common.close')}
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 min-h-0 min-w-0">
              <div className="grid gap-4">
                {/* Reading list row */}
                <Button
                  variant="outline"
                  className="w-full justify-start h-10 min-h-[44px] gap-2"
                  onClick={handleBookmark}
                  disabled={bookmarkMutation.isPending}
                  aria-pressed={isSaved}
                >
                  <Bookmark className={`h-4 w-4 shrink-0 ${isSaved ? 'fill-current' : ''}`} />
                  <span className="flex-1 text-left">{t('article.saveToReadingList')}</span>
                  {isSaved ? <Check className="h-4 w-4 shrink-0 text-primary" /> : null}
                </Button>
                <Separator />
                {/* Collections */}
                {myCollections.length === 0 && !showCreateCollectionForm ? (
                  <p className="text-sm text-muted-foreground">{t('collections.noCollectionsYet')}</p>
                ) : null}
                {!showCreateCollectionForm ? (
                  <div className="space-y-2 max-h-[240px] overflow-y-auto">
                    {myCollections.map((c) => {
                      const isInThisCollection = collectionIdsContainingArticle.includes(c.id)
                      return (
                        <Button
                          key={c.id}
                          variant="outline"
                          className="w-full justify-start h-10 min-h-[44px] gap-2"
                          onClick={() => {
                            if (isInThisCollection) {
                              if (article?.id) removeFromCollectionMutation.mutate({ collectionId: c.id, articleId: article.id })
                              return
                            }
                            handleAddToCollection(c.id)
                          }}
                          disabled={addToCollectionMutation.isPending || removeFromCollectionMutation.isPending}
                          aria-pressed={isInThisCollection}
                        >
                          {isInThisCollection ? (
                            <Check className="h-4 w-4 shrink-0 text-primary" />
                          ) : (
                            <FolderPlus className="h-4 w-4 shrink-0" />
                          )}
                          <span className="flex-1 text-left truncate">{c.title}</span>
                          {isInThisCollection ? (
                            <span className="text-xs text-muted-foreground shrink-0">{t('collections.inCollection')}</span>
                          ) : null}
                        </Button>
                      )
                    })}
                  </div>
                ) : null}
                {showCreateCollectionForm ? (
                  <div className="grid gap-3">
                    <div className="grid gap-2">
                      <Label htmlFor="new-coll-title">{t('collections.titleLabel')}</Label>
                      <Input
                        id="new-coll-title"
                        value={newCollectionTitle}
                        onChange={(e) => setNewCollectionTitle(e.target.value)}
                        placeholder={t('collections.titlePlaceholder')}
                        className="min-h-[44px]"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="new-coll-desc">{t('collections.descriptionLabel')}</Label>
                      <Input
                        id="new-coll-desc"
                        value={newCollectionDescription}
                        onChange={(e) => setNewCollectionDescription(e.target.value)}
                        placeholder={t('collections.descriptionPlaceholder')}
                        className="min-h-[44px]"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowCreateCollectionForm(false)
                          setNewCollectionTitle('')
                          setNewCollectionDescription('')
                        }}
                      >
                        {t('common.cancel')}
                      </Button>
                      <Button
                        onClick={handleCreateCollectionAndAdd}
                        disabled={!newCollectionTitle.trim() || createCollectionMutation.isPending}
                      >
                        {createCollectionMutation.isPending ? t('common.loading') : t('collections.createAndAdd')}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    className="w-full justify-start gap-2 h-10 min-h-[44px]"
                    onClick={() => setShowCreateCollectionForm(true)}
                  >
                    <Plus className="h-4 w-4 shrink-0" />
                    {t('collections.createNew')}
                  </Button>
                )}
              </div>
                </div>
              </div>
            </ResponsiveModal.Content>
          </ResponsiveModal>

          {/* Classic mode: header below image (on mobile always classic) */}
          {effectiveHeaderStyle === 'classic' && (
            <div className="space-y-4 sm:space-y-6 shrink-0">
              {/* Title */}
              <h1 className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-bold tracking-tight break-words overflow-wrap-anywhere leading-tight" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                {article.title}
              </h1>

              {/* Moderation banner for pending_review articles */}
              {canModerate && (
                <div className="flex flex-wrap items-center gap-2 mb-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                  <Badge variant="outline" className="text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-700">
                    {t('admin.moderation.pendingReview')}
                  </Badge>
                  <Button size="sm" variant="default" onClick={handleApproveArticle}>
                    <CheckCircle className="h-4 w-4 mr-1" />
                    {t('admin.moderation.approve')}
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => { setModRejectOpen(true); setModRejectReason(''); }}>
                    <XCircle className="h-4 w-4 mr-1" />
                    {t('admin.moderation.reject')}
                  </Button>
                </div>
              )}

              {/* Meta Info */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 sm:gap-x-3 text-xs sm:text-sm text-muted-foreground">
                {/* Author */}
                <button
                  onClick={() => navigate(getProfilePath(realmSlug, String(article.author.uuid || article.author.id)))}
                  className="flex items-center gap-1.5 sm:gap-2 hover:opacity-80 transition-opacity"
                >
                  <Avatar className="h-5 w-5 sm:h-6 sm:w-6">
                    {article.author.avatar_url ? (
                      <AvatarImage src={article.author.avatar_url} alt={authorName} />
                    ) : null}
                    <AvatarFallback className="text-[10px] sm:text-xs">
                      {authorName
                        .split(' ')
                        .map((word: string) => (word ? word[0] : ''))
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="font-medium hover:underline text-xs sm:text-sm text-foreground">{authorName}</span>
                </button>

                <span className="text-border">•</span>

                {/* Date */}
                {(() => {
                  const created = article.createdAt ? new Date(article.createdAt).getTime() : 0
                  const updated = article.updatedAt ? new Date(article.updatedAt).getTime() : 0
                  const isEdited = updated - created > 60_000
                  
                  if (!isEdited) {
                    return (
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        <span>{formatDate(article.createdAt)}</span>
                      </div>
                    )
                  }
                  
                  // Edited article - show based on editedStyle
                  return editedStyle === 'underline' ? (
                    <Tooltip>
                      <TooltipTrigger>
                        <div className="flex items-center gap-1.5 cursor-default">
                          <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          <span className="underline decoration-dotted decoration-muted-foreground/50 underline-offset-2">
                            {formatDate(article.createdAt)}
                          </span>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{t('article.edited')}: {formatDate(article.updatedAt ?? '')}</p>
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>{formatDate(article.createdAt)}</span>
                    </div>
                  )
                })()}

                {/* Edited indicator: dot + pencil after date */}
                {(() => {
                  const isEdited = article.updatedAt && article.updatedAt !== article.createdAt
                  if (!isEdited || editedStyle !== 'icon') return null
                  return (
                    <>
                      <span className="text-border">•</span>
                      <Tooltip>
                        <TooltipTrigger>
                          <span className="inline-flex items-center cursor-default opacity-70" aria-label={t('article.edited')}>
                            <PencilSimple size={14} className="sm:w-4 sm:h-4 shrink-0 text-muted-foreground" />
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{t('article.edited')}: {formatDate(article.updatedAt ?? '')}</p>
                        </TooltipContent>
                      </Tooltip>
                    </>
                  )
                })()}

                <span className="text-border">•</span>

                {/* Read time */}
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span>{formatReadMinutes(getReadMinutes())} {t('article.readTime')}</span>
                </div>

                <span className="text-border">•</span>

                {/* Views */}
                {(() => {
                  const viewsCount =
                    article.views ??
                    (article as any).views_count ??
                    (article as any).view_count ??
                    (article as any).viewsCount ??
                    (article as any).stats?.views ??
                    0
                  return (
                    <div className="flex items-center gap-1.5">
                      <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>{viewsCount}</span>
                    </div>
                  )
                })()}

                {/* Difficulty badge */}
                {article.difficulty && (
                  <>
                    <span className="text-border hidden sm:inline">•</span>
                    <Badge variant="secondary" className="bg-primary/5 text-primary text-[10px] sm:text-xs px-2.5 py-0.5 font-semibold capitalize border border-transparent hover:bg-primary/10">
                      {t(`createArticle.difficultyOptions.${getDifficultyKey(article.difficulty)}`)}
                    </Badge>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Article Content */}
          <div 
            ref={articleContentRef}
            className={cn(
              "mx-auto w-full",
              contentWidth === 'narrow' && "max-w-2xl",
              contentWidth === 'standard' && "max-w-4xl",
              contentWidth === 'wide' && "max-w-none"
            )}
          >
            {effectiveArticle?.blockNoteBlocks && effectiveArticle.blockNoteBlocks.length > 0 ? (
              <BlockNoteArticleViewer blocks={effectiveArticle.blockNoteBlocks} />
            ) : (
              <div className="prose prose-neutral dark:prose-invert max-w-none">
                {typeof effectiveArticle?.content === 'string' && effectiveArticle.content.length > 0 ? (
                  <div
                    className="text-foreground leading-relaxed break-words"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(effectiveArticle.content) }}
                  />
                ) : (
                  <div className="text-foreground leading-relaxed break-words">
                    <p className="text-muted-foreground text-sm">
                      {t('article.contentNotAvailable') || 'Content is not available.'}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
          </div>

          {/* Теги и реакции — под контентом */}
          {/* Tags — below article content, с аккуратным небольшим отступом сверху */}
          {article.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1.5 sm:gap-2 mt-1.5 sm:mt-2">
              <span className="text-xs sm:text-sm text-muted-foreground font-medium shrink-0">
                {t('article.tagsLabel')}:
              </span>
              {article.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="bg-primary/5 text-primary text-[10px] sm:text-xs px-2.5 py-0.5 break-words overflow-wrap-anywhere hover:bg-primary/10"
                  style={{ wordBreak: 'break-word', overflowWrap: 'anywhere', maxWidth: '100%' }}
                >
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          {/* Reactions — сразу под тегами */}
          <div className="mt-3 sm:mt-4">
            <ReactionBar
              userReaction={article.userReaction ?? null}
              reactionCounts={article.reaction_counts || {}}
              onReact={handleReaction}
              disabled={reactMutation.isPending}
            />
          </div>

          <Separator className="my-8" />

          <ArticleComments
            articleId={article?.id || id!}
            enableQuery={shouldLoadComments}
            onAuthRequired={() => setIsAuthRequiredDialogOpen(true)}
            onReport={(target) => {
              setReportTarget(target)
              setReportOpen(true)
            }}
            dateDisplay={dateDisplay}
          />
        </article>
      </main>

      <ArticleSharePanel
        open={isShareOpen}
        onOpenChange={setIsShareOpen}
        url={shareUrl}
        shareTitle={shareTitle}
        articleTitle={article?.title}
      />

      {/* Диалог подтверждения удаления статьи */}
      <ResponsiveModal open={isDeleteArticleDialogOpen} onOpenChange={(open) => { setIsDeleteArticleDialogOpen(open); if (!open) setDeleteReason(''); }}>
        <ResponsiveModal.Content className="sm:max-w-md">
          <ResponsiveModal.Header>
            <ResponsiveModal.Title>
              {isAdminDeleting
                ? (t('article.deleteArticleAsAdmin') || 'Удалить статью (администратор)')
                : (t('article.deleteArticle') || 'Удалить статью')}
            </ResponsiveModal.Title>
            <ResponsiveModal.Description>
              {isAdminDeleting
                ? (t('article.deleteMessageAdmin') || 'Укажите причину удаления статьи. Автор получит уведомление.')
                : (t('article.deleteMessage') || 'Вы уверены, что хотите удалить эту статью? Это действие нельзя отменить.')}
            </ResponsiveModal.Description>
          </ResponsiveModal.Header>
          {isAdminDeleting && (
            <div className="px-4 pb-2">
              <Textarea
                placeholder={t('article.deleteReasonPlaceholder') || 'Причина удаления...'}
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                className="min-h-[80px]"
              />
            </div>
          )}
          <ResponsiveModal.Footer>
            <Button
              variant="outline"
              onClick={() => { setIsDeleteArticleDialogOpen(false); setDeleteReason(''); }}
              disabled={isDeletePending}
            >
              {t('common.cancel') || 'Отмена'}
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteArticle}
              disabled={isDeletePending || (isAdminDeleting && !deleteReason.trim())}
            >
              {isDeletePending
                ? (t('common.deleting') || 'Удаление...')
                : (t('article.deleteArticle') || 'Удалить')}
            </Button>
          </ResponsiveModal.Footer>
        </ResponsiveModal.Content>
      </ResponsiveModal>
      <AuthRequiredDialog
        open={isAuthRequiredDialogOpen}
        onOpenChange={setIsAuthRequiredDialogOpen}
      />
      {reportTarget && (
        <ReportDialog
          open={reportOpen}
          onOpenChange={setReportOpen}
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          targetLabel={reportTarget.label}
        />
      )}

      {/* Moderation reject dialog */}
      <Dialog open={modRejectOpen} onOpenChange={setModRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.moderation.rejectTitle')}</DialogTitle>
            <DialogDescription>{t('admin.moderation.rejectDescription')}</DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder={t('admin.moderation.rejectReasonPlaceholder')}
            value={modRejectReason}
            onChange={(e) => setModRejectReason(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setModRejectOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="destructive" onClick={() => { handleRejectArticle(modRejectReason); setModRejectOpen(false); }}>
              {t('admin.moderation.confirmReject')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </TooltipProvider>
  )
}