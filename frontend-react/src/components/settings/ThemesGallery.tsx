import { useMemo, useState, useCallback, startTransition, useRef, useEffect } from 'react'
import { MagnifyingGlass, X, Funnel, Star, Sparkle, Palette, ArrowCounterClockwise, Shuffle, CaretDown, Sliders, User, Trash } from '@phosphor-icons/react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Drawer } from '@/components/ui/drawer'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CompactThemeCard, type ThemeData } from './CompactThemeCard'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import type { TypographyScale, ContrastMode, DepthStyle, MotionPreference } from '@/types/theme'

export type ThemeGroup = 
  | 'basic' | 'games' | 'anime' | 'horror' | 'cyberpunk' 
  | 'programming' | 'extraordinary' | 'nature' | 'corporate' 
  | 'retro' | 'creative' | 'professional' | 'minimalist' 
  | 'vibrant' | 'aesthetic' | 'custom'

interface ThemeFilters {
  typography: TypographyScale | null
  contrast: ContrastMode | null
  depth: DepthStyle | null
  motion: MotionPreference | null
}

export interface ThemesGalleryProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  themes: ThemeData[]
  themeGroups: Record<ThemeGroup, ThemeData[]>
  activeThemeId: string | null
  onApplyTheme: (theme: ThemeData) => void
  resolvedTheme: 'light' | 'dark'
  isMobile?: boolean
  favoriteThemeIds?: Set<string>
  onToggleFavorite?: (themeId: string) => void
  customThemes?: ThemeData[]
  onDeleteCustomTheme?: (themeId: string) => void
}

const GROUP_ORDER: ThemeGroup[] = [
  'basic', 'games', 'anime', 'horror', 'cyberpunk',
  'programming', 'extraordinary', 'nature', 'corporate',
  'retro', 'creative', 'professional', 'minimalist',
  'vibrant', 'aesthetic', 'custom',
]

// Section header component for consistent styling
function SectionHeader({ 
  icon: Icon, 
  title, 
  count,
}: { 
  icon: React.ComponentType<{ className?: string }>
  title: string
  count?: number
}) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-muted/30">
        <Icon className="h-4 w-4 text-foreground/70" />
      </div>
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
        {count !== undefined && (
          <span className="text-xs text-muted-foreground bg-muted/30 px-2 py-0.5 rounded-full">
            {count}
          </span>
        )}
      </div>
      <div className="flex-1 h-px bg-border/50 ml-2" />
    </div>
  )
}

// Filter option definitions with translation keys
const getTypographyFilterOptions = (t: (key: string) => string): { value: TypographyScale; label: string }[] => [
  { value: 'compact', label: t('settings.appearance.typographyScales.compact.label') || 'Compact' },
  { value: 'default', label: t('settings.appearance.typographyScales.default.label') || 'Default' },
  { value: 'comfortable', label: t('settings.appearance.typographyScales.comfortable.label') || 'Comfortable' },
]

const getContrastFilterOptions = (t: (key: string) => string): { value: ContrastMode; label: string }[] => [
  { value: 'standard', label: t('settings.appearance.contrast.standard') || 'Standard' },
  { value: 'bold', label: t('settings.appearance.contrast.bold') || 'Bold' },
]

const getDepthFilterOptions = (t: (key: string) => string): { value: DepthStyle; label: string }[] => [
  { value: 'flat', label: t('settings.appearance.depthOptions.flat') || 'Flat' },
  { value: 'soft', label: t('settings.appearance.depthOptions.soft') || 'Soft' },
  { value: 'elevated', label: t('settings.appearance.depthOptions.elevated') || 'Elevated' },
]

const getMotionFilterOptions = (t: (key: string) => string): { value: MotionPreference; label: string }[] => [
  { value: 'default', label: t('settings.appearance.motion.animated') || 'Animated' },
  { value: 'reduced', label: t('settings.appearance.motion.reduced') || 'Reduced' },
]

export function ThemesGallery({
  open,
  onOpenChange,
  themes,
  themeGroups,
  activeThemeId,
  onApplyTheme,
  resolvedTheme,
  isMobile = false,
  favoriteThemeIds = new Set(),
  onToggleFavorite,
  customThemes = [],
  onDeleteCustomTheme,
}: ThemesGalleryProps) {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedGroup, setSelectedGroup] = useState<ThemeGroup | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<ThemeFilters>({
    typography: null,
    contrast: null,
    depth: null,
    motion: null,
  })
  const categoryScrollRef = useRef<HTMLDivElement>(null)
  const [showLeftIndicator, setShowLeftIndicator] = useState(false)
  const [showRightIndicator, setShowRightIndicator] = useState(true)

  // --- Deferred content: drawer opens instantly with skeletons, cards render after animation ---
  const [isContentReady, setIsContentReady] = useState(false)

  useEffect(() => {
    if (open) {
      // Wait two rAFs: one for the drawer to start animating, one for first paint
      const raf1 = requestAnimationFrame(() => {
        const raf2 = requestAnimationFrame(() => {
          setIsContentReady(true)
        })
        // cleanup inner rAF if unmounted between frames
        cleanupRef.current = () => cancelAnimationFrame(raf2)
      })
      return () => {
        cancelAnimationFrame(raf1)
        cleanupRef.current?.()
      }
    } else {
      setIsContentReady(false)
    }
  }, [open])
  const cleanupRef = useRef<(() => void) | null>(null)

  // --- Progressive rendering: only render BATCH_SIZE cards initially, load more on scroll ---
  const BATCH_SIZE = 20
  const [renderCount, setRenderCount] = useState(BATCH_SIZE)
  const loadMoreRef = useRef<HTMLDivElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  // --- Shared info tooltip: 1 lightweight div replaces 238 Radix Popovers ---
  const [infoTooltip, setInfoTooltip] = useState<{
    description: string
    x: number
    y: number
  } | null>(null)
  const [maxTooltipRight, setMaxTooltipRight] = useState(300)
  useEffect(() => {
    setMaxTooltipRight(typeof window !== 'undefined' ? window.innerWidth - 216 : 300)
  }, [])

  // Update scroll indicators
  const updateScrollIndicators = useCallback(() => {
    const element = categoryScrollRef.current
    if (!element) return
    
    const { scrollLeft, scrollWidth, clientWidth } = element
    setShowLeftIndicator(scrollLeft > 0)
    setShowRightIndicator(scrollLeft < scrollWidth - clientWidth - 1)
  }, [])

  // Get available groups (non-empty)
  const availableGroups = useMemo(() => {
    return GROUP_ORDER.filter((group) => 
      themeGroups[group] && themeGroups[group].length > 0
    )
  }, [themeGroups])

  useEffect(() => {
    const element = categoryScrollRef.current
    if (!element) return

    updateScrollIndicators()
    element.addEventListener('scroll', updateScrollIndicators)
    const resizeObserver = new ResizeObserver(updateScrollIndicators)
    resizeObserver.observe(element)

    return () => {
      element.removeEventListener('scroll', updateScrollIndicators)
      resizeObserver.disconnect()
    }
  }, [updateScrollIndicators, availableGroups])

  // --- Progressive rendering effects ---
  // Reset render count when filters/search/group changes (new result set)
  useEffect(() => {
    setRenderCount(BATCH_SIZE)
  }, [searchQuery, selectedGroup, filters])

  // IntersectionObserver: load more cards as user scrolls near the sentinel.
  // Root must be the scrollable container — viewport-based observer won't fire
  // inside an overflow-y-auto drawer. Also depends on `isContentReady` because
  // the sentinel is conditionally rendered and only appears in DOM after content
  // is ready; without this dep the effect would early-return on null ref and
  // never re-run.
  useEffect(() => {
    const sentinel = loadMoreRef.current
    const root = scrollContainerRef.current
    if (!sentinel || !root) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRenderCount((prev) => prev + BATCH_SIZE)
        }
      },
      { root, rootMargin: '400px' }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [renderCount, BATCH_SIZE, isContentReady])

  // --- Shared tooltip handler ---
  const showThemeInfo = useCallback(
    (theme: ThemeData, e: React.MouseEvent<HTMLButtonElement>) => {
      const rect = e.currentTarget.getBoundingClientRect()
      setInfoTooltip((prev) =>
        prev && prev.description === (theme.description || '') ? null : {
          description: theme.description || t('settings.appearance.noDescription') || 'No description',
          x: rect.left + rect.width / 2,
          y: rect.top,
        }
      )
    },
    [t]
  )

  // Dismiss tooltip on any pointer down
  useEffect(() => {
    if (!infoTooltip) return
    const hide = () => setInfoTooltip(null)
    // Defer listener so the current click doesn't immediately dismiss
    const raf = requestAnimationFrame(() => {
      document.addEventListener('pointerdown', hide, { once: true })
    })
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('pointerdown', hide)
    }
  }, [infoTooltip])

  // Count active filters
  const activeFiltersCount = useMemo(() => {
    return [filters.typography, filters.contrast, filters.depth, filters.motion].filter(Boolean).length
  }, [filters])

  // Clear all filters
  const clearFilters = useCallback(() => {
    setFilters({ typography: null, contrast: null, depth: null, motion: null })
  }, [])

  // Filter themes by search and advanced filters
  const filteredThemes = useMemo(() => {
    let result = themes
    
    // Filter by group
    if (selectedGroup) {
      result = themeGroups[selectedGroup] || []
    }
    
    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      result = result.filter(
        (theme) =>
          theme.name.toLowerCase().includes(query) ||
          theme.description?.toLowerCase().includes(query)
      )
    }

    // Apply advanced filters
    if (filters.typography) {
      result = result.filter((theme) => theme.typography === filters.typography)
    }
    if (filters.contrast) {
      result = result.filter((theme) => theme.contrast === filters.contrast)
    }
    if (filters.depth) {
      result = result.filter((theme) => theme.depth === filters.depth)
    }
    if (filters.motion) {
      result = result.filter((theme) => theme.motion === filters.motion)
    }
    
    return result
  }, [themes, searchQuery, selectedGroup, themeGroups, filters])

  // Get favorite themes
  const favoriteThemes = useMemo(() => {
    return themes.filter((theme) => favoriteThemeIds.has(theme.id))
  }, [themes, favoriteThemeIds])

  // Recommended themes - daily rotation algorithm (lightweight)
  const recommendedThemes = useMemo(() => {
    // Get today's date string (YYYY-MM-DD) for rotation key
    const today = new Date().toISOString().split('T')[0]
    const storageKey = `aetheris-recommended-themes-${today}`
    
    // Check if we have cached selection for today
    if (typeof window !== 'undefined') {
      try {
        const cached = sessionStorage.getItem(storageKey)
        if (cached) {
          const cachedThemeIds = JSON.parse(cached) as string[]
          const cachedThemes = cachedThemeIds
            .map(id => {
              // Find theme in all groups
              for (const themes of Object.values(themeGroups)) {
                const theme = themes.find(t => t.id === id)
                if (theme) return theme
              }
              return null
            })
            .filter((t): t is ThemeData => t !== null)
          
          // If we found all cached themes, return them
          if (cachedThemes.length === cachedThemeIds.length) {
            return cachedThemes
          }
        }
      } catch (e) {
        // If cache read fails, continue with fresh selection
      }
    }
    
    // Get all available theme groups (excluding empty ones)
    const availableGroups = Object.entries(themeGroups)
      .filter(([_, themes]) => themes && themes.length > 0)
      .map(([group, themes]) => ({ group, themes }))
    
    if (availableGroups.length === 0) return []
    
    // Algorithm: Select 6 themes with diversity
    // 1. Try to include themes from different categories
    // 2. Prioritize basic and popular categories
    // 3. Include some variety (not all from same category)
    const selected: ThemeData[] = []
    const usedThemeIds = new Set<string>()
    const usedGroups = new Set<string>()
    
    // Priority order for groups
    const priorityGroups = ['basic', 'games', 'extraordinary', 'nature', 'corporate', 'aesthetic']
    
    // Helper function to get random theme from group (excluding already selected)
    const getRandomTheme = (themes: ThemeData[], count: number = 1): ThemeData[] => {
      const available = themes.filter(t => !usedThemeIds.has(t.id))
      const shuffled = [...available].sort(() => Math.random() - 0.5)
      return shuffled.slice(0, count)
    }
    
    // First pass: take 1-2 themes from priority groups
    for (const groupName of priorityGroups) {
      const groupData = availableGroups.find(g => g.group === groupName)
      if (groupData && groupData.themes.length > 0 && selected.length < 6) {
        const themesToTake = Math.min(2, 6 - selected.length)
        const randomThemes = getRandomTheme(groupData.themes, themesToTake)
        randomThemes.forEach(theme => {
          selected.push(theme)
          usedThemeIds.add(theme.id)
        })
        if (randomThemes.length > 0) usedGroups.add(groupName)
      }
    }
    
    // Second pass: fill remaining slots with random themes from any category
    if (selected.length < 6) {
      const remainingGroups = availableGroups.filter(g => !usedGroups.has(g.group))
      const allRemainingThemes = remainingGroups.flatMap(g => g.themes)
      const randomThemes = getRandomTheme(allRemainingThemes, 6 - selected.length)
      randomThemes.forEach(theme => {
        selected.push(theme)
        usedThemeIds.add(theme.id)
      })
    }
    
    // Shuffle final selection for variety
    const finalSelection = selected.sort(() => Math.random() - 0.5).slice(0, 6)
    
    // Cache selection for today (lightweight - only stores IDs)
    if (typeof window !== 'undefined') {
      try {
        const themeIds = finalSelection.map(t => t.id)
        sessionStorage.setItem(storageKey, JSON.stringify(themeIds))
      } catch (e) {
        // If cache write fails, continue without caching
      }
    }
    
    return finalSelection
  }, [themeGroups, open]) // Recalculate when gallery opens

  // Should show sections (only when no search and no group filter)
  const showSections = !searchQuery.trim() && !selectedGroup

  // Get active theme data
  const activeTheme = useMemo(() => {
    return themes.find((theme) => theme.id === activeThemeId)
  }, [themes, activeThemeId])

  // Тема по умолчанию (id default-theme) — та же, что при первом заходе и при «Сбросить по умолчанию»
  const defaultTheme = useMemo(() => {
    return themes.find((theme) => theme.id === 'default-theme')
      || themes.find((theme) => theme.id === 'default')
      || themes.find((theme) => theme.name.toLowerCase().includes('default') || theme.name.toLowerCase().includes('по умолчанию'))
      || themeGroups.basic?.[0]
      || themes[0]
  }, [themes, themeGroups])

  // Random theme selection
  const handleRandomTheme = useCallback(() => {
    const randomIndex = Math.floor(Math.random() * themes.length)
    const randomTheme = themes[randomIndex]
    if (randomTheme) {
      startTransition(() => {
        onApplyTheme(randomTheme)
      })
    }
  }, [themes, onApplyTheme])

  // Reset to default theme
  const handleResetToDefault = useCallback(() => {
    if (defaultTheme) {
      startTransition(() => {
        onApplyTheme(defaultTheme)
      })
    }
  }, [defaultTheme, onApplyTheme])

  // Wrap theme application in startTransition for smoother UX
  const handleApplyTheme = useCallback((theme: ThemeData) => {
    startTransition(() => {
      onApplyTheme(theme)
    })
  }, [onApplyTheme])

  // Compute visible slice for progressive rendering
  const visibleThemes = useMemo(
    () => filteredThemes.slice(0, renderCount),
    [filteredThemes, renderCount]
  )
  const hasMoreThemes = renderCount < filteredThemes.length

  const renderThemeCard = useCallback(
    (theme: ThemeData) => (
      <CompactThemeCard
        key={theme.id}
        theme={theme}
        active={activeThemeId === theme.id}
        onSelect={() => handleApplyTheme(theme)}
        onApply={() => handleApplyTheme(theme)}
        resolvedTheme={resolvedTheme}
        isFavorite={favoriteThemeIds.has(theme.id)}
        onToggleFavorite={onToggleFavorite ? () => onToggleFavorite(theme.id) : undefined}
        onInfoClick={(e) => showThemeInfo(theme, e)}
        t={t}
      />
    ),
    [activeThemeId, resolvedTheme, favoriteThemeIds, onToggleFavorite, handleApplyTheme, showThemeInfo, t]
  )

  const content = (
    <div className="flex flex-col h-full">
      {/* Search bar with filters button */}
      <div className="flex gap-2 mb-3">
        <div className="relative flex-1">
          <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t('settings.appearance.searchThemes') || 'Search themes...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-10 bg-muted/30 border-muted focus:bg-background transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-muted transition-colors"
            >
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </div>
        <Button
          variant={showFilters ? 'default' : 'outline'}
          size="icon"
          className={cn(
            "h-10 w-10 shrink-0 relative",
            !showFilters && "bg-muted/30 border-muted hover:bg-surface-hover"
          )}
          onClick={() => setShowFilters(!showFilters)}
        >
          <Sliders className="h-4 w-4" />
          {activeFiltersCount > 0 && (
            <Badge 
              variant="secondary" 
              className="absolute -top-1.5 -right-1.5 h-5 w-5 p-0 flex items-center justify-center text-[10px] font-semibold"
            >
              {activeFiltersCount}
            </Badge>
          )}
        </Button>
      </div>

      {/* Advanced Filters Panel */}
      {showFilters && (
        <div className="mb-4 p-3 rounded-lg border border-border/60 bg-muted/20 space-y-3 animate-in fade-in-0 slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              {t('settings.appearance.advancedFilters') || 'Advanced Filters'}
            </span>
            {activeFiltersCount > 0 && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="h-6 text-xs px-2">
                {t('common.clearAll')}
              </Button>
            )}
          </div>
          
          {/* Typography */}
          <div className="space-y-1.5">
            <span className="text-xs text-muted-foreground">{t('settings.appearance.typography') || 'Typography'}</span>
            <div className="flex flex-wrap gap-1.5">
              {getTypographyFilterOptions(t).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilters(f => ({ ...f, typography: f.typography === opt.value ? null : opt.value }))}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-xs font-medium transition-colors',
                    filters.typography === opt.value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Contrast */}
          <div className="space-y-1.5">
            <span className="text-xs text-muted-foreground">{t('settings.appearance.contrastTitle') || 'Contrast'}</span>
            <div className="flex flex-wrap gap-1.5">
              {getContrastFilterOptions(t).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilters(f => ({ ...f, contrast: f.contrast === opt.value ? null : opt.value }))}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-xs font-medium transition-colors',
                    filters.contrast === opt.value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Depth */}
          <div className="space-y-1.5">
            <span className="text-xs text-muted-foreground">{t('settings.appearance.depthShadows') || 'Depth'}</span>
            <div className="flex flex-wrap gap-1.5">
              {getDepthFilterOptions(t).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilters(f => ({ ...f, depth: f.depth === opt.value ? null : opt.value }))}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-xs font-medium transition-colors',
                    filters.depth === opt.value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Motion */}
          <div className="space-y-1.5">
            <span className="text-xs text-muted-foreground">{t('settings.appearance.motionTitle') || 'Motion'}</span>
            <div className="flex flex-wrap gap-1.5">
              {getMotionFilterOptions(t).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilters(f => ({ ...f, motion: f.motion === opt.value ? null : opt.value }))}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-xs font-medium transition-colors',
                    filters.motion === opt.value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Category pills with scroll indicator */}
      <div className="relative -mx-2 px-2">
        <div ref={categoryScrollRef} className="flex gap-2 overflow-x-auto pb-3 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedGroup(null)}
            className={cn(
              "shrink-0 px-4 py-2 rounded-[var(--radius-md)] text-xs font-medium transition-all",
              selectedGroup === null
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
            )}
          >
            {t('common.all') || 'All'} · {themes.length}
          </button>
          {availableGroups.map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setSelectedGroup(group)}
              className={cn(
                "shrink-0 px-4 py-2 rounded-[var(--radius-md)] text-xs font-medium whitespace-nowrap transition-all",
                selectedGroup === group
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              )}
            >
              {t(`settings.appearance.themeGroups.${group}`) || group} · {themeGroups[group]?.length || 0}
            </button>
          ))}
        </div>
        {/* Scroll indicators */}
        <div className={cn("pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-background to-transparent transition-opacity duration-200", showLeftIndicator ? "opacity-100" : "opacity-0")} />
        <div className={cn("pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-background to-transparent transition-opacity duration-200", showRightIndicator ? "opacity-100" : "opacity-0")} />
      </div>

      {/* Themes content */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto overflow-x-hidden space-y-8 pb-4">
        {!isContentReady ? (
          /* Skeleton placeholders — shown while drawer animates open */
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 px-1">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="flex flex-col overflow-hidden rounded-[10px] border border-muted/60">
                <div className="h-6 bg-muted/30" />
                <div className="h-16 sm:h-20 bg-muted/20 animate-pulse" />
                <div className="h-8 bg-muted/30" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Custom Themes section */}
            {showSections && customThemes.length > 0 && (
              <section className="px-1">
                <SectionHeader 
                  icon={User} 
                  title={t('settings.appearance.themeGroups.yourThemes') || 'Your Themes'} 
                  count={customThemes.length}
                />
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 p-1 -m-1">
                  {customThemes.map((theme) => (
                    <AlertDialog key={theme.id}>
                      <CompactThemeCard
                        theme={theme}
                        active={activeThemeId === theme.id}
                        onSelect={() => handleApplyTheme(theme)}
                        onApply={() => handleApplyTheme(theme)}
                        resolvedTheme={resolvedTheme}
                        isFavorite={favoriteThemeIds.has(theme.id)}
                        onToggleFavorite={onToggleFavorite ? () => onToggleFavorite(theme.id) : undefined}
                        onDelete={onDeleteCustomTheme ? () => {
                          const trigger = document.querySelector(`[data-theme-delete="${theme.id}"]`) as HTMLButtonElement
                          trigger?.click()
                        } : undefined}
                        t={t}
                      />
                      {onDeleteCustomTheme && (
                        <>
                          <AlertDialogTrigger asChild>
                            <button
                              type="button"
                              data-theme-delete={theme.id}
                              className="hidden"
                            />
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>{t('settings.appearance.deleteThemeTitle') || 'Delete theme?'}</AlertDialogTitle>
                              <AlertDialogDescription>
                                {t('settings.appearance.deleteThemeDescription') || 'This action cannot be undone. This will permanently delete your custom theme.'} <strong>"{theme.name}"</strong>
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>{t('common.cancel') || 'Cancel'}</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => onDeleteCustomTheme(theme.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                {t('common.delete') || 'Delete'}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </>
                      )}
                    </AlertDialog>
                  ))}
                </div>
              </section>
            )}

            {/* Favorites section */}
            {showSections && favoriteThemes.length > 0 && (
              <section className="px-1">
                <SectionHeader 
                  icon={Star} 
                  title={t('settings.appearance.favorites') || 'Favorites'} 
                  count={favoriteThemes.length}
                />
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 p-1 -m-1">
                  {favoriteThemes.map(renderThemeCard)}
                </div>
              </section>
            )}

            {/* Recommended section */}
            {showSections && recommendedThemes.length > 0 && (
              <section className="px-1">
                <SectionHeader 
                  icon={Sparkle} 
                  title={t('settings.appearance.recommended') || 'Recommended'} 
                />
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 p-1 -m-1">
                  {recommendedThemes.map(renderThemeCard)}
                </div>
              </section>
            )}

            {/* All themes / Filtered results */}
            <section className="px-1">
              {showSections && (
                <SectionHeader 
                  icon={Palette} 
                  title={t('settings.appearance.allThemes') || 'All Themes'} 
                  count={themes.length}
                />
              )}
              {!showSections && filteredThemes.length > 0 && (
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-sm text-muted-foreground">
                    {filteredThemes.length} {t('settings.appearance.themesFound') || 'themes found'}
                  </span>
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 p-1 -m-1">
                {visibleThemes.map(renderThemeCard)}
              </div>
              {/* Progressive render sentinel — loads next batch when scrolled into view */}
              {hasMoreThemes && (
                <div ref={loadMoreRef} className="flex items-center justify-center py-4">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted-foreground/20 border-t-primary" />
                </div>
              )}
              {filteredThemes.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-16 h-16 rounded-full bg-muted/30 flex items-center justify-center mb-4">
                    <Funnel size={28} className="text-muted-foreground/50" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">
                    {t('settings.appearance.noThemesFound') || 'No themes found'}
                  </p>
                  <p className="text-xs text-muted-foreground/70 mb-4">
                    {t('settings.appearance.tryDifferentSearch') || 'Try a different search term'}
                  </p>
                  {searchQuery && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSearchQuery('')}
                      className="gap-2"
                    >
                      <X className="h-3.5 w-3.5" />
                      {t('common.clearSearch')}
                    </Button>
                  )}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Shared info tooltip — 1 lightweight div replaces 238 Radix Popovers */}
      {infoTooltip && (
        <div
          className="fixed z-[100] max-w-[200px] rounded-md border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95 duration-100"
          style={{
            left: Math.min(
              Math.max(8, infoTooltip.x),
              maxTooltipRight
            ),
            top: Math.max(8, infoTooltip.y - 8),
            transform: 'translateX(-50%) translateY(-100%)',
          }}
        >
          {infoTooltip.description}
        </div>
      )}

      {/* Footer with current theme info and quick actions */}
      <div className="flex items-center justify-between gap-3 pt-4 border-t mt-auto shrink-0">
        {/* Current active theme info */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Palette className="h-4 w-4 text-muted-foreground shrink-0" />
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">
              {t('settings.appearance.currentTheme') || 'Current theme'}
            </p>
            <p className="text-sm font-medium truncate">
              {activeTheme?.name || t('settings.appearance.noThemeSelected') || 'None'}
            </p>
          </div>
        </div>

        {/* Quick action buttons */}
        <div className="flex gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetToDefault}
            disabled={activeThemeId === defaultTheme?.id}
            className="gap-1.5"
          >
            <ArrowCounterClockwise size={14} />
            <span className="hidden sm:inline">{t('common.reset') || 'Reset'}</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRandomTheme}
            className="gap-1.5"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t('settings.appearance.random') || 'Random'}</span>
          </Button>
        </div>
      </div>
    </div>
  )

  // Render as Drawer (vaul) on mobile, Dialog on desktop
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <Drawer.Content className="h-[96dvh] min-h-[92vh] flex flex-col p-0 gap-0" hideCloseButton showHandle>
          <Drawer.Title className="sr-only">{t('settings.appearance.themesGallery') || 'Themes Gallery'}</Drawer.Title>
          <Drawer.Description className="sr-only">{t('settings.appearance.themesGalleryDescription') || 'Browse and apply themes'}</Drawer.Description>
          <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
            <h2 className="text-lg font-semibold truncate min-w-0">{t('settings.appearance.themesGallery') || 'Themes Gallery'}</h2>
            <Drawer.Close asChild>
              <button
                type="button"
                className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-surface-hover transition-colors shrink-0"
                style={{ minWidth: 32, minHeight: 32 }}
              >
                <X className="h-4 w-4" />
              </button>
            </Drawer.Close>
          </div>
          <div className="flex-1 overflow-hidden px-5 pt-4 pb-4">
            {content}
          </div>
        </Drawer.Content>
      </Drawer>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl h-[85vh] flex flex-col p-0 gap-0 overflow-hidden" hideCloseButton>
        <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
          <h2 className="text-lg font-semibold truncate min-w-0">{t('settings.appearance.themesGallery') || 'Themes Gallery'}</h2>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-surface-hover transition-colors shrink-0"
            style={{ minWidth: 32, minHeight: 32 }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-hidden px-5 pt-4 pb-4">
          {content}
        </div>
      </DialogContent>
    </Dialog>
  )
}
