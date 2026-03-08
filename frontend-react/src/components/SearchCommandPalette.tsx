/**
 * Command palette for global search (articles, posts, discussions).
 * Opens via Cmd/Ctrl+K or header search button. Desktop: Dialog, mobile: Drawer.
 * Tabs default to current section (getSectionFromPath); fallback to articles.
 */
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useCommunityBasePath, useRealmId, useRealmsQuery } from '@/hooks/useRealm'
import { useQuery } from '@tanstack/react-query'
import { ListBullets, SquaresFour, ChatCircle } from '@phosphor-icons/react'
import { searchArticles } from '@/api/articles'
import { getPosts } from '@/api/posts'
import { getDiscussions } from '@/api/discussions'
import type { Article } from '@/types/article'
import type { Post } from '@/types/post'
import type { Discussion } from '@/types/discussion'
import { useAuthStore } from '@/stores/authStore'
import { useCommandPaletteStore } from '@/stores/commandPaletteStore'
import { useTranslation } from '@/hooks/useTranslation'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { MOBILE_BREAKPOINT } from '@/lib/constants'
import { normalizeR2Url, getR2ImageSrc } from '@/lib/r2-url-helper'
import { REALMS } from '@/lib/realms'
import { getSectionFromPath } from '@/components/app-shell/constants'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Drawer } from '@/components/ui/drawer'
import { cn } from '@/lib/utils'

export type SearchTab = 'articles' | 'posts' | 'discussions'

const SEARCH_LIMIT = 10
const STALE_TIME = 2 * 60 * 1000
const GC_TIME = 10 * 60 * 1000

const DEBOUNCE_MS = 300

function isInputLike(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable) return true
  return false
}

function getDefaultTab(pathname: string): SearchTab {
  const section = getSectionFromPath(pathname)
  if (section === 'articles' || section === 'posts' || section === 'discussions') return section
  return 'articles'
}

function getRealmNameById(
  realmId: string | null | undefined,
  realmsList: { id: string; slug: string }[] | undefined
): string | null {
  if (!realmId || !realmsList?.length) return null
  const row = realmsList.find((r) => r.id === realmId)
  const slug = row?.slug
  if (!slug) return null
  const realm = REALMS.find((r) => r.slug === slug)
  return realm?.name ?? slug
}

interface SearchSurfaceProps {
  /** Controls query reset behaviour; true in palette, always true on page mount. */
  open: boolean
  /** Called after navigation (select result / view all) in palette mode. */
  onClose?: () => void
  /** Whether to autofocus the input on mount. */
  autoFocus?: boolean
  /** Visual style: overlay (Dialog/Drawer) vs full page. */
  variant?: 'overlay' | 'page'
}

/**
 * Shared search UI + data layer used both by the command palette (Dialog/Drawer)
 * and by the dedicated mobile search page.
 */
export function SearchSurface({ open, onClose, autoFocus = true, variant = 'overlay' }: SearchSurfaceProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const realmId = useRealmId()
  const { data: realmsList } = useRealmsQuery()
  const user = useAuthStore((s) => s.user)
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)

  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [activeTab, setActiveTab] = useState<SearchTab>(() => getDefaultTab(location.pathname))
  const [searchAllRealms, setSearchAllRealms] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim().length >= 2) {
        setDebouncedQuery(query.trim())
      } else {
        setDebouncedQuery('')
      }
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    if (!open) {
      setQuery('')
      setDebouncedQuery('')
    }
  }, [open])

  useEffect(() => {
    if (open) {
      setActiveTab(getDefaultTab(location.pathname))
    }
  }, [open, location.pathname])

  const searchEnabled = debouncedQuery.length >= 2

  const { data: articlesData, isLoading: articlesLoading } = useQuery({
    queryKey: ['search-articles', debouncedQuery, user?.id, realmId ?? '', searchAllRealms],
    queryFn: () =>
      searchArticles(
        debouncedQuery,
        user?.id ? String(user.id) : undefined,
        0,
        SEARCH_LIMIT,
        {
          realmId: searchAllRealms ? undefined : (realmId ?? undefined),
          searchAllRealms,
        }
      ),
    enabled: searchEnabled && activeTab === 'articles',
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  })

  const { data: postsData, isLoading: postsLoading } = useQuery({
    queryKey: ['search-posts', debouncedQuery, user?.id],
    queryFn: () => getPosts({ search: debouncedQuery, limit: SEARCH_LIMIT, page: 1 }),
    enabled: searchEnabled && activeTab === 'posts',
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  })

  const { data: discussionsData, isLoading: discussionsLoading } = useQuery({
    queryKey: ['search-discussions', debouncedQuery, user?.id, realmId ?? '', searchAllRealms],
    queryFn: () =>
      getDiscussions({
        search: debouncedQuery,
        limit: SEARCH_LIMIT,
        page: 1,
        realmId: searchAllRealms ? undefined : (realmId ?? undefined),
        searchAllRealms,
      }),
    enabled: searchEnabled && activeTab === 'discussions',
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  })

  const isSearching =
    activeTab === 'articles' ? articlesLoading : activeTab === 'posts' ? postsLoading : discussionsLoading

  const articles = articlesData?.data ?? []
  const posts = postsData?.posts ?? []
  const discussions = discussionsData?.discussions ?? []

  const results =
    activeTab === 'articles'
      ? articles
      : activeTab === 'posts'
        ? posts
        : discussions
  const hasResults = results.length > 0
  const showTypeToSearch =
    query.trim().length > 0 && debouncedQuery.length < 2
  const showNoResults =
    searchEnabled && !isSearching && !hasResults
  const showViewAll = searchEnabled && hasResults && results.length >= SEARCH_LIMIT

  const sectionLabel =
    activeTab === 'articles'
      ? t('home.sections.articles')
      : activeTab === 'posts'
        ? t('home.sections.posts')
        : t('home.sections.discussions')

  const handleSelectArticle = useCallback(
    (articleId: string) => {
      navigate(`${communityBase}/articles/${articleId}`)
      onClose?.()
    },
    [navigate, communityBase, onClose]
  )

  const handleSelectPost = useCallback(
    (postId: string) => {
      navigate(`${communityBase}/posts/${postId}`)
      onClose?.()
    },
    [navigate, communityBase, onClose]
  )

  const handleSelectDiscussion = useCallback(
    (discussionId: string) => {
      navigate(`${communityBase}/discussions/${discussionId}`)
      onClose?.()
    },
    [navigate, communityBase, onClose]
  )

  const viewAllPath =
    activeTab === 'articles'
      ? `${communityBase}/articles?search=${encodeURIComponent(debouncedQuery)}`
      : activeTab === 'posts'
        ? `${communityBase}/posts?search=${encodeURIComponent(debouncedQuery)}`
        : `${communityBase}/discussions?search=${encodeURIComponent(debouncedQuery)}`

  const handleViewAll = useCallback(() => {
    navigate(viewAllPath)
    onClose?.()
  }, [navigate, viewAllPath, onClose])

  return (
    <Command
      label={t('home.search.placeholderPalette')}
      shouldFilter={false}
      className={cn(
        'rounded-none border-0',
        variant === 'overlay' && 'bg-transparent text-foreground shadow-none',
        variant === 'page' && 'bg-background text-foreground shadow-none'
      )}
    >
      <CommandInput
        placeholder={t('home.search.placeholderPalette')}
        value={query}
        onValueChange={setQuery}
        autoFocus={autoFocus}
        aria-label={t('home.search.placeholderPalette')}
      />
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as SearchTab)}
        className="w-full shrink-0"
      >
        <TabsList
          className="w-full justify-start gap-0 rounded-none border-b border-border bg-transparent p-0 h-auto min-h-[44px]"
          aria-label={t('home.search.results')}
        >
          <TabsTrigger
            value="articles"
            className="min-h-[44px] min-w-[44px] rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
          >
            <ListBullets size={16} className="mr-1.5 shrink-0" aria-hidden />
            {t('home.sections.articles')}
          </TabsTrigger>
          <TabsTrigger
            value="posts"
            className="min-h-[44px] min-w-[44px] rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
          >
            <SquaresFour size={16} className="mr-1.5 shrink-0" aria-hidden />
            {t('home.sections.posts')}
          </TabsTrigger>
          <TabsTrigger
            value="discussions"
            className="min-h-[44px] min-w-[44px] rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
          >
            <ChatCircle size={16} className="mr-1.5 shrink-0" aria-hidden />
            {t('home.sections.discussions')}
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-border/60 bg-surface-subtle">
        <Label htmlFor="search-all-realms" className="text-xs font-medium text-muted-foreground cursor-pointer flex-1">
          {t('home.search.searchAllRealms')}
        </Label>
        <Switch
          id="search-all-realms"
          checked={searchAllRealms}
          onCheckedChange={setSearchAllRealms}
          aria-label={t('home.search.searchAllRealms')}
        />
      </div>
      <CommandList
        className={cn(
          'flex-1 min-h-0 max-h-[min(320px,60vh)] sm:max-h-[min(400px,70vh)]',
          isMobile && 'max-h-[60dvh]'
        )}
      >
        {isSearching && (
          <div className="flex items-center justify-center py-8">
            <div
              className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"
              aria-hidden
            />
          </div>
        )}
        {!isSearching && showTypeToSearch && (
          <CommandEmpty>
            {t('home.search.typeToSearch')}
          </CommandEmpty>
        )}
        {!isSearching && showNoResults && (
          <CommandEmpty>
            {t('home.search.noResultsForSection', {
              query: debouncedQuery,
              section: sectionLabel,
            })}
          </CommandEmpty>
        )}
        {!isSearching && hasResults && activeTab === 'articles' && (
          <CommandGroup heading={t('home.search.results')}>
            {(results as Article[]).map((article) => (
              <CommandItem
                key={article.id}
                value={article.id}
                onSelect={() => handleSelectArticle(article.id)}
                className="min-h-[44px] py-3"
              >
                <div className="flex w-full items-start gap-3">
                  {(() => { const src = normalizeR2Url(article.previewImage); return src ? (
                    <img
                      src={src}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded-[var(--radius-md)] object-cover"
                    />
                  ) : null; })()}
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-semibold text-foreground line-clamp-2">
                      {article.title}
                    </p>
                    {article.excerpt && (
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {article.excerpt}
                      </p>
                    )}
                    {article.realmId && getRealmNameById(article.realmId, realmsList) && (
                      <span className="inline-block mt-1 text-[10px] font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                        {getRealmNameById(article.realmId, realmsList)}
                      </span>
                    )}
                  </div>
                </div>
              </CommandItem>
            ))}
            {showViewAll && (
              <CommandItem
                value="__view_all__"
                onSelect={handleViewAll}
                className="min-h-[44px] border-t border-border/50 py-3 text-sm font-medium text-primary"
              >
                {t('home.search.viewAllSection', {
                  query: debouncedQuery,
                  section: sectionLabel,
                })}
              </CommandItem>
            )}
          </CommandGroup>
        )}
        {!isSearching && hasResults && activeTab === 'posts' && (
          <CommandGroup heading={t('home.search.results')}>
            {(results as Post[]).map((post) => (
              <CommandItem
                key={post.id}
                value={post.id}
                onSelect={() => handleSelectPost(post.id)}
                className="min-h-[44px] py-3"
              >
                <div className="flex w-full items-start gap-3">
                  {post.image_url && (
                    <img
                      src={getR2ImageSrc(post.image_url) ?? post.image_url}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded-[var(--radius-md)] object-cover"
                      crossOrigin="anonymous"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-semibold text-foreground line-clamp-2">
                      {post.title || post.content.slice(0, 80).replace(/\n/g, ' ')}
                      {!post.title && post.content.length > 80 ? '…' : ''}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {post.blog?.name ?? post.author?.nickname ?? post.author?.username}
                    </p>
                  </div>
                </div>
              </CommandItem>
            ))}
            {showViewAll && (
              <CommandItem
                value="__view_all__"
                onSelect={handleViewAll}
                className="min-h-[44px] border-t border-border/50 py-3 text-sm font-medium text-primary"
              >
                {t('home.search.viewAllSection', {
                  query: debouncedQuery,
                  section: sectionLabel,
                })}
              </CommandItem>
            )}
          </CommandGroup>
        )}
        {!isSearching && hasResults && activeTab === 'discussions' && (
          <CommandGroup heading={t('home.search.results')}>
            {(results as Discussion[]).map((discussion) => (
              <CommandItem
                key={discussion.id}
                value={discussion.id}
                onSelect={() => handleSelectDiscussion(discussion.id)}
                className="min-h-[44px] py-3"
              >
                <div className="flex w-full items-start gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-semibold text-foreground line-clamp-2">
                      {discussion.title}
                    </p>
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      {discussion.content.slice(0, 80).replace(/\n/g, ' ')}
                      {discussion.content.length > 80 ? '…' : ''}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {discussion.author?.nickname || discussion.author?.username}
                    </p>
                    {discussion.realmId && getRealmNameById(discussion.realmId, realmsList) && (
                      <span className="inline-block mt-1 text-[10px] font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                        {getRealmNameById(discussion.realmId, realmsList)}
                      </span>
                    )}
                  </div>
                </div>
              </CommandItem>
            ))}
            {showViewAll && (
              <CommandItem
                value="__view_all__"
                onSelect={handleViewAll}
                className="min-h-[44px] border-t border-border/50 py-3 text-sm font-medium text-primary"
              >
                {t('home.search.viewAllSection', {
                  query: debouncedQuery,
                  section: sectionLabel,
                })}
              </CommandItem>
            )}
          </CommandGroup>
        )}
      </CommandList>
    </Command>
  )
}

export function SearchCommandPalette() {
  const { t } = useTranslation()
  const open = useCommandPaletteStore((s) => s.open)
  const setOpen = useCommandPaletteStore((s) => s.setOpen)
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        if (isInputLike(e.target)) return
        e.preventDefault()
        setOpen(true)
      }
    }
    document.addEventListener('keydown', down)
    return () => document.removeEventListener('keydown', down)
  }, [setOpen])

  const handleClose = useCallback(() => {
    setOpen(false)
  }, [setOpen])

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={setOpen} direction="bottom" dismissible>
        <Drawer.Content
          className="fixed inset-x-0 bottom-0 z-[110] bg-background border-t border-border/50 rounded-t-[var(--radius-lg)] max-h-modal-dynamic flex max-h-[92dvh] flex-col overflow-hidden p-0"
          showHandle
          hideCloseButton={false}
        >
          <div className="flex flex-1 flex-col min-h-0 overflow-hidden pb-[env(safe-area-inset-bottom)]">
            <SearchSurface open={open} onClose={handleClose} variant="overlay" />
          </div>
        </Drawer.Content>
      </Drawer>
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="max-w-2xl overflow-hidden p-0 gap-0 border border-border/60 rounded-[var(--radius-lg)] shadow-lg bg-surface-subtle text-foreground"
        hideCloseButton={false}
        aria-label={t('home.search.placeholderPalette')}
      >
        <div className="flex flex-col max-h-[85vh]">
          <SearchSurface open={open} onClose={handleClose} variant="overlay" />
        </div>
      </DialogContent>
    </Dialog>
  )
}
