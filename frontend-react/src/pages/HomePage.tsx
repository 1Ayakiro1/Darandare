import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  MagnifyingGlass,
  SlidersHorizontal,
  SquaresFour,
  Square,
  ListBullets,
  ArrowDown,
  CircleNotch,
  Sparkle,
  X,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { getArticles, getTrendingArticles, getTrendingAuthors, searchArticles, type ArticleSortOption, type ArticleDifficulty } from '@/api/articles'
import { useHubSubscription } from '@/hooks/useHubSubscription'
import { queryKeys, DEFAULT_STALE_TIME, LONG_GC_TIME } from '@/lib/queryConstants'
import type { Article } from '@/types/article'
import { useAuthStore } from '@/stores/authStore'
import { useViewModeStore } from '@/stores/viewModeStore'
import { useThemeStore } from '@/stores/themeStore'
import { motion, useReducedMotion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ArticleCard } from '@/components/ArticleCard'
import { ArticleCardSquare } from '@/components/ArticleCardSquare'
import { useAppShell } from '@/components/app-shell'
import { useCommandPaletteStore } from '@/stores/commandPaletteStore'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { ArticleCardSkeleton } from '@/components/skeletons/ArticleCardSkeleton'
import { ArticleCardSquareSkeleton } from '@/components/skeletons/ArticleCardSquareSkeleton'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { usePullToRefresh, PULL_THRESHOLD } from '@/hooks/usePullToRefresh'
import { useRealmSlugOrDefault, useRealmId, useCommunityBasePath } from '@/hooks/useRealm'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { MOBILE_BREAKPOINT } from '@/lib/constants'
import { getHttpStatus } from '@/lib/errors'
import { FiltersDrawer } from '@/components/FiltersDrawer'
import { SidebarTrending } from '@/components/community/sidebar/SidebarTrending'
import { SidebarTopAuthors } from '@/components/community/sidebar/SidebarTopAuthors'
import { SidebarPopularTags } from '@/components/community/sidebar/SidebarPopularTags'
import { SidebarMyHubs } from '@/components/community/sidebar/SidebarMyHubs'

function TwoColumnMasonry({ 
  articles, 
  shouldReduceMotion, 
  handleTagClick, 
  handleArticleClick, 
  placeholderText 
}: { 
  articles: Article[], 
  shouldReduceMotion: boolean,
  handleTagClick: (tag: string) => void,
  handleArticleClick: (id: string) => void,
  placeholderText: string
}) {
  const leftInnerRef = useRef<HTMLDivElement>(null)
  const rightInnerRef = useRef<HTMLDivElement>(null)
  const [shorterCol, setShorterCol] = useState<1 | 2 | null>(null)
  const [placeholderGap, setPlaceholderGap] = useState(0)

  const leftArticles = articles.filter((_, i) => i % 2 === 0)
  const rightArticles = articles.filter((_, i) => i % 2 === 1)

  useEffect(() => {
    if (!leftInnerRef.current || !rightInnerRef.current) return
    
    const observer = new ResizeObserver(() => {
      const h1 = leftInnerRef.current?.offsetHeight || 0
      const h2 = rightInnerRef.current?.offsetHeight || 0
      
      // Показываем заглушку только если разница в высоте существенная (> 50px)
      const diff = Math.abs(h1 - h2)
      setPlaceholderGap(diff)
      if (diff < 50) {
        setShorterCol(null)
      } else {
        const shorterIsLeft = h1 < h2
        setShorterCol(shorterIsLeft ? 1 : 2)
      }
    })

    observer.observe(leftInnerRef.current)
    observer.observe(rightInnerRef.current)

    return () => observer.disconnect()
  }, [articles])

  const renderPlaceholder = (hasArticlesBefore: boolean) => {
    // Если перепад высот небольшой, показываем более компактную заглушку без иконки —
    // иначе она визуально «тянет» блок и делает рассинхрон заметнее.
    // Порог подобран эмпирически: при diff < ~200px карточка достаточно низкая.
    // 0 означает, что перепада нет, и заглушка вообще не должна показаться.
    const isCompact = placeholderGap > 0 && placeholderGap < 200

    return (
      <div
        className={cn(
          "flex-1 box-border rounded-[var(--radius-lg)] border-2 border-dashed border-border/40 bg-surface-subtle/20 flex flex-col items-center justify-center text-muted-foreground/60 p-6 text-center select-none mt-4"
        )}
      >
        {!isCompact && (
          <div className="rounded-full bg-surface-subtle p-3 mb-3">
            <Sparkle className="w-5 h-5 text-primary/60" />
          </div>
        )}
        <span className={cn("text-sm font-medium", isCompact && "mt-1")}>
          {placeholderText}
        </span>
      </div>
    )
  }

  const renderArticle = (article: Article, idx: number) => (
    <motion.div
      key={article.id}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : { duration: 0.25, delay: Math.min(idx * 0.06, 0.45) }
      }
    >
      <ArticleCardSquare
        article={article}
        onTagClick={handleTagClick}
        onArticleClick={handleArticleClick}
      />
    </motion.div>
  )

  return (
    <div className="flex items-stretch gap-4">
      <div className="flex-1 min-w-0">
        <div className="flex h-full flex-col min-w-0">
          {leftArticles.length > 0 && (
            <div className="flex flex-col gap-4" ref={leftInnerRef}>
              {leftArticles.map((article, idx) => renderArticle(article, idx * 2))}
            </div>
          )}
          {shorterCol === 1 && renderPlaceholder(leftArticles.length > 0)}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex h-full flex-col min-w-0">
          {rightArticles.length > 0 && (
            <div className="flex flex-col gap-4" ref={rightInnerRef}>
              {rightArticles.map((article, idx) => renderArticle(article, idx * 2 + 1))}
            </div>
          )}
          {shorterCol === 2 && renderPlaceholder(rightArticles.length > 0)}
        </div>
      </div>
    </div>
  )
}

export default function HomePage() {
  const { t } = useTranslation()
  const realmSlug = useRealmSlugOrDefault()
  const realmId = useRealmId()
  const communityBase = useCommunityBasePath()
  const { setRightActions, setRightPanelContent, setRightPanelOpen } = useAppShell()
  useDocumentTitle(t('header.community'))
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const viewMode = useViewModeStore((s) => s.mode)
  const setViewMode = useViewModeStore((s) => s.setMode)
  const themeMotion = useThemeStore((s) => s.motion)
  const prefersReducedMotion = useReducedMotion()
  const shouldReduceMotion = prefersReducedMotion || themeMotion === 'reduced'

  const viewModeOptions = useMemo<
    Array<{ id: 'default' | 'square'; label: string; icon: LucideIcon }>
  >(
    () => [
      { id: 'default', label: t('home.viewModes.standardCards'), icon: Square },
      { id: 'square', label: t('home.viewModes.gridView'), icon: SquaresFour },
    ],
    [t]
  )
  const tRef = useRef(t)
  tRef.current = t
  // State
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [isMobileView, setIsMobileView] = useState(false)
  // < lg means bottom bar is visible — force list view
  const hasBottomBar = useMediaQuery('(max-width: 1023px)')
  // Grid (2x2) on desktop MD+ (≥1280px)
  const isDesktopMdOrUp = useMediaQuery('(min-width: 1280px)')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [difficultyFilter, setDifficultyFilter] = useState<ArticleDifficulty | 'all'>('all')
  const [sortOption, setSortOption] = useState<ArticleSortOption>('newest')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [authorFilter, setAuthorFilter] = useState<string>('')
  const [languageFilter, setLanguageFilter] = useState<string>('all')
  const [publishedFrom, setPublishedFrom] = useState<string>('')
  const [publishedTo, setPublishedTo] = useState<string>('')
  const [minReadMinutes, setMinReadMinutes] = useState<number | ''>('')
  const [minReactions, setMinReactions] = useState<number | ''>('')
  const [minViews, setMinViews] = useState<number | ''>('')
  const [page, setPage] = useState(1)
  const pageRef = useRef(page)
  const [_isSpotlightDismissed, setIsSpotlightDismissed] = useState(false)
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [searchInputFocused, setSearchInputFocused] = useState(false)
  const searchContainerRef = useRef<HTMLDivElement>(null)

  // Синхронизируем ref с состоянием
  useEffect(() => {
    pageRef.current = page
  }, [page])
  
  useEffect(() => {
    setIsMobileView(window.innerWidth < 768)
    const handleResize = () => setIsMobileView(window.innerWidth < 768)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])
  
  const pageSize = 20
  const categoryOptions = ['all', 'Frontend', 'Backend', 'DevOps', 'AI', 'Product', 'Design']
  const languageOptions = ['all', 'en', 'ru', 'es', 'de', 'fr']

  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)

  // Queries с оптимизированными настройками для высокой нагрузки
  const { data: articlesData, isLoading, error: articlesError } = useQuery({
    queryKey: [
      ...queryKeys.articles(realmSlug),
      page,
      pageSize,
      selectedTags.slice().sort().join(','),
      difficultyFilter,
      sortOption,
      debouncedSearchQuery,
      categoryFilter,
      authorFilter.trim(),
      languageFilter,
      publishedFrom,
      publishedTo,
      typeof minReadMinutes === 'number' ? minReadMinutes : '',
      typeof minReactions === 'number' ? minReactions : '',
      typeof minViews === 'number' ? minViews : '',
    ],
    queryFn: async () => {
        const minReadMinutesSafe = typeof minReadMinutes === 'number' ? minReadMinutes : undefined
        const minReactionsSafe = typeof minReactions === 'number' ? minReactions : undefined
        const minViewsSafe = typeof minViews === 'number' ? minViews : undefined
        return await getArticles({
          page,
          pageSize,
          tags: selectedTags.length ? selectedTags : undefined,
          difficulty: difficultyFilter,
          sort: sortOption,
          search: debouncedSearchQuery.length >= 2 ? debouncedSearchQuery : undefined,
          category: categoryFilter !== 'all' ? categoryFilter : undefined,
          authorId: authorFilter.trim() || undefined,
          language: languageFilter !== 'all' ? languageFilter : undefined,
          publishedFrom: publishedFrom || undefined,
          publishedTo: publishedTo || undefined,
          minReadMinutes: minReadMinutesSafe,
          minReactions: minReactionsSafe,
          minViews: minViewsSafe,
          realmId: realmId ?? undefined,
        })
    },
    refetchOnWindowFocus: false,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: LONG_GC_TIME,
    // Retry только на сетевые ошибки
    retry: (failureCount, error: any) => {
      const status = getHttpStatus(error)
      if (status != null && status >= 400 && status < 500) return false
      return failureCount < 3
    },
  })

  const { subscribedHubIds, handleSubscribeToHub } = useHubSubscription()

  const handlePullToRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.articles(realmSlug) })
    await queryClient.invalidateQueries({ queryKey: queryKeys.trendingArticlesSnapshotPrefix(realmSlug) })
    await queryClient.invalidateQueries({ queryKey: queryKeys.trendingAuthorsSnapshotPrefix(realmSlug) })
  }, [queryClient, realmSlug])

  const { pullDistance, isRefreshing } = usePullToRefresh({
    onRefresh: handlePullToRefresh,
    enabled: isMobile,
  })

  const { data: trendingArticles = [], isLoading: loadingTrending } = useQuery({
    queryKey: queryKeys.trendingArticlesSnapshot(realmSlug, 'week', user?.id),
    queryFn: () => getTrendingArticles(user?.id ? String(user.id) : undefined, 20, 'week'),
    staleTime: DEFAULT_STALE_TIME,
    gcTime: LONG_GC_TIME,
    retry: (failureCount, error: unknown) => {
      if (error && typeof error === 'object' && 'response' in error) {
        const res = (error as { response?: { status?: number } }).response
        if (res?.status != null && res.status >= 400 && res.status < 500) return false
      }
      return failureCount < 3
    },
  })

  const { data: trendingAuthorsData = [], isLoading: loadingTrendingAuthors } = useQuery({
    queryKey: queryKeys.trendingAuthorsSnapshot(realmSlug, 'week'),
    queryFn: () => getTrendingAuthors('week', 5),
    staleTime: DEFAULT_STALE_TIME,
    gcTime: LONG_GC_TIME,
    retry: (failureCount, error: unknown) => {
      if (error && typeof error === 'object' && 'response' in error) {
        const res = (error as { response?: { status?: number } }).response
        if (res?.status != null && res.status >= 400 && res.status < 500) return false
      }
      return failureCount < 2
    },
  })

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim().length >= 2) {
        setDebouncedSearchQuery(searchQuery.trim())
      } else {
        setDebouncedSearchQuery('')
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery])

  const { data: _searchResultsData, isLoading: _isSearching } = useQuery({
    queryKey: ['search-articles', realmSlug, debouncedSearchQuery, user?.id],
    queryFn: () =>
      searchArticles(debouncedSearchQuery, user?.id ? String(user.id) : undefined, 0, 10, {
        realmId: realmId ?? undefined,
      }),
    enabled: debouncedSearchQuery.length >= 2,
    // Поиск кэшируем на 2 минуты (результаты могут меняться)
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    // Retry только на сетевые ошибки
    retry: (failureCount, error: any) => {
      const status = getHttpStatus(error)
      if (status != null && status >= 400 && status < 500) return false
      return failureCount < 2
    },
  })

  // const _trendingSummary = useMemo(() => { // Unused, but may be needed in future
  //   if (!trendingArticles.length) return 'No data yet'
  //   return trendingArticles
  //     .slice(0, 3)
  //     .map((article) => article.title)
  //     .join(' • ')
  // }, [trendingArticles])

  const articles = articlesData?.data || []
  const totalRecords = articlesData?.total || 0

  const computedPopularTags = useMemo(() => {
    const tagCounts: Record<string, number> = {}

    const accumulate = (items: Array<{ tags?: string[] | string }>) => {
      items.forEach((item) => {
        const tags = Array.isArray(item.tags)
          ? item.tags
          : typeof item.tags === 'string'
            ? [item.tags]
            : []
        tags
          .map((t) => (typeof t === 'string' ? t.trim() : ''))
          .filter(Boolean)
          .forEach((tag: string) => {
            tagCounts[tag] = (tagCounts[tag] || 0) + 1
          })
      })
    }

    accumulate(articles || [])
    accumulate(trendingArticles || [])

    const ranked = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([tag]) => tag)

    const fallback = ['React', 'TypeScript', 'Next.js', 'Tailwind', 'shadcn/ui']
    return ranked.length ? ranked.slice(0, 12) : fallback
  }, [articles, trendingArticles])

  /** Трендовые статьи. */
  const _sortedTrending = trendingArticles ?? []

  /** Топ авторов: из снимка API; при пустом снимке — fallback по трендовым статьям. */
  const topAuthorsFallback = useMemo(() => {
    const byId: Record<string, { author: Article['author']; score: number }> = {}
    for (const a of trendingArticles || []) {
      const id = String(a.author?.id ?? '')
      if (!id) continue
      const views = a.views ?? 0
      const reactions = a.reactionsCount ?? (a.likes ?? 0) + (a.dislikes ?? 0)
      const score = views + reactions
      if (!byId[id]) byId[id] = { author: a.author, score: 0 }
      byId[id].score += score
    }
    return Object.values(byId)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
  }, [trendingArticles])
  const _topAuthors =
    (trendingAuthorsData?.length ?? 0) > 0 ? trendingAuthorsData : topAuthorsFallback

  const _sidebarTopAuthorsLimit = 5
  const _mobileTrendingLimit = 5
  const _sidebarLoadingTrending = loadingTrending
  const _sidebarLoadingTrendingAuthors = loadingTrendingAuthors

  const rawTotalPages = Math.ceil(totalRecords / pageSize)
  const totalPages = Math.max(1, rawTotalPages || 1)
  const hasMultiplePages = totalRecords > pageSize

  useEffect(() => {
    // Не сбрасываем страницу во время загрузки или если данные еще не загружены
    if (isLoading) {
      return
    }
    // Сбрасываем только если данных действительно нет (не из-за загрузки)
    if (totalRecords === 0 && page !== 1 && !isLoading) {
      setPage(1)
    } else if (page > totalPages && totalPages > 0) {
      setPage(totalPages)
    }
  }, [page, totalPages, totalRecords, isLoading])

  useEffect(() => {
    const storedValue = typeof window !== 'undefined' ? localStorage.getItem('home-spotlight-dismissed') : null
    if (storedValue === 'true') {
      setIsSpotlightDismissed(true)
    }
  }, [])

  const scrollToTop = useCallback(() => {
    document.getElementById('app-shell-scroll')?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const handleTagClick = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    )
    setPage(1)
  }

  // When inside App Shell, provide right panel content (Discover blocks: trending, tags, etc.).
  // Use stable dependency keys (tagsKey, selectedTagsKey) to avoid infinite loop.
  const discoverBlocks = (
    <>
      <SidebarMyHubs />
      <SidebarTrending />
      <SidebarTopAuthors />
      <SidebarPopularTags
        tags={computedPopularTags}
        selectedTags={selectedTags}
        onTagClick={handleTagClick}
      />
    </>
  )
  const tagsKey = useMemo(() => computedPopularTags.join(','), [computedPopularTags])
  const selectedTagsKey = useMemo(() => selectedTags.join(','), [selectedTags])
  useEffect(() => {
    setRightPanelContent(
      <div className="space-y-3 p-3 pt-4">
        {discoverBlocks}
      </div>
    )
    return () => {
      setRightPanelContent(null)
      setRightPanelOpen(false)
    }
  }, [tagsKey, selectedTagsKey, setRightPanelContent, setRightPanelOpen])

  const paginationPages = useMemo(() => {
    const pages: Array<number | 'ellipsis'> = []
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i += 1) {
        pages.push(i)
      }
    } else {
      pages.push(1)
      const start = Math.max(2, page - 1)
      const end = Math.min(totalPages - 1, page + 1)
      if (start > 2) {
        pages.push('ellipsis')
      }
      for (let i = start; i <= end; i += 1) {
        pages.push(i)
      }
      if (end < totalPages - 1) {
        pages.push('ellipsis')
      }
      pages.push(totalPages)
    }
    return pages
  }, [page, totalPages])

  // Show search results panel when focused and has query
  useEffect(() => {
    if (searchInputFocused && searchQuery.trim().length > 0) {
      setShowSearchResults(true)
    } else if (!searchInputFocused) {
      // Delay hiding to allow click on results
      const timer = setTimeout(() => {
        setShowSearchResults(false)
      }, 150)
      return () => clearTimeout(timer)
    }
  }, [searchInputFocused, searchQuery])

  // Close search results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      // Игнорируем клики на пагинацию и кнопки
      if (
        target.closest('nav[aria-label="pagination"]') ||
        target.closest('button') ||
        target.tagName === 'BUTTON'
      ) {
        return
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setShowSearchResults(false)
        setSearchInputFocused(false)
      }
    }

    if (showSearchResults) {
      // Используем capture: false чтобы обработчик срабатывал после обработчиков на кнопках
      document.addEventListener('mousedown', handleClickOutside, { capture: false })
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }
  }, [showSearchResults])

  // Handlers (search UI removed — actions in TopBar via rightActions; keep for potential future use)
  const _handleSearch = useCallback(() => {
    setPage(1)
  }, [])

  const _handleSearchInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value)
  }, [])

  const _handleSearchInputFocus = () => {
    setSearchInputFocused(true)
  }

  const _handleSearchResultClick = useCallback(
    (articleId: string) => {
      setShowSearchResults(false)
      setSearchInputFocused(false)
      navigate(`${communityBase}/articles/${articleId}`)
    },
    [navigate, communityBase]
  )

  const handleArticleClick = useCallback((articleId: string) => {
    navigate(`${communityBase}/articles/${articleId}`)
  }, [navigate])

  const handleClearFilters = () => {
    setSearchQuery('')
    setSelectedTags([])
    setDifficultyFilter('all')
    setSortOption('newest')
    setCategoryFilter('all')
    setAuthorFilter('')
    setLanguageFilter('all')
    setPublishedFrom('')
    setPublishedTo('')
    setMinReadMinutes('')
    setMinReactions('')
    setMinViews('')
    setPage(1)
  }


  // List on mobile/bottom-bar; grid only on desktop MD+ (≥1280px)
  const effectiveViewMode = (hasBottomBar || !isDesktopMdOrUp) ? 'default' : viewMode

  // Функция для циклического переключения форматов отображения (стабильная для эффекта rightActions)
  const handleToggleViewMode = useCallback(() => {
    const currentIndex = viewModeOptions.findIndex((o) => o.id === viewMode)
    const nextIndex = (currentIndex + 1) % viewModeOptions.length
    setViewMode(viewModeOptions[nextIndex].id)
  }, [viewModeOptions, viewMode, setViewMode])

  // When inside App Shell, expose header actions in TopBar: search (command palette) + view mode + filters.
  // Telegram-style: icon-only buttons, no borders/outlines.
  // Use tRef and viewMode only (no t/viewModeOptions in deps) to avoid "Maximum update depth" when t identity changes every render.
  useEffect(() => {
    const ViewIcon = viewModeOptions.find((o) => o.id === viewMode)?.icon ?? Square
    const openCommandPalette = () => useCommandPaletteStore.getState().setOpen(true)
    const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform ?? navigator.userAgent ?? '')
    const searchShortcut = isMac ? tRef.current('home.search.shortcutMac') : tRef.current('home.search.shortcutWin')
    const searchButtonTitle = tRef.current('home.search.buttonTitle', { shortcut: searchShortcut })

    const node = (
      <div className="flex items-center gap-0.5">
        {/* Search: icon opens command palette (Cmd+K / Ctrl+K or click). Shortcut hint only on desktop, subtle. */}
        <button
          type="button"
          onClick={openCommandPalette}
          className="group relative flex items-center justify-center h-10 w-10 min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          aria-label={searchButtonTitle}
          title={searchButtonTitle}
        >
          <MagnifyingGlass size={20} />
          {!hasBottomBar && (
            <span
              className="absolute -bottom-0.5 -right-0.5 rounded bg-muted/60 px-1 text-[8px] font-normal text-muted-foreground/50 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
              aria-hidden
            >
              {searchShortcut}
            </span>
          )}
        </button>

        {/* Filters */}
        <button
          type="button"
          onClick={() => setShowFilters((prev) => !prev)}
          className="flex items-center justify-center h-10 w-10 min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          aria-label={tRef.current('home.filters.title')}
        >
          <SlidersHorizontal className="h-5 w-5" />
        </button>

        {/* View mode — only on desktop MD+ (≥1280px) */}
        {!hasBottomBar && isDesktopMdOrUp && (
          <button
            type="button"
            onClick={handleToggleViewMode}
            className="flex items-center justify-center h-10 w-10 min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            aria-label={tRef.current('home.viewModes.selectViewMode')}
            title={viewModeOptions.find((o) => o.id === viewMode)?.label ?? tRef.current('home.viewModes.selectViewMode')}
          >
            <ViewIcon className="h-5 w-5" />
          </button>
        )}
      </div>
    )

    setRightActions(node)
    return () => setRightActions(null)
  }, [setRightActions, hasBottomBar, isDesktopMdOrUp, handleToggleViewMode, viewMode, viewModeOptions])

  // const _handleDismissSpotlight = () => { // Unused, but may be needed in future
  //   setIsSpotlightDismissed(true)
  //   if (typeof window !== 'undefined') {
  //     localStorage.setItem('home-spotlight-dismissed', 'true')
  //   }
  // }

  return (
    <div className="min-h-screen bg-background relative">
      {(pullDistance > 0 || isRefreshing) && isMobile && (() => {
        const progress = Math.min(pullDistance / PULL_THRESHOLD, 1)
        const ready = pullDistance >= PULL_THRESHOLD
        const circumference = 2 * Math.PI * 10 // r=10
        const strokeOffset = circumference * (1 - progress)
        return (
          <div
            className="fixed left-0 right-0 top-0 z-[100] flex items-center justify-center pt-[env(safe-area-inset-top)] h-12 pointer-events-none will-change-transform"
            style={{
              transform: `translateY(${isRefreshing ? 4 : Math.min(pullDistance * 0.6, 56)}px)`,
              opacity: isRefreshing ? 1 : Math.max(progress * 1.2, 0),
              transition: pullDistance === 0 && !isRefreshing
                ? 'transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1), opacity 0.25s ease'
                : 'none',
            }}
            aria-live="polite"
            aria-busy={isRefreshing}
          >
            <div
              className={cn(
                'relative flex items-center justify-center rounded-full h-9 w-9 shadow-md border border-border/40',
                'bg-background/95 backdrop-blur-md',
                isRefreshing && 'animate-pulse'
              )}
              style={{
                transform: `scale(${isRefreshing ? 1 : 0.7 + progress * 0.3})`,
                transition: pullDistance === 0 && !isRefreshing
                  ? 'transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1)'
                  : 'transform 0.08s ease-out',
              }}
            >
              {/* Progress ring */}
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 36 36" fill="none" aria-hidden>
                <circle
                  cx="18" cy="18" r="10"
                  stroke="hsl(var(--primary) / 0.15)"
                  strokeWidth="2"
                  fill="none"
                />
                {!isRefreshing && (
                  <circle
                    cx="18" cy="18" r="10"
                    stroke="hsl(var(--primary))"
                    strokeWidth="2"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                    className="transition-[stroke-dashoffset] duration-100 ease-out"
                  />
                )}
              </svg>
              {isRefreshing ? (
                <CircleNotch size={16} className="animate-spin text-primary" aria-hidden />
              ) : (
                <ArrowDown
                  className="h-3.5 w-3.5 text-primary/80 transition-transform duration-200 ease-out"
                  style={{ transform: ready ? 'rotate(180deg)' : 'rotate(0deg)' }}
                  aria-hidden
                />
              )}
            </div>
          </div>
        )
      })()}
      {(() => {
        const feedContent = (
          <>
        {/* HERO BLOCK DISABLED - Чтобы включить обратно, раскомментируйте код ниже и удалите этот комментарий */}
        {/* 
        {!isSpotlightDismissed && (
        <section className="relative overflow-hidden rounded-[var(--radius-lg)] sm:rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle p-6 sm:p-6 shadow-sm">
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-3 top-3 h-8 w-8 sm:h-8 sm:w-8 rounded-full text-muted-foreground transition hover:bg-surface-hover hover:text-foreground"
            onClick={handleDismissSpotlight}
            aria-label={t('home.spotlight.dismiss')}
          >
            <X size={16} className="sm:w-3.5 sm:h-3.5" />
          </Button>
          <div className="flex flex-col gap-6 sm:gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-6 sm:space-y-6 lg:max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-border/50 bg-background px-3 sm:px-3 py-1 text-xs sm:text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">
                <Sparkle size={12} />
                {t('home.spotlight.title')}
              </div>
              <div className="space-y-3 sm:space-y-3">
                <h1 className="text-3xl sm:text-3xl lg:text-4xl font-bold tracking-tight">
                  {t('home.spotlight.heading')}
                </h1>
                <p className="text-sm sm:text-sm text-muted-foreground">
                  {t('home.spotlight.description')}
                </p>
              </div>

              <div className="grid gap-4 sm:gap-4">
                {forumSpotlights.slice(0, 2).map((spotlight) => (
                  <button
                    key={spotlight.id}
                    type="button"
                    className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-transparent bg-background/70 px-4 sm:px-4 py-4 sm:py-4 text-left transition hover:border-border hover:bg-surface-hover"
                    onClick={() => navigate(`${communityBase}/articles/${spotlight.id}`)}
                        >
                    <span className="text-sm sm:text-sm font-semibold text-foreground leading-tight">{spotlight.title}</span>
                    <span className="text-xs sm:text-xs text-muted-foreground line-clamp-2">{spotlight.summary}</span>
                    <span className="text-xs sm:text-xs text-muted-foreground">{spotlight.author} · {spotlight.reads.toLocaleString()} reads</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex w-full lg:max-w-xs flex-col gap-3 sm:gap-3 rounded-[var(--radius-lg)] border border-border/60 bg-background/80 p-4 sm:p-4 shadow-sm">
              <p className="text-xs sm:text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">{t('home.quickDestinations.title')}</p>
              {quickDestinations.map((destination) => (
                <button
                  key={destination.label}
                  type="button"
                  className="flex items-center gap-3 sm:gap-3 rounded-[var(--radius-lg)] border border-transparent px-4 sm:px-4 py-3 sm:py-3 text-left transition hover:border-border hover:bg-surface-hover"
                  onClick={destination.action}
                >
                  <destination.icon className="h-5 w-5 sm:h-5 sm:w-5 text-primary shrink-0" />
                  <span className="flex flex-col items-start gap-1 sm:gap-1 min-w-0">
                    <span className="text-sm sm:text-sm font-semibold text-foreground truncate w-full">{destination.label}</span>
                    <span className="text-xs sm:text-xs text-muted-foreground line-clamp-1">{destination.description}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
        )}
        */}

        <div className="space-y-3 sm:space-y-4">
            <div data-main-feed>
            {isLoading ? (
              effectiveViewMode === 'square' ? (
                isDesktopMdOrUp ? (
                  <div className="flex items-stretch gap-4">
                    <div className="flex-1 flex flex-col gap-4">
                      {Array.from({ length: Math.ceil(pageSize / 2) }).map((_, i) => (
                        <ArticleCardSquareSkeleton key={`left-${i}`} />
                      ))}
                    </div>
                    <div className="flex-1 flex flex-col gap-4">
                      {Array.from({ length: Math.floor(pageSize / 2) }).map((_, i) => (
                        <ArticleCardSquareSkeleton key={`right-${i}`} />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {Array.from({ length: pageSize }).map((_, i) => (
                      <ArticleCardSquareSkeleton key={i} />
                    ))}
                  </div>
                )
              ) : (
                <div className="space-y-3 sm:space-y-4 lg:space-y-5">
                  {Array.from({ length: pageSize }).map((_, i) => (
                    <ArticleCardSkeleton key={i} />
                  ))}
                </div>
              )
            ) : articlesError ? (
              <Card className="border-0 shadow-none bg-surface-subtle">
                <CardContent className="flex flex-col items-center justify-center py-12 sm:py-12 text-center px-4">
                  <p className="text-lg sm:text-lg font-medium text-destructive">{t('home.articles.error')}</p>
                  <p className="mt-2 text-sm sm:text-sm text-muted-foreground">
                    {getHttpStatus(articlesError) === 429 
                      ? t('home.articles.rateLimitError')
                      : t('home.articles.errorDescription')}
                  </p>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      queryClient.invalidateQueries({ queryKey: queryKeys.articles(realmSlug) })
                    }} 
                    className="mt-4 h-10 sm:h-10 text-sm sm:text-sm"
                  >
                    {t('home.articles.retry')}
                  </Button>
                </CardContent>
              </Card>
            ) : articles.length === 0 ? (
              <Card className="border-0 shadow-none bg-surface-subtle">
                <CardContent className="flex flex-col items-center justify-center py-12 sm:py-12 text-center px-4">
                  <p className="text-lg sm:text-lg font-medium">{t('home.articles.notFound')}</p>
                  <p className="mt-2 text-sm sm:text-sm text-muted-foreground">{t('home.articles.notFoundDescription')}</p>
                  <Button variant="outline" onClick={handleClearFilters} className="mt-4 h-10 sm:h-10 text-sm sm:text-sm">
                    {t('home.articles.clearFilters')}
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <>
                {effectiveViewMode === 'square' ? (
                  isDesktopMdOrUp ? (
                    <TwoColumnMasonry
                      articles={articles}
                      shouldReduceMotion={shouldReduceMotion}
                      handleTagClick={handleTagClick}
                      handleArticleClick={handleArticleClick}
                      placeholderText={t('home.articles.moreComingSoon') || "Больше интересного впереди..."}
                    />
                  ) : (
                    <div className="flex flex-col gap-4">
                      {articles.map((article, idx) => (
                        <motion.div
                          key={article.id}
                          initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={
                            shouldReduceMotion
                              ? { duration: 0 }
                              : { duration: 0.25, delay: Math.min(idx * 0.06, 0.45) }
                          }
                          className="break-inside-avoid mb-4"
                        >
                          <ArticleCardSquare
                            article={article}
                            onTagClick={handleTagClick}
                            onArticleClick={handleArticleClick}
                          />
                        </motion.div>
                      ))}
                      {/* Placeholder to balance the masonry grid */}
                      <div className="break-inside-avoid mb-4 min-h-[200px] rounded-[var(--radius-lg)] border-2 border-dashed border-border/40 bg-surface-subtle/20 flex flex-col items-center justify-center text-muted-foreground/60 p-6 text-center select-none">
                        <div className="rounded-full bg-surface-subtle p-3 mb-3">
                          <Sparkle className="w-5 h-5 text-primary/60" />
                        </div>
                        <span className="text-sm font-medium">{t('home.articles.moreComingSoon') || "Больше интересного впереди..."}</span>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="space-y-3 sm:space-y-4 lg:space-y-5">
                    {articles.map((article, idx) => (
                      <motion.div
                        key={article.id}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={
                          shouldReduceMotion
                            ? { duration: 0 }
                            : { duration: 0.25, delay: Math.min(idx * 0.06, 0.45) }
                        }
                      >
                        <ArticleCard
                          article={article}
                          onTagClick={handleTagClick}
                          onArticleClick={handleArticleClick}
                          subscribedHubIds={subscribedHubIds}
                          onSubscribeToHub={user ? handleSubscribeToHub : undefined}
                        />
                      </motion.div>
                    ))}
                  </div>
                )}

                {hasMultiplePages && (
                  <div className="pt-6 sm:pt-6" onClick={(e) => e.stopPropagation()}>
                    <Pagination>
                      <PaginationContent className="flex-wrap gap-2 sm:gap-2">
                      <PaginationItem>
                        <PaginationPrevious
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              const newPage = Math.max(1, page - 1)
                              setPage(newPage)
                              scrollToTop()
                            }}
                            onMouseDown={(e) => {
                              e.stopPropagation()
                            }}
                            disabled={page === 1}
                          />
                      </PaginationItem>
                      {paginationPages.map((item, idx) =>
                        item === 'ellipsis' ? (
                            <PaginationItem key={`ellipsis-${idx}`} className="hidden sm:flex">
                            <PaginationEllipsis />
                          </PaginationItem>
                        ) : (
                          <PaginationItem key={item}>
                            <PaginationLink
                              isActive={page === item}
                                onClick={(e) => {
                                  e.preventDefault()
                                  e.stopPropagation()
                                  const pageNum = item as number
                                  if (pageNum !== page) {
                                    setPage(pageNum)
                                    scrollToTop()
                                  }
                                }}
                                onMouseDown={(e) => {
                                  e.stopPropagation()
                              }}
                            >
                              {item}
                            </PaginationLink>
                          </PaginationItem>
                        )
                      )}
                      <PaginationItem>
                        <PaginationNext
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              const newPage = Math.min(totalPages, page + 1)
                              setPage(newPage)
                              scrollToTop()
                            }}
                            onMouseDown={(e) => {
                              e.stopPropagation()
                            }}
                            disabled={page === totalPages}
                          />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                  </div>
                )}
              </>
            )}
            </div>
          </div>
          </>
        )
        return (
          <main
            id="main"
            className="w-full min-w-0 space-y-6 sm:space-y-8 lg:space-y-10 p-4 sm:p-6 pb-4 sm:pb-6 relative"
          >
            <div className="min-w-0 w-full space-y-3 sm:space-y-4 lg:space-y-5">
              {feedContent}
            </div>
          </main>
        )
      })()}

      <FiltersDrawer
        open={showFilters}
        onOpenChange={setShowFilters}
        selectedTags={selectedTags}
        difficulty={difficultyFilter}
        sortOption={sortOption}
        allTags={computedPopularTags}
        category={categoryFilter}
        author={authorFilter}
        language={languageFilter}
        publishedFrom={publishedFrom}
        publishedTo={publishedTo}
        minReadMinutes={minReadMinutes}
        minReactions={minReactions}
        minViews={minViews}
        categoryOptions={categoryOptions}
        languageOptions={languageOptions}
        isMobile={isMobileView}
        onApply={({ tags, difficulty, sort, category, author, language, publishedFrom: from, publishedTo: to, minReadMinutes: readMinutes, minReactions: reactions, minViews: views }) => {
          setSelectedTags(tags)
          setDifficultyFilter(difficulty)
          setSortOption(sort)
          setCategoryFilter(category)
          setAuthorFilter(author)
          setLanguageFilter(language)
          setPublishedFrom(from)
          setPublishedTo(to)
          setMinReadMinutes(readMinutes)
          setMinReactions(reactions)
          setMinViews(views)
          setPage(1)
        }}
        onClear={handleClearFilters}
      />
    </div>
  )
}

// function _StatTile({ // Unused, but may be needed in future
//   label,
//   value,
//   description,
//   compact,
// }: {
//   label: string
//   value: string | number
//   description?: string
//   compact?: boolean
// }) {
//   const displayValue =
//     typeof value === 'number' && !Number.isNaN(value) ? value.toLocaleString() : value || '—'
//
//   return (
//     <Card className="h-full border-border/60 bg-background shadow-sm">
//       <CardHeader className="space-y-1">
//         <CardDescription className="text-xs uppercase tracking-wide text-muted-foreground">
//           {label}
//         </CardDescription>
//         <CardTitle className={cn('truncate text-2xl font-semibold', compact && 'text-base font-medium')}>
//           {displayValue}
//         </CardTitle>
//       </CardHeader>
//       {description && (
//         <CardContent className="pt-0 text-xs text-muted-foreground">{description}</CardContent>
//       )}
//     </Card>
//   )
// }
