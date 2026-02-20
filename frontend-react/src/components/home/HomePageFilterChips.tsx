/**
 * Displays active filter chips (tags, difficulty, category, etc.) and clear/reset actions.
 * Used on HomePage below the header/toolbar.
 */
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useTranslation } from '@/hooks/useTranslation'
import type { ArticleDifficulty } from '@/api/articles'

export interface HomePageFilterChipsProps {
  selectedTags: string[]
  onTagRemove: (tag: string) => void
  difficultyFilter: ArticleDifficulty | 'all'
  onDifficultyReset: () => void
  categoryFilter: string
  languageFilter: string
  authorFilter: string
  publishedFrom: string
  publishedTo: string
  minReadMinutes: number | ''
  minReactions: number | ''
  minViews: number | ''
  onClear: () => void
}

export function HomePageFilterChips({
  selectedTags,
  onTagRemove,
  difficultyFilter,
  onDifficultyReset,
  categoryFilter,
  languageFilter,
  authorFilter,
  publishedFrom,
  publishedTo,
  minReadMinutes,
  minReactions,
  minViews,
  onClear,
}: HomePageFilterChipsProps) {
  const { t } = useTranslation()
  const hasMoreFilters =
    categoryFilter !== 'all' ||
    languageFilter !== 'all' ||
    authorFilter.trim() !== '' ||
    publishedFrom !== '' ||
    publishedTo !== '' ||
    minReadMinutes !== '' ||
    minReactions !== '' ||
    minViews !== ''

  return (
    <>
      {selectedTags.length > 0 && (
        <div className="flex flex-wrap items-start gap-2">
          <span className="text-xs sm:text-sm text-muted-foreground">{t('home.filters.label')}</span>
          {selectedTags.map((tag) => (
            <Badge
              key={tag}
              variant="secondary"
              className="cursor-pointer bg-primary/10 text-primary hover:bg-primary/15 transition-colors text-xs sm:text-xs break-words overflow-wrap-anywhere"
              style={{ wordBreak: 'break-word', overflowWrap: 'anywhere', maxWidth: '100%' }}
              onClick={() => onTagRemove(tag)}
            >
              {tag} ×
            </Badge>
          ))}
          <Button variant="ghost" size="sm" onClick={onClear} className="h-7 text-xs px-2 sm:px-3">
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
          <Button variant="ghost" size="sm" onClick={onDifficultyReset} className="h-7 px-2 sm:px-3 text-xs">
            {t('home.filters.reset')}
          </Button>
        </div>
      )}
      {hasMoreFilters && (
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
          <Button variant="ghost" size="sm" onClick={onClear} className="h-7 text-xs px-2 sm:px-3">
            {t('home.filters.clearAll')}
          </Button>
        </div>
      )}
    </>
  )
}
