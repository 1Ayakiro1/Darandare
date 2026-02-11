import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Rows,
  FolderOpen,
  Plus,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Loader2,
  MessageSquare,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { getArticles, getTrendingArticles, getTrendingAuthors, searchArticles, type ArticleSortOption, type ArticleDifficulty } from '@/api/articles'
import { getCollections } from '@/api/collections'
import type { Article } from '@/types/article'
import type { Collection } from '@/types/collection'
import { useAuthStore } from '@/stores/authStore'
import { useViewModeStore } from '@/stores/viewModeStore'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArticleCard } from '@/components/ArticleCard'
import { ArticleCardLine } from '@/components/ArticleCardLine'
import { ArticleCardSquare } from '@/components/ArticleCardSquare'
import { SiteHeader } from '@/components/SiteHeader'
// import { networkingOpportunities, featuredCourses } from '@/data/mockSections' // Unused, but may be needed in future
// Select components - temporarily unused but may be needed for future filter UI
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from '@/components/ui/select'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { usePullToRefresh, PULL_THRESHOLD } from '@/hooks/usePullToRefresh'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { MOBILE_BREAKPOINT } from '@/lib/constants'
import { normalizeR2Url } from '@/lib/r2-url-helper'
import { FiltersDrawer } from '@/components/FiltersDrawer'
import { ScrollableWithVerticalFade } from '@/components/ScrollableWithVerticalFade'

/** Отображаемое имя автора: tag → nickname → username. */
function authorDisplay(a: { tag?: string; nickname?: string; username?: string } | null | undefined): string {
  if (!a) return '—'
  return (a.tag || a.nickname || a.username || '—').trim() || '—'
}

/** Баннер автора из профиля. */
function getAuthorBanner(author: Article['author'] | null | undefined): string | null {
  if (!author) return null
  return (
    author.coverImageUrl ??
    author.coverImage ??
    (author as { cover_image?: string }).cover_image ??
    (author as { cover_url?: string }).cover_url ??
    (author as { banner_url?: string }).banner_url ??
    null
  )
}

export default function HomePage() {
  const { t } = useTranslation()
  useDocumentTitle(t('header.community'))
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const viewMode = useViewModeStore((s) => s.mode)
  const setViewMode = useViewModeStore((s) => s.setMode)

  // Map old difficulty values to new ones for backward compatibility
  // const _getDifficultyKey = (difficulty: string | undefined): string => { // Unused, but may be needed in future
  //   if (!difficulty) return ''
  //   const difficultyMap: Record<string, string> = {
  //     'easy': 'beginner',
  //     'medium': 'intermediate',
  //     'hard': 'advanced',
  //     'beginner': 'beginner',
  //     'intermediate': 'intermediate',
  //     'advanced': 'advanced',
  //   }
  //   return difficultyMap[difficulty.toLowerCase()] || difficulty
  // }
  const viewModeOptions: Array<{
    id: 'default' | 'line' | 'square'
    label: string
    icon: LucideIcon
  }> = [
    {
      id: 'default',
      label: t('home.viewModes.standardCards'),
      icon: Rows,
    },
    {
      id: 'line',
      label: t('home.viewModes.compactList'),
      icon: List,
    },
    {
      id: 'square',
      label: t('home.viewModes.gridView'),
      icon: LayoutGrid,
    },
  ]
  // State
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [isMobileView, setIsMobileView] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  )
  // Убрали isViewModeExpanded - теперь переключаем форматы по клику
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
  const [showScrollToTop, setShowScrollToTop] = useState(false)
  const searchContainerRef = useRef<HTMLDivElement>(null)
  const sidebarScrollRef = useRef<HTMLDivElement>(null)
  const [sidebarScrollFade, setSidebarScrollFade] = useState({ left: false, right: true })

  const updateSidebarScrollFade = useCallback(() => {
    const el = sidebarScrollRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    const threshold = 8
    setSidebarScrollFade({
      left: scrollLeft > threshold,
      right: scrollLeft + clientWidth < scrollWidth - threshold,
    })
  }, [])

  // Синхронизируем ref с состоянием
  useEffect(() => {
    pageRef.current = page
  }, [page])
  
  useEffect(() => {
    const handleResize = () => setIsMobileView(window.innerWidth < 768)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])
  
  const pageSize = 20
  const categoryOptions = ['all', 'Frontend', 'Backend', 'DevOps', 'AI', 'Product', 'Design']
  const languageOptions = ['all', 'en', 'ru', 'es', 'de', 'fr']
  // const _quickDestinations = useMemo( // Unused, but may be needed in future
  //   () => [
  //     {
  //       label: t('home.quickDestinations.networking'),
  //       description: t('home.quickDestinations.networkingDescription'),
  //       icon: Compass,
  //       action: () => navigate('/networking'),
  //     },
  //     {
  //       label: t('home.quickDestinations.courses'),
  //       description: t('home.quickDestinations.coursesDescription'),
  //       icon: GraduationCap,
  //       action: () => navigate('/courses'),
  //     },
  //     {
  //       label: t('home.quickDestinations.developers'),
  //       description: t('home.quickDestinations.developersDescription'),
  //       icon: Terminal,
  //       action: () => navigate('/developers'),
  //     },
  //   ],
  //   [navigate, t]
  // )
  // const _openNetworking = useMemo( // Unused, but may be needed in future
  //   () => networkingOpportunities.filter((item) => item.status === 'open').length,
  //   []
  // )
  // const _upcomingCourses = useMemo(() => featuredCourses.length, []) // Unused, but may be needed in future

  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)

  // Queries с оптимизированными настройками для высокой нагрузки
  const { data: articlesData, isLoading, error: articlesError } = useQuery({
    queryKey: [
      'articles',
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
      try {
        const minReadMinutesSafe = typeof minReadMinutes === 'number' ? minReadMinutes : undefined
        const minReactionsSafe = typeof minReactions === 'number' ? minReactions : undefined
        const minViewsSafe = typeof minViews === 'number' ? minViews : undefined
        const result = await getArticles({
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
      });
        return result;
      } catch (error) {
        throw error;
      }
    },
    enabled: true,
    refetchOnWindowFocus: false,
    // Cache articles for 30s — users navigating back won't trigger redundant refetches
    staleTime: 30_000,
    gcTime: 30 * 60 * 1000,
    // Retry только на сетевые ошибки
    retry: (failureCount, error: any) => {
      if (error?.response?.status >= 400 && error?.response?.status < 500) {
        return false
      }
      return failureCount < 3
    },
  })

  const handlePullToRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['articles'] })
    await queryClient.invalidateQueries({ queryKey: ['trending-articles-snapshot'] })
    await queryClient.invalidateQueries({ queryKey: ['trending-authors-snapshot'] })
  }, [queryClient])

  const { pullDistance, isRefreshing } = usePullToRefresh({
    onRefresh: handlePullToRefresh,
    enabled: isMobile,
  })

  const { data: trendingArticles = [], isLoading: loadingTrending } = useQuery({
    queryKey: ['trending-articles-snapshot', 'week', user?.id],
    queryFn: () => getTrendingArticles(user?.id ? String(user.id) : undefined, 20, 'week'),
    enabled: true,
    refetchOnMount: true,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: (failureCount, error: unknown) => {
      if (error && typeof error === 'object' && 'response' in error) {
        const res = (error as { response?: { status?: number } }).response
        if (res?.status != null && res.status >= 400 && res.status < 500) return false
      }
      return failureCount < 3
    },
  })

  const { data: trendingAuthorsData = [], isLoading: loadingTrendingAuthors } = useQuery({
    queryKey: ['trending-authors-snapshot', 'week'],
    queryFn: () => getTrendingAuthors('week', 5),
    enabled: true,
    refetchOnMount: true,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: (failureCount, error: unknown) => {
      if (error && typeof error === 'object' && 'response' in error) {
        const res = (error as { response?: { status?: number } }).response
        if (res?.status != null && res.status >= 400 && res.status < 500) return false
      }
      return failureCount < 2
    },
  })

  const { data: collectionsData, isLoading: loadingCollections, error: collectionsError } = useQuery({
    queryKey: ['collections-home', 3],
    queryFn: () => getCollections({ page: 1, pageSize: 3, sort: 'likes' }),
    staleTime: 5 * 60 * 1000,
    retry: false, // Не повторять запрос при ошибке (избегаем бесконечной рекурсии)
  })

  useEffect(() => {
    const el = sidebarScrollRef.current
    if (!el) return
    updateSidebarScrollFade()
    const ro = new ResizeObserver(updateSidebarScrollFade)
    ro.observe(el)
    return () => ro.disconnect()
  }, [updateSidebarScrollFade, trendingArticles, trendingAuthorsData, collectionsData])

  // Обрабатываем ошибки коллекций отдельно
  useEffect(() => {
    if (collectionsError) {
      // Тихо игнорируем ошибки коллекций, чтобы не ломать главную страницу
      console.warn('Failed to load collections:', collectionsError)
    }
  }, [collectionsError])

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

  const { data: searchResultsData, isLoading: isSearching } = useQuery({
    queryKey: ['search-articles', debouncedSearchQuery, user?.id],
    queryFn: () => searchArticles(debouncedSearchQuery, user?.id ? String(user.id) : undefined, 0, 10),
    enabled: debouncedSearchQuery.length >= 2,
    // Поиск кэшируем на 2 минуты (результаты могут меняться)
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    // Retry только на сетевые ошибки
    retry: (failureCount, error: any) => {
      if (error?.response?.status >= 400 && error?.response?.status < 500) {
        return false
      }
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
  const sortedTrending = trendingArticles ?? []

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
  const topAuthors =
    (trendingAuthorsData?.length ?? 0) > 0 ? trendingAuthorsData : topAuthorsFallback

  const sidebarTopAuthorsLimit = 5
  const mobileTrendingLimit = 5
  const sidebarCollections = collectionsData
  const sidebarCollectionsLoading = loadingCollections
  const sidebarLoadingTrending = loadingTrending
  const sidebarLoadingTrendingAuthors = loadingTrendingAuthors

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

  // Отслеживание прокрутки для кнопки "Scroll to top"
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop
      setShowScrollToTop(scrollY > 400) // Показываем кнопку после прокрутки на 400px
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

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

  // Handlers
  const handleSearch = useCallback(() => {
    // При нажатии Enter применяем поиск к основному списку статей
    // Поиск уже применяется через debouncedSearchQuery в queryKey
    // Просто сбрасываем страницу на первую
    setPage(1)
  }, [])

  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value)
  }

  const handleSearchInputFocus = () => {
    setSearchInputFocused(true)
  }

  const handleSearchResultClick = (articleId: string) => {
    setShowSearchResults(false)
    setSearchInputFocused(false)
    navigate(`/article/${articleId}`)
  }
  
  const handleArticleClick = useCallback((articleId: string) => {
    navigate(`/article/${articleId}`)
  }, [navigate])

  const handleTagClick = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    )
    setPage(1)
  }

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


  // Функция для циклического переключения форматов отображения
  const handleToggleViewMode = () => {
    const currentIndex = viewModeOptions.findIndex((option) => option.id === viewMode)
    const nextIndex = (currentIndex + 1) % viewModeOptions.length
    setViewMode(viewModeOptions[nextIndex].id)
  }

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
                <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden />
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
      <SiteHeader />

      <main id="main" className="container space-y-6 sm:space-y-8 lg:space-y-10 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6">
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
            <X className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          </Button>
          <div className="flex flex-col gap-6 sm:gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-6 sm:space-y-6 lg:max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-border/50 bg-background px-3 sm:px-3 py-1 text-xs sm:text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">
                <Sparkles className="h-3 w-3 sm:h-3 sm:w-3" />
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
                    onClick={() => navigate(`/article/${spotlight.id}`)}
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

        <section className="flex flex-col gap-4 sm:gap-6 lg:grid lg:grid-cols-[1fr_300px] lg:gap-6 w-full max-w-full">
          <div className="space-y-6 order-2 lg:order-1 min-w-0">
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="relative flex-1 min-w-0" ref={searchContainerRef}>
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground z-10" />
                  <Input
                    type="text"
                    placeholder={t('home.search.placeholder')}
                    value={searchQuery}
                    onChange={handleSearchInputChange}
                    onFocus={handleSearchInputFocus}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleSearch()
                        setShowSearchResults(false)
                        setSearchInputFocused(false)
                        // Фокус убирается автоматически при закрытии результатов
                      } else if (e.key === 'Escape') {
                        setShowSearchResults(false)
                        setSearchInputFocused(false)
                        setSearchQuery('')
                      }
                    }}
                    className="pl-10 sm:pl-9 h-10 text-sm rounded-[var(--radius-sm)] border-border/60 bg-surface-subtle"
                  />
                  {showSearchResults && (
                    <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-background border border-border rounded-[var(--radius-md)] shadow-lg max-h-[400px] overflow-y-auto">
                      {isSearching ? (
                        <div className="flex items-center justify-center py-8">
                          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                </div>
                      ) : debouncedSearchQuery.length < 2 && searchQuery.trim().length > 0 ? (
                        <div className="px-4 py-6 text-center text-sm text-muted-foreground">
                          {t('home.search.typeToSearch')}
                        </div>
                      ) : (searchResultsData?.data?.length ?? 0) === 0 && debouncedSearchQuery.length >= 2 ? (
                        <div className="px-4 py-6 text-center text-sm text-muted-foreground">
                          {t('home.search.noResults', { query: debouncedSearchQuery })}
                        </div>
                      ) : (searchResultsData?.data?.length ?? 0) > 0 ? (
                        <div className="py-2">
                          <div className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide border-b border-border">
                            {t('home.search.results')}
                          </div>
                          {searchResultsData?.data?.map((article: Article) => (
                            <button
                              key={article.id}
                              type="button"
                              onClick={() => handleSearchResultClick(article.id)}
                              className="w-full px-4 py-3 text-left hover:bg-surface-hover transition-colors border-b border-border/50 last:border-b-0"
                            >
                              <div className="flex items-start gap-3">
                                {article.previewImage && (
                                  <img
                                    src={article.previewImage}
                                    alt={article.title}
                                    className="w-12 h-12 sm:w-16 sm:h-16 rounded-[var(--radius-md)] object-cover shrink-0"
                                  />
                                )}
                                <div className="flex-1 min-w-0 space-y-1">
                                  <p className="text-sm sm:text-base font-semibold text-foreground break-words overflow-wrap-anywhere" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                                    {article.title}
                                  </p>
                                  {article.excerpt && (
                                    <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">
                                      {article.excerpt}
                                    </p>
                                  )}
                                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <span>{article.author.username}</span>
                                    {article.tags.length > 0 && (
                                      <>
                                        <span>•</span>
                                        <span className="truncate">{article.tags.slice(0, 2).join(', ')}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </button>
                          ))}
                          {(searchResultsData?.data?.length ?? 0) >= 10 && (
                            <button
                              type="button"
                              onClick={() => {
                                handleSearch()
                                setShowSearchResults(false)
                                setSearchInputFocused(false)
                              }}
                              className="w-full px-4 py-3 text-sm font-medium text-primary hover:bg-surface-hover transition-colors border-t border-border"
                            >
                              {t('home.search.viewAll', { query: debouncedSearchQuery })}
                            </button>
                          )}
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <div className="flex items-center border border-border/60 bg-surface-subtle rounded-[var(--radius-sm)] h-10 overflow-hidden">
                    <button
                      type="button"
                      onClick={handleToggleViewMode}
                      className="flex items-center justify-center h-10 w-10 hover:bg-surface-hover transition-colors"
                      aria-label={t('home.viewModes.selectViewMode')}
                      title={(() => {
                        const currentOption = viewModeOptions.find((option) => option.id === viewMode)
                        return currentOption?.label || t('home.viewModes.selectViewMode')
                      })()}
                    >
                      {(() => {
                        const currentOption = viewModeOptions.find((option) => option.id === viewMode)
                        const Icon = currentOption?.icon
                        return Icon ? <Icon className="h-4 w-4" /> : null
                      })()}
                    </button>
                    <div className="h-4 w-px bg-border" />
                    <button
                      type="button"
                      onClick={() => setShowFilters(!showFilters)}
                      className="flex items-center justify-center h-10 w-10 hover:bg-surface-hover transition-colors"
                      aria-label={t('home.filters.title')}
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {selectedTags.length > 0 && (
                <div className="flex flex-wrap items-start gap-2">
                  <span className="text-xs sm:text-sm text-muted-foreground">{t('home.filters.label')}</span>
                  {selectedTags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="cursor-pointer bg-primary/10 text-primary hover:bg-primary/15 transition-colors text-xs sm:text-xs break-words overflow-wrap-anywhere"
                      style={{ wordBreak: 'break-word', overflowWrap: 'anywhere', maxWidth: '100%' }}
                      onClick={() => handleTagClick(tag)}
                    >
                      {tag} ×
                    </Badge>
                  ))}
                  <Button variant="ghost" size="sm" onClick={handleClearFilters} className="h-7 text-xs px-2 sm:px-3">
                    {t('home.filters.clearAll')}
                  </Button>
                </div>
              )}
              {difficultyFilter !== 'all' && (
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                  <span className="text-muted-foreground">{t('home.filters.difficulty')}</span>
                  <Badge variant="outline" className="capitalize text-xs">
                    {t(`home.filtersDrawer.${difficultyFilter}`)}
                  </Badge>
                  <Button variant="ghost" size="sm" onClick={() => setDifficultyFilter('all')} className="h-7 px-2 sm:px-3 text-xs">
                    {t('home.filters.reset')}
                  </Button>
                </div>
              )}
              {(categoryFilter !== 'all' || languageFilter !== 'all' || authorFilter.trim() || publishedFrom || publishedTo || minReadMinutes !== '' || minReactions !== '' || minViews !== '') && (
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                  <span className="text-muted-foreground">{t('home.filters.more')}</span>
                  {categoryFilter !== 'all' && (
                    <Badge variant="outline" className="text-xs">
                      {t('home.filtersDrawer.category')}: {categoryFilter}
                    </Badge>
                  )}
                  {languageFilter !== 'all' && (
                    <Badge variant="outline" className="text-xs">
                      {t('home.filtersDrawer.language')}: {languageFilter.toUpperCase()}
                    </Badge>
                  )}
                  {authorFilter.trim() && (
                    <Badge variant="outline" className="text-xs">
                      {t('home.filtersDrawer.author')}: {authorFilter.trim()}
                    </Badge>
                  )}
                  {(publishedFrom || publishedTo) && (
                    <Badge variant="outline" className="text-xs">
                      {publishedFrom || '—'} → {publishedTo || '—'}
                    </Badge>
                  )}
                  {minReadMinutes !== '' && (
                    <Badge variant="outline" className="text-xs">
                      {t('home.filtersDrawer.minReadMinutes')}: {minReadMinutes}
                    </Badge>
                  )}
                  {minReactions !== '' && (
                    <Badge variant="outline" className="text-xs">
                      {t('home.filtersDrawer.minReactions')}: {minReactions}
                    </Badge>
                  )}
                  {minViews !== '' && (
                    <Badge variant="outline" className="text-xs">
                      {t('home.filtersDrawer.minViews')}: {minViews}
                    </Badge>
                  )}
                  <Button variant="ghost" size="sm" onClick={handleClearFilters} className="h-7 text-xs px-2 sm:px-3">
                    {t('home.filters.clearAll')}
                  </Button>
                </div>
              )}
            </div>

            <div data-main-feed>
            {isLoading ? (
              <div className={viewMode === 'square' ? 'grid gap-3 sm:gap-3 sm:grid-cols-2' : 'space-y-3'}>
                {Array.from({ length: pageSize }).map((_, i) => {
                  if (viewMode === 'line') {
                    return <ArticleCardLineSkeleton key={i} />
                  }
                  if (viewMode === 'square') {
                    return <ArticleCardSquareSkeleton key={i} />
                  }
                  return <ArticleCardSkeleton key={i} />
                })}
              </div>
            ) : articlesError ? (
              <Card className="border-dashed border-destructive/50">
                <CardContent className="flex flex-col items-center justify-center py-12 sm:py-12 text-center px-4">
                  <p className="text-lg sm:text-lg font-medium text-destructive">{t('home.articles.error')}</p>
                  <p className="mt-2 text-sm sm:text-sm text-muted-foreground">
                    {articlesError?.response?.status === 429 
                      ? t('home.articles.rateLimitError')
                      : t('home.articles.errorDescription')}
                  </p>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      queryClient.invalidateQueries({ queryKey: ['articles'] })
                    }} 
                    className="mt-4 h-10 sm:h-10 text-sm sm:text-sm"
                  >
                    {t('home.articles.retry')}
                  </Button>
                </CardContent>
              </Card>
            ) : articles.length === 0 ? (
              <Card className="border-dashed">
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
                <div className={viewMode === 'square' ? 'grid gap-3 sm:gap-3 sm:grid-cols-2' : 'space-y-3'}>
                  {articles.map((article) => {
                    if (viewMode === 'line') {
                      return (
                        <ArticleCardLine
                          key={article.id}
                          article={article}
                          onTagClick={handleTagClick}
                          onArticleClick={handleArticleClick}
                        />
                      )
                    }
                    if (viewMode === 'square') {
                      return (
                        <ArticleCardSquare
                          key={article.id}
                          article={article}
                          onTagClick={handleTagClick}
                          onArticleClick={handleArticleClick}
                        />
                      )
                    }
                    return (
                      <ArticleCard
                        key={article.id}
                        article={article}
                        onTagClick={handleTagClick}
                        onArticleClick={handleArticleClick}
                      />
                    )
                  })}
                </div>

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
                              window.scrollTo({ top: 0, behavior: 'smooth' })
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
                                    window.scrollTo({ top: 0, behavior: 'smooth' })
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
                              window.scrollTo({ top: 0, behavior: 'smooth' })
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

          {/* Sidebar - На мобильных горизонтальная прокрутка, на десктопе вертикальный стек */}
          <aside className="order-1 lg:order-2 min-w-0 max-w-full">
            {/* Мобильная версия: горизонтальная прокрутка с подсказками по краям */}
            <div className="lg:hidden overflow-hidden">
              <div className="relative">
                <div
                  ref={sidebarScrollRef}
                  onScroll={updateSidebarScrollFade}
                  className="flex h-[13rem] gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide items-stretch"
                >
                {/* Trending Card - Mobile */}
                <div className="snap-start shrink-0 w-[280px] h-full rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm flex flex-col min-h-0">
                  <div className="p-4 flex flex-col flex-1 min-h-0">
                    <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50 shrink-0">
                      <span className="text-sm font-semibold text-foreground">{t('home.trending.title')}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs px-2 text-muted-foreground hover:text-primary shrink-0"
                        onClick={() => navigate('/trending')}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                    {sidebarLoadingTrending ? (
                      <div className="flex-1 min-h-0 overflow-y-auto space-y-2">
                        {Array.from({ length: 4 }).map((_, i) => (
                          <div key={i} className="rounded-[var(--radius-md)] p-2.5 space-y-1.5">
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-3 w-4/5" />
                            <div className="flex gap-2 pt-0.5">
                              <Skeleton className="h-3 w-14" />
                              <Skeleton className="h-3 w-10" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : sortedTrending.length === 0 ? (
                      <div className="rounded-[var(--radius-md)] border border-dashed border-border/50 bg-surface-subtle py-8 text-center">
                        <p className="text-xs text-muted-foreground">{t('home.trending.nothingYet')}</p>
                      </div>
                    ) : sortedTrending.slice(0, mobileTrendingLimit).length > 2 ? (
                      <ScrollableWithVerticalFade>
                        <div className="space-y-1">
                          {sortedTrending.slice(0, mobileTrendingLimit).map((article) => (
                            <button
                              key={article.id}
                              type="button"
                              className="group w-full rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                              onClick={() => navigate(`/article/${article.id}`)}
                            >
                              <p className="text-[13px] font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">{article.title}</p>
                              <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                                <span className="truncate max-w-[100px]">{article.author.nickname || article.author.username}</span>
                                <span className="text-border shrink-0">•</span>
                                <span className="shrink-0">{article.views?.toLocaleString?.() ?? 0} {t('home.trending.views')}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </ScrollableWithVerticalFade>
                    ) : (
                      <div className="space-y-1">
                        {sortedTrending.slice(0, mobileTrendingLimit).map((article) => (
                          <button
                            key={article.id}
                            type="button"
                            className="group w-full rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                            onClick={() => navigate(`/article/${article.id}`)}
                          >
                            <p className="text-[13px] font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">{article.title}</p>
                            <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                              <span className="truncate max-w-[100px]">{article.author.nickname || article.author.username}</span>
                              <span className="text-border shrink-0">•</span>
                              <span className="shrink-0">{article.views?.toLocaleString?.() ?? 0} {t('home.trending.views')}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Топ авторов - Mobile */}
                {(topAuthors.length > 0 || sidebarLoadingTrending || sidebarLoadingTrendingAuthors) && (
                  <div className="snap-start shrink-0 w-[280px] h-full rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm flex flex-col min-h-0">
                    <div className="p-4 flex flex-col flex-1 min-h-0">
                      <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50 shrink-0">
                        <span className="text-sm font-semibold text-foreground truncate">{t('trending.topAuthors.title')}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs px-2 text-muted-foreground hover:text-primary shrink-0"
                          onClick={() => navigate('/trending')}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                      {sidebarLoadingTrending || sidebarLoadingTrendingAuthors ? (
                        <div className="flex-1 min-h-0 overflow-y-auto space-y-2">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="flex items-center gap-3 rounded-[var(--radius-md)] px-2 py-2">
                              <Skeleton className="h-8 w-8 rounded-[var(--radius-sm)] shrink-0" />
                              <div className="flex-1 min-w-0 space-y-1">
                                <Skeleton className="h-3 w-16" />
                                <Skeleton className="h-2.5 w-10" />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : topAuthors.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-4 text-center">{t('home.trending.nothingYet')}</p>
                      ) : topAuthors.slice(0, sidebarTopAuthorsLimit).length > 2 ? (
                        <ScrollableWithVerticalFade>
                        <ul className="space-y-1" role="list">
                          {topAuthors.slice(0, sidebarTopAuthorsLimit).map(({ author, score }, idx) => {
                            const id = author?.uuid ?? author?.id
                            const initial = authorDisplay(author) === '—' ? '?' : authorDisplay(author).slice(0, 1).toUpperCase()
                            const bannerUrl = getAuthorBanner(author)
                            const bannerSrc = bannerUrl ? normalizeR2Url(bannerUrl) : null
                            return (
                              <li key={id ?? idx}>
                                <button
                                  type="button"
                                  className="group relative w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 border border-transparent hover:border-border/50 overflow-hidden min-h-[52px]"
                                  onClick={() => id && navigate(`/profile/${id}`)}
                                >
                                  {bannerSrc && (
                                    <span
                                      className="absolute inset-0 bg-cover bg-center opacity-20 group-hover:opacity-30 transition-opacity"
                                      style={{ backgroundImage: `url(${bannerSrc})` }}
                                      aria-hidden
                                    />
                                  )}
                                  <span className="relative z-0 flex items-center gap-3 w-full min-w-0">
                                    <Avatar className="h-8 w-8 shrink-0 ring-2 ring-background/80">
                                      <AvatarImage src={author?.avatar ?? undefined} alt="" />
                                      <AvatarFallback className="text-xs bg-surface-subtle">{initial}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                                        {authorDisplay(author)}
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        {score.toLocaleString()} {t('trending.topAuthors.points')}
                                      </p>
                                    </div>
                                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                                  </span>
                                </button>
                              </li>
                            )
                          })}
                        </ul>
                        </ScrollableWithVerticalFade>
                      ) : (
                        <ul className="space-y-1" role="list">
                          {topAuthors.slice(0, sidebarTopAuthorsLimit).map(({ author, score }, idx) => {
                            const id = author?.uuid ?? author?.id
                            const initial = authorDisplay(author) === '—' ? '?' : authorDisplay(author).slice(0, 1).toUpperCase()
                            const bannerUrl = getAuthorBanner(author)
                            const bannerSrc = bannerUrl ? normalizeR2Url(bannerUrl) : null
                            return (
                              <li key={id ?? idx}>
                                <button
                                  type="button"
                                  className="group relative w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 border border-transparent hover:border-border/50 overflow-hidden min-h-[52px]"
                                  onClick={() => id && navigate(`/profile/${id}`)}
                                >
                                  {bannerSrc && (
                                    <span
                                      className="absolute inset-0 bg-cover bg-center opacity-20 group-hover:opacity-30 transition-opacity"
                                      style={{ backgroundImage: `url(${bannerSrc})` }}
                                      aria-hidden
                                    />
                                  )}
                                  <span className="relative z-0 flex items-center gap-3 w-full min-w-0">
                                    <Avatar className="h-8 w-8 shrink-0 ring-2 ring-background/80">
                                      <AvatarImage src={author?.avatar ?? undefined} alt="" />
                                      <AvatarFallback className="text-xs bg-surface-subtle">{initial}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                                        {authorDisplay(author)}
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        {score.toLocaleString()} {t('trending.topAuthors.points')}
                                      </p>
                                    </div>
                                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                                  </span>
                                </button>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                )}

                {/* Коллекции — карточка в скролле (мобильная) */}
                <div className="snap-start shrink-0 w-[280px] h-full rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm flex flex-col min-h-0">
                  <div className="p-4 flex flex-col flex-1 min-h-0">
                    <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50 shrink-0">
                      <span className="text-sm font-semibold text-foreground truncate">{t('home.collectionsPanel.title')}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs px-2 text-muted-foreground hover:text-primary shrink-0"
                        onClick={() => navigate('/collections')}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                    {sidebarCollectionsLoading ? (
                      <div className="flex-1 min-h-0 overflow-y-auto space-y-2">
                        {[1, 2, 3].map((i) => (
                          <div key={i} className="flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2">
                            <Skeleton className="h-4 w-4 shrink-0" />
                            <div className="flex-1 space-y-1">
                              <Skeleton className="h-3 w-24" />
                              <Skeleton className="h-2.5 w-12" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : !sidebarCollections?.data?.length ? (
                      <div className="flex flex-1 flex-col min-h-0">
                        <div className="flex-1 flex items-center justify-center py-2 min-h-0">
                          <p className="text-xs text-muted-foreground text-center px-1 line-clamp-2">
                            {t('home.collectionsPanel.emptyHint')}
                          </p>
                        </div>
                        <div className="mt-auto pt-3 shrink-0">
                          <Button
                            size="sm"
                            variant="default"
                            className="w-full h-9 text-xs gap-1.5 rounded-[var(--radius-md)] shadow-sm"
                            onClick={() => navigate('/collections/create')}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {t('home.collectionsPanel.create')}
                          </Button>
                        </div>
                      </div>
                    ) : sidebarCollections.data.slice(0, 4).length > 2 ? (
                      <ScrollableWithVerticalFade>
                      <ul className="space-y-1" role="list">
                        {sidebarCollections.data.slice(0, 4).map((c: Collection) => (
                          <li key={c.id}>
                            <button
                              type="button"
                              className="group w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 border border-transparent hover:border-border/50"
                              onClick={() => navigate(`/collections/${c.id}`)}
                            >
                              <FolderOpen className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-foreground truncate group-hover:text-primary">{c.title}</p>
                                <p className="text-xs text-muted-foreground truncate">{c.articlesCount ?? 0} {t('home.collectionsPanel.articlesShort')}</p>
                              </div>
                              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40 group-hover:text-primary" />
                            </button>
                          </li>
                        ))}
                      </ul>
                      </ScrollableWithVerticalFade>
                    ) : (
                      <ul className="space-y-1" role="list">
                        {sidebarCollections.data.slice(0, 4).map((c: Collection) => (
                          <li key={c.id}>
                            <button
                              type="button"
                              className="group w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 border border-transparent hover:border-border/50"
                              onClick={() => navigate(`/collections/${c.id}`)}
                            >
                              <FolderOpen className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-foreground truncate group-hover:text-primary">{c.title}</p>
                                <p className="text-xs text-muted-foreground truncate">{c.articlesCount ?? 0} {t('home.collectionsPanel.articlesShort')}</p>
                              </div>
                              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40 group-hover:text-primary" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Tags Card - Mobile */}
                <div className="snap-start shrink-0 w-[280px] h-full rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm flex flex-col min-h-0">
                  <div className="p-4 flex flex-col flex-1 min-h-0 overflow-y-auto">
                    <div className="mb-3 pb-2 border-b border-border/50 shrink-0">
                      <span className="text-sm font-semibold text-foreground">{t('home.tags.title')}</span>
                    </div>
                    <div className="flex flex-wrap gap-2 content-start">
                      {computedPopularTags.slice(0, 8).map((tag) => {
                        const isActive = selectedTags.includes(tag)
                        return (
                          <Badge
                            key={tag}
                            variant="secondary"
                            className={cn(
                              'cursor-pointer rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold transition-colors shrink-0',
                              isActive 
                                ? 'bg-primary text-primary-foreground shadow-sm' 
                                : 'bg-primary/10 text-primary hover:bg-primary/15'
                            )}
                            onClick={() => handleTagClick(tag)}
                            aria-pressed={isActive}
                          >
                            {tag}
                          </Badge>
                        )
                      })}
                    </div>
                    </div>
                  </div>
                </div>
                {/* Подсказка справа — z-20 выше вертикального fade в карточках */}
                <div
                  className={cn(
                    'absolute right-0 top-0 bottom-2 w-12 pointer-events-none scroll-fade-right transition-opacity duration-300 z-20',
                    sidebarScrollFade.right ? 'opacity-100' : 'opacity-0'
                  )}
                  aria-hidden
                />
                {/* Подсказка слева */}
                <div
                  className={cn(
                    'absolute left-0 top-0 bottom-2 w-12 pointer-events-none scroll-fade-left transition-opacity duration-300 z-20',
                    sidebarScrollFade.left ? 'opacity-100' : 'opacity-0'
                  )}
                  aria-hidden
                />
              </div>
            </div>

            {/* Десктоп версия */}
            <div className="hidden lg:block space-y-3">
              {/* Sections Navigation */}
              <div className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm">
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50">
                    <span className="text-sm font-semibold text-foreground">{t('home.sections.title')}</span>
                  </div>
                  <div className="space-y-1">
                    <button
                      type="button"
                      className={cn(
                        'group w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 border border-transparent hover:border-border/50',
                        location.pathname === '/forum' && 'bg-surface-hover border-border/50'
                      )}
                      onClick={() => navigate('/forum')}
                    >
                      <Rows className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                      <span className="text-sm font-medium text-foreground group-hover:text-primary">{t('home.sections.articles')}</span>
                    </button>
                    <button
                      type="button"
                      className={cn(
                        'group w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 border border-transparent hover:border-border/50',
                        location.pathname === '/community' && 'bg-surface-hover border-border/50'
                      )}
                      onClick={() => navigate('/community')}
                    >
                      <LayoutGrid className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                      <span className="text-sm font-medium text-foreground group-hover:text-primary">{t('home.sections.posts')}</span>
                    </button>
                    <button
                      type="button"
                      className={cn(
                        'group w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 border border-transparent hover:border-border/50',
                        location.pathname.startsWith('/community') && location.pathname !== '/community' && 'bg-surface-hover border-border/50'
                      )}
                      onClick={() => navigate('/community?tab=discussions')}
                    >
                      <MessageSquare className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                      <span className="text-sm font-medium text-foreground group-hover:text-primary">{t('home.sections.discussions')}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Trending Section */}
              <div className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm">
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50">
                    <span className="text-sm font-semibold text-foreground">{t('home.trending.title')}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs px-2 text-muted-foreground hover:text-primary shrink-0"
                      onClick={() => navigate('/trending')}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                  {sidebarLoadingTrending ? (
                    <div className="space-y-2">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <TrendingArticleSkeleton key={i} />
                      ))}
                    </div>
                  ) : sortedTrending.length === 0 ? (
                    <div className="rounded-[var(--radius-md)] border border-dashed border-border/50 bg-surface-subtle py-8 text-center">
                      <p className="text-xs text-muted-foreground">{t('home.trending.nothingYet')}</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {sortedTrending.slice(0, 5).map((article) => (
                        <button
                          key={article.id}
                          type="button"
                          className="group w-full rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                          onClick={() => navigate(`/article/${article.id}`)}
                        >
                          <p className="text-[13px] font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                            {article.title}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                            <span className="truncate max-w-[100px]">{article.author.nickname || article.author.username}</span>
                            <span className="text-border shrink-0">•</span>
                            <span className="shrink-0">
                              {article.views?.toLocaleString?.() ?? 0}
                              <span className="hidden sm:inline"> {t('home.trending.views')}</span>
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Топ авторов — сайдбар */}
              {(topAuthors.length > 0 || sidebarLoadingTrending || sidebarLoadingTrendingAuthors) && (
                <div className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm">
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50">
                      <span className="text-sm font-semibold text-foreground truncate">{t('trending.topAuthors.title')}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs px-2 text-muted-foreground hover:text-primary shrink-0"
                        onClick={() => navigate('/trending')}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                    {sidebarLoadingTrending || sidebarLoadingTrendingAuthors ? (
                      <div className="space-y-2">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <div key={i} className="flex items-center gap-3 rounded-[var(--radius-md)] px-2 py-2">
                            <Skeleton className="h-8 w-8 rounded-[var(--radius-sm)] shrink-0" />
                            <div className="flex-1 min-w-0 space-y-1">
                              <Skeleton className="h-3 w-16" />
                              <Skeleton className="h-2.5 w-10" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : topAuthors.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-4 text-center">{t('home.trending.nothingYet')}</p>
                    ) : (
                      <ul className="space-y-1" role="list">
                        {topAuthors.map(({ author, score }, idx) => {
                          const id = author?.uuid ?? author?.id
                          const initial = authorDisplay(author) === '—' ? '?' : authorDisplay(author).slice(0, 1).toUpperCase()
                          const bannerUrl = getAuthorBanner(author)
                          const bannerSrc = bannerUrl ? normalizeR2Url(bannerUrl) : null
                          return (
                            <li key={id ?? idx}>
                              <button
                                type="button"
                                className="group relative w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 border border-transparent hover:border-border/50 overflow-hidden min-h-[52px]"
                                onClick={() => id && navigate(`/profile/${id}`)}
                              >
                                {bannerSrc && (
                                  <span
                                    className="absolute inset-0 bg-cover bg-center opacity-20 group-hover:opacity-30 transition-opacity"
                                    style={{ backgroundImage: `url(${bannerSrc})` }}
                                    aria-hidden
                                  />
                                )}
                                <span className="relative z-0 flex items-center gap-3 w-full min-w-0">
                                  <Avatar className="h-8 w-8 shrink-0 ring-2 ring-background/80">
                                    <AvatarImage src={author?.avatar ?? undefined} alt="" />
                                    <AvatarFallback className="text-xs bg-surface-subtle">{initial}</AvatarFallback>
                                  </Avatar>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                                      {authorDisplay(author)}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      {score.toLocaleString()} {t('trending.topAuthors.points')}
                                    </p>
                                  </div>
                                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                                </span>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {/* Collections Section */}
              <div className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm">
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border/50">
                    <span className="text-sm font-semibold text-foreground truncate">{t('home.collectionsPanel.title')}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs px-2 text-muted-foreground hover:text-primary shrink-0"
                      onClick={() => navigate('/collections')}
                      aria-label={t('home.collectionsPanel.title')}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                  {!sidebarCollections?.data?.length ? (
                    <div className="py-3">
                      <Button
                        size="sm"
                        variant="default"
                        className="w-full h-8 text-xs gap-1.5 rounded-[var(--radius-md)] shadow-sm"
                        onClick={() => navigate('/collections/create')}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {t('home.collectionsPanel.create')}
                      </Button>
                    </div>
                  ) : (
                    <ul className="space-y-1" role="list">
                      {sidebarCollections.data.slice(0, 4).map((c: Collection) => (
                        <li key={c.id}>
                          <button
                            type="button"
                            className="group w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 border border-transparent hover:border-border/50"
                            onClick={() => navigate(`/collections/${c.id}`)}
                          >
                            <FolderOpen className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-foreground truncate group-hover:text-primary">{c.title}</p>
                              <p className="text-xs text-muted-foreground truncate">{c.articlesCount ?? 0} {t('home.collectionsPanel.articlesShort')}</p>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40 group-hover:text-primary" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Popular Tags Section */}
              <div className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle overflow-hidden shadow-sm">
                <div className="p-4">
                  <div className="mb-3 pb-2 border-b border-border/50">
                    <span className="text-sm font-semibold text-foreground">{t('home.tags.title')}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {computedPopularTags.map((tag) => {
                      const isActive = selectedTags.includes(tag)
                      return (
                        <Badge
                          key={tag}
                          variant="secondary"
                          className={cn(
                            'cursor-pointer rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold transition-colors',
                            isActive 
                              ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90' 
                              : 'bg-primary/10 text-primary hover:bg-primary/15'
                          )}
                          onClick={() => handleTagClick(tag)}
                          aria-pressed={isActive}
                        >
                          {tag}
                        </Badge>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </section>
      </main>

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

      {/* Кнопка возврата в начало */}
      <button
        onClick={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        className={cn(
          'fixed left-4 sm:left-6 z-[60] touch-capture-bar',
          'h-11 w-11 sm:h-12 sm:w-12',
          'rounded-[var(--radius-lg)]',
          'flex items-center justify-center',
          'bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60',
          'border border-border/50',
          'shadow-md hover:shadow-lg hover:border-primary/30',
          'active:scale-95 transition-all duration-300',
          'lg:bottom-6',
          'bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.75rem)] sm:bottom-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)]',
          showScrollToTop
            ? 'opacity-100 pointer-events-auto translate-y-0'
            : 'opacity-0 pointer-events-none translate-y-2'
        )}
        aria-label={t('common.scrollToTop') || 'Вернуться в начало'}
        aria-hidden={!showScrollToTop}
        tabIndex={showScrollToTop ? 0 : -1}
      >
        <ArrowUp className="h-5 w-5 text-muted-foreground" />
      </button>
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

// Skeleton Components
function ArticleCardSkeleton() {
  return (
    <Card className="border border-border/60 bg-surface-subtle overflow-hidden flex flex-col">
      <Skeleton className="aspect-video w-full rounded-none shrink-0 border-b border-border/50" />
      <div className="flex flex-1 flex-col min-h-0">
        <div className="px-4 sm:px-6 pt-4 sm:pt-6 pb-0 space-y-3 sm:space-y-4">
          <div className="space-y-2 sm:space-y-3">
            <Skeleton className="h-6 sm:h-7 w-full max-w-[85%]" />
            <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
              <Skeleton className="h-3.5 w-20 sm:w-24" />
              <Skeleton className="h-3.5 w-16 sm:w-20" />
              <Skeleton className="h-3.5 w-14 sm:w-16" />
            </div>
          </div>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <div className="flex items-center gap-2 flex-wrap">
            <Skeleton className="h-6 w-16 rounded-[var(--radius-sm)]" />
            <Skeleton className="h-6 w-20 rounded-[var(--radius-sm)]" />
            <Skeleton className="h-6 w-14 rounded-[var(--radius-sm)]" />
          </div>
        </div>
        <footer className="mt-2 px-4 sm:px-6 py-3 sm:py-4 border-t border-border/50 flex items-center justify-between shrink-0">
          <Skeleton className="h-3.5 w-16 sm:w-20" />
          <Skeleton className="h-5 w-16 sm:w-20 rounded-[var(--radius-sm)]" />
        </footer>
      </div>
    </Card>
  )
}

function ArticleCardLineSkeleton() {
  return (
    <Card className="border border-border/60 bg-surface-subtle overflow-hidden flex flex-col sm:flex-row">
      {/* Mobile: колонка — превью сверху, контент снизу */}
      <div className="flex flex-col sm:hidden">
        <Skeleton className="aspect-video w-full rounded-t-[var(--radius-md)] sm:rounded-none shrink-0 border-b border-border/50" />
        <div className="flex-1 min-w-0 p-3 sm:p-4 space-y-2">
          <Skeleton className="h-4 w-[90%] sm:h-5 sm:w-3/4" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-3 w-12" />
          </div>
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-5 w-14 rounded-[var(--radius-sm)]" />
            <Skeleton className="h-5 w-16 rounded-[var(--radius-sm)]" />
          </div>
        </div>
      </div>
      {/* Desktop: строка — превью слева, контент справа */}
      <div className="hidden sm:flex sm:items-stretch w-full">
        <div className="w-28 shrink-0 border-r border-border/50 rounded-l-lg overflow-hidden min-h-[88px]">
          <Skeleton className="w-full h-full min-h-[88px]" />
        </div>
        <div className="flex-1 min-w-0 p-3 sm:p-4 space-y-2">
          <Skeleton className="h-5 w-3/4" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-12" />
          </div>
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-5 w-14 rounded-[var(--radius-sm)]" />
            <Skeleton className="h-5 w-16 rounded-[var(--radius-sm)]" />
          </div>
        </div>
      </div>
    </Card>
  )
}

function ArticleCardSquareSkeleton() {
  return (
    <Card className="border border-border/60 bg-surface-subtle h-full flex flex-col overflow-hidden">
      <Skeleton className="aspect-video w-full rounded-none shrink-0 border-b border-border/50" />
      <div className="flex flex-1 flex-col min-h-0">
        <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-0 space-y-2 sm:space-y-3 flex-1 min-h-0">
          <div className="space-y-2">
            <Skeleton className="h-5 sm:h-6 w-full" />
            <Skeleton className="h-5 sm:h-6 w-5/6" />
            <Skeleton className="h-3.5 sm:h-4 w-full mt-1 sm:mt-2" />
            <Skeleton className="h-3.5 sm:h-4 w-4/5" />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <Skeleton className="h-5 w-14 sm:w-16 rounded-[var(--radius-sm)]" />
            <Skeleton className="h-5 w-20 rounded-[var(--radius-sm)]" />
          </div>
        </div>
        <footer className="mt-2 px-4 sm:px-5 py-3 border-t border-border/50 flex items-center justify-between shrink-0">
          <Skeleton className="h-3 w-12 sm:w-16" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-3 w-14 sm:w-16" />
            <Skeleton className="h-3 w-10 sm:w-12" />
          </div>
        </footer>
      </div>
    </Card>
  )
}

function TrendingArticleSkeleton() {
  return (
    <div className="w-full rounded-[var(--radius-md)] px-3 py-2.5">
      <div className="flex-1 space-y-1.5 min-w-0">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <div className="flex items-center gap-2 pt-0.5">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-3 rounded-full shrink-0" />
          <Skeleton className="h-3 w-12" />
        </div>
      </div>
    </div>
  )
}
