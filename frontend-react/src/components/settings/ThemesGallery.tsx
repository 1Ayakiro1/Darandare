import { useMemo, useState, useCallback } from 'react'
import { Search, X, Filter, Star, Sparkles, Palette, RotateCcw, Shuffle } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { CompactThemeCard, type ThemeData } from './CompactThemeCard'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'

export type ThemeGroup = 
  | 'basic' | 'games' | 'anime' | 'horror' | 'cyberpunk' 
  | 'programming' | 'extraordinary' | 'nature' | 'corporate' 
  | 'retro' | 'creative' | 'professional' | 'minimalist' 
  | 'vibrant' | 'aesthetic' | 'custom'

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
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-muted/50">
        <Icon className="h-4 w-4 text-foreground/70" />
      </div>
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
        {count !== undefined && (
          <span className="text-xs text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-full">
            {count}
          </span>
        )}
      </div>
      <div className="flex-1 h-px bg-border/50 ml-2" />
    </div>
  )
}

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
}: ThemesGalleryProps) {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedGroup, setSelectedGroup] = useState<ThemeGroup | null>(null)
  // Preview theme state removed - themes are applied directly on click

  // Filter themes by search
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
    
    return result
  }, [themes, searchQuery, selectedGroup, themeGroups])

  // Get available groups (non-empty)
  const availableGroups = useMemo(() => {
    return GROUP_ORDER.filter((group) => 
      themeGroups[group] && themeGroups[group].length > 0
    )
  }, [themeGroups])

  // Get favorite themes
  const favoriteThemes = useMemo(() => {
    return themes.filter((theme) => favoriteThemeIds.has(theme.id))
  }, [themes, favoriteThemeIds])

  // Recommended themes (first 6 from basic + games)
  const recommendedThemes = useMemo(() => {
    const basic = themeGroups.basic?.slice(0, 4) || []
    const games = themeGroups.games?.slice(0, 2) || []
    return [...basic, ...games]
  }, [themeGroups])

  // Should show sections (only when no search and no group filter)
  const showSections = !searchQuery.trim() && !selectedGroup

  // Get active theme data
  const activeTheme = useMemo(() => {
    return themes.find((theme) => theme.id === activeThemeId)
  }, [themes, activeThemeId])

  // Default theme - find by id 'default' or name containing 'default'/'по умолчанию'
  const defaultTheme = useMemo(() => {
    return themes.find((theme) => theme.id === 'default') 
      || themes.find((theme) => theme.name.toLowerCase().includes('default') || theme.name.toLowerCase().includes('по умолчанию'))
      || themeGroups.basic?.[0] 
      || themes[0]
  }, [themes, themeGroups])

  // Random theme selection
  const handleRandomTheme = useCallback(() => {
    const randomIndex = Math.floor(Math.random() * themes.length)
    const randomTheme = themes[randomIndex]
    if (randomTheme) {
      onApplyTheme(randomTheme)
    }
  }, [themes, onApplyTheme])

  // Reset to default theme
  const handleResetToDefault = useCallback(() => {
    if (defaultTheme) {
      onApplyTheme(defaultTheme)
    }
  }, [defaultTheme, onApplyTheme])

  const renderThemeCard = (theme: ThemeData) => (
    <CompactThemeCard
      key={theme.id}
      theme={theme}
      active={activeThemeId === theme.id}
      onSelect={() => onApplyTheme(theme)}
      onApply={() => onApplyTheme(theme)}
      resolvedTheme={resolvedTheme}
      isFavorite={favoriteThemeIds.has(theme.id)}
      onToggleFavorite={onToggleFavorite ? () => onToggleFavorite(theme.id) : undefined}
      t={t}
    />
  )

  const content = (
    <div className="flex flex-col h-full">
      {/* Search bar */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={t('settings.appearance.searchThemes') || 'Search themes...'}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 h-11 bg-muted/30 border-muted focus:bg-background transition-colors"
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

      {/* Category pills */}
      <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-none -mx-2 px-2">
        <button
          type="button"
          onClick={() => setSelectedGroup(null)}
          className={cn(
            "shrink-0 px-4 py-2 rounded-full text-xs font-medium transition-all",
            selectedGroup === null
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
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
              "shrink-0 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all",
              selectedGroup === group
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {t(`settings.appearance.themeGroups.${group}`) || group} · {themeGroups[group]?.length || 0}
          </button>
        ))}
      </div>

      {/* Themes content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-8 pb-4">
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
              icon={Sparkles} 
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
            {filteredThemes.map(renderThemeCard)}
          </div>
          {filteredThemes.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                <Filter className="h-7 w-7 text-muted-foreground/50" />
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
      </div>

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
            <RotateCcw className="h-3.5 w-3.5" />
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

  // Render as Sheet on mobile, Dialog on desktop
  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="h-[92vh] flex flex-col p-0">
          <SheetHeader className="px-6 pt-6 pb-4 border-b">
            <SheetTitle className="text-lg">{t('settings.appearance.themesGallery') || 'Themes Gallery'}</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-hidden px-5 pt-4 pb-4">
            {content}
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl h-[85vh] flex flex-col p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
          <DialogTitle className="text-lg">{t('settings.appearance.themesGallery') || 'Themes Gallery'}</DialogTitle>
        </DialogHeader>
        <div className="flex-1 overflow-hidden px-5 pt-4 pb-4">
          {content}
        </div>
      </DialogContent>
    </Dialog>
  )
}
