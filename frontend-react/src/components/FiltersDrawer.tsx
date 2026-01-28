/**
 * FiltersDrawer - Улучшенный компонент фильтрации статей.
 * 
 * Особенности:
 * - Группировка фильтров в collapsible секции
 * - Иконки для визуальной навигации
 * - Индикатор активных фильтров
 * - Адаптивный дизайн
 * - Чистый UX без перегруженности
 */
import { useCallback, useEffect, useState, useMemo } from 'react'
import {
  BarChart3,
  Calendar,
  Filter,
  Globe,
  Layers,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  TrendingUp,
  User,
  X,
  Check,
  Clock,
  Flame,
  ArrowUpDown,
} from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'

export type ArticleDifficulty = 'beginner' | 'intermediate' | 'advanced'
export type ArticleSortOption = 'newest' | 'oldest' | 'popular'

export interface FiltersDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedTags: string[]
  difficulty: ArticleDifficulty | 'all'
  sortOption: ArticleSortOption
  allTags: string[]
  category: string
  author: string
  language: string
  publishedFrom: string
  publishedTo: string
  minReadMinutes: number | ''
  minReactions: number | ''
  minViews: number | ''
  categoryOptions: string[]
  languageOptions: string[]
  isMobile?: boolean
  onApply: (filters: {
    tags: string[]
    difficulty: ArticleDifficulty | 'all'
    sort: ArticleSortOption
    category: string
    author: string
    language: string
    publishedFrom: string
    publishedTo: string
    minReadMinutes: number | ''
    minReactions: number | ''
    minViews: number | ''
  }) => void
  onClear: () => void
}

// Компонент чипа для выбора сложности
function DifficultyChip({
  label,
  selected,
  onClick,
}: {
  label: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200',
        'border focus:outline-none focus:ring-2 focus:ring-primary/20',
        selected
          ? 'bg-primary text-primary-foreground border-primary shadow-sm'
          : 'bg-muted/50 text-muted-foreground border-transparent hover:bg-muted hover:text-foreground'
      )}
    >
      {label}
    </button>
  )
}

// Компонент чипа для сортировки
function SortChip({
  label,
  selected,
  onClick,
}: {
  label: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200',
        'border focus:outline-none focus:ring-2 focus:ring-primary/20',
        selected
          ? 'bg-primary text-primary-foreground border-primary shadow-sm'
          : 'bg-muted/50 text-muted-foreground border-transparent hover:bg-muted hover:text-foreground'
      )}
    >
      {label}
    </button>
  )
}

// Секция с заголовком
function FilterSection({
  title,
  badge,
  children,
  className,
}: {
  title: string
  badge?: number
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </span>
        {badge !== undefined && badge > 0 && (
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-bold">
            {badge}
          </Badge>
        )}
      </div>
      {children}
    </div>
  )
}

export function FiltersDrawer({
  open,
  onOpenChange,
  selectedTags,
  difficulty,
  sortOption,
  allTags,
  category,
  author,
  language,
  publishedFrom,
  publishedTo,
  minReadMinutes,
  minReactions,
  minViews,
  categoryOptions,
  languageOptions,
  isMobile = false,
  onApply,
  onClear,
}: FiltersDrawerProps) {
  const { t } = useTranslation()
  
  // Локальное состояние
  const [localTags, setLocalTags] = useState<string[]>(selectedTags)
  const [localDifficulty, setLocalDifficulty] = useState<ArticleDifficulty | 'all'>(difficulty)
  const [localSort, setLocalSort] = useState<ArticleSortOption>(sortOption)
  const [tagInput, setTagInput] = useState('')
  const [localCategory, setLocalCategory] = useState<string>(category)
  const [localAuthor, setLocalAuthor] = useState<string>(author)
  const [localLanguage, setLocalLanguage] = useState<string>(language)
  const [localPublishedFrom, setLocalPublishedFrom] = useState<string>(publishedFrom)
  const [localPublishedTo, setLocalPublishedTo] = useState<string>(publishedTo)
  const [localMinReadMinutes, setLocalMinReadMinutes] = useState<number | ''>(minReadMinutes)
  const [localMinReactions, setLocalMinReactions] = useState<number | ''>(minReactions)
  const [localMinViews, setLocalMinViews] = useState<number | ''>(minViews)

  // Подсчёт активных фильтров
  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (localDifficulty !== 'all') count++
    if (localSort !== 'newest') count++
    if (localCategory !== 'all') count++
    if (localAuthor.trim()) count++
    if (localLanguage !== 'all') count++
    if (localPublishedFrom || localPublishedTo) count++
    if (localMinReadMinutes !== '' || localMinReactions !== '' || localMinViews !== '') count++
    if (localTags.length > 0) count++
    return count
  }, [localDifficulty, localSort, localCategory, localAuthor, localLanguage, localPublishedFrom, localPublishedTo, localMinReadMinutes, localMinReactions, localMinViews, localTags])

  const resetLocalState = useCallback(() => {
    setLocalTags(selectedTags)
    setLocalDifficulty(difficulty)
    setLocalSort(sortOption)
    setTagInput('')
    setLocalCategory(category)
    setLocalAuthor(author)
    setLocalLanguage(language)
    setLocalPublishedFrom(publishedFrom)
    setLocalPublishedTo(publishedTo)
    setLocalMinReadMinutes(minReadMinutes)
    setLocalMinReactions(minReactions)
    setLocalMinViews(minViews)
  }, [selectedTags, difficulty, sortOption, category, author, language, publishedFrom, publishedTo, minReadMinutes, minReactions, minViews])

  useEffect(() => {
    if (open) {
      resetLocalState()
    }
  }, [open, resetLocalState])

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetLocalState()
    }
    onOpenChange(nextOpen)
  }

  const handleAddTag = () => {
    const value = tagInput.trim()
    if (!value) return
    if (!localTags.includes(value)) {
      setLocalTags([...localTags, value])
    }
    setTagInput('')
  }

  const handleRemoveTag = (tag: string) => {
    setLocalTags(localTags.filter((item) => item !== tag))
  }

  const handleApply = () => {
    onApply({
      tags: localTags,
      difficulty: localDifficulty,
      sort: localSort,
      category: localCategory,
      author: localAuthor,
      language: localLanguage,
      publishedFrom: localPublishedFrom,
      publishedTo: localPublishedTo,
      minReadMinutes: localMinReadMinutes,
      minReactions: localMinReactions,
      minViews: localMinViews,
    })
    onOpenChange(false)
  }

  const handleClearAll = () => {
    setLocalTags([])
    setLocalDifficulty('all')
    setLocalSort('newest')
    setLocalCategory('all')
    setLocalAuthor('')
    setLocalLanguage('all')
    setLocalPublishedFrom('')
    setLocalPublishedTo('')
    setLocalMinReadMinutes('')
    setLocalMinReactions('')
    setLocalMinViews('')
    onClear()
    onOpenChange(false)
  }

  const difficultyOptions = [
    { label: t('home.filtersDrawer.beginner'), value: 'beginner' as const },
    { label: t('home.filtersDrawer.intermediate'), value: 'intermediate' as const },
    { label: t('home.filtersDrawer.advanced'), value: 'advanced' as const },
  ]

  const sortOptions = [
    { label: t('home.filtersDrawer.newestFirst'), value: 'newest' as const },
    { label: t('home.filtersDrawer.oldestFirst'), value: 'oldest' as const },
    { label: t('home.filtersDrawer.mostPopular'), value: 'popular' as const },
  ]

  const content = (
    <div className="flex flex-col h-full">
      {/* Content */}
      <div className="flex-1 overflow-y-auto space-y-6 pb-4">
          
          {/* Сложность - всегда видна */}
          <FilterSection title={t('home.filtersDrawer.difficulty')}>
            <div className="flex flex-wrap gap-2">
              {difficultyOptions.map((option) => (
                <DifficultyChip
                  key={option.value}
                  label={option.label}
                  selected={localDifficulty === option.value}
                  onClick={() => {
                    // Toggle: если кликнули на выбранную - сбрасываем в 'all'
                    setLocalDifficulty(localDifficulty === option.value ? 'all' : option.value)
                  }}
                />
              ))}
            </div>
          </FilterSection>

          {/* Сортировка - всегда видна */}
          <FilterSection title={t('home.filtersDrawer.sortBy')}>
            <div className="flex flex-wrap gap-2">
              {sortOptions.map((option) => (
                <SortChip
                  key={option.value}
                  label={option.label}
                  selected={localSort === option.value}
                  onClick={() => setLocalSort(option.value)}
                />
              ))}
            </div>
          </FilterSection>

          {/* Расширенные фильтры в аккордеоне */}
          <Accordion type="multiple" className="space-y-2">
            
            {/* Категория и язык */}
            <AccordionItem value="category-language" className="border rounded-xl px-4 overflow-visible isolate">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('home.filtersDrawer.category')} & {t('home.filtersDrawer.language')}</span>
                  {(localCategory !== 'all' || localLanguage !== 'all') && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                      {(localCategory !== 'all' ? 1 : 0) + (localLanguage !== 'all' ? 1 : 0)}
                    </Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-3 pb-4 overflow-visible">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">{t('home.filtersDrawer.category')}</Label>
                    <Select value={localCategory} onValueChange={setLocalCategory}>
                      <SelectTrigger className="h-10">
                        <SelectValue placeholder={t('home.filtersDrawer.category')} />
                      </SelectTrigger>
                      <SelectContent>
                        {categoryOptions.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option === 'all' ? t('home.filtersDrawer.allCategories') : option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">{t('home.filtersDrawer.language')}</Label>
                    <Select value={localLanguage} onValueChange={setLocalLanguage}>
                      <SelectTrigger className="h-10">
                        <SelectValue placeholder={t('home.filtersDrawer.language')} />
                      </SelectTrigger>
                      <SelectContent>
                        {languageOptions.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option === 'all' ? t('home.filtersDrawer.allLanguages') : option.toUpperCase()}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Автор */}
            <AccordionItem value="author" className="border rounded-xl px-4 overflow-visible isolate">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('home.filtersDrawer.author')}</span>
                  {localAuthor.trim() && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">1</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-3 pb-4 overflow-visible">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={localAuthor}
                    onChange={(e) => setLocalAuthor(e.target.value)}
                    placeholder={t('home.filtersDrawer.authorPlaceholder')}
                    className="h-10 pl-10"
                  />
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Дата публикации */}
            <AccordionItem value="date" className="border rounded-xl px-4 overflow-visible isolate">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('home.filtersDrawer.publishedDate')}</span>
                  {(localPublishedFrom || localPublishedTo) && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">1</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-3 pb-4 overflow-visible">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">{t('home.filtersDrawer.from')}</Label>
                    <Input
                      type="date"
                      value={localPublishedFrom}
                      onChange={(e) => setLocalPublishedFrom(e.target.value)}
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">{t('home.filtersDrawer.to')}</Label>
                    <Input
                      type="date"
                      value={localPublishedTo}
                      onChange={(e) => setLocalPublishedTo(e.target.value)}
                      className="h-10"
                    />
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Метрики */}
            <AccordionItem value="metrics" className="border rounded-xl px-4 overflow-visible isolate">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('home.filtersDrawer.metrics')}</span>
                  {(localMinReadMinutes !== '' || localMinReactions !== '' || localMinViews !== '') && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                      {[localMinReadMinutes, localMinReactions, localMinViews].filter(v => v !== '').length}
                    </Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-3 pb-4 overflow-visible">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">{t('home.filtersDrawer.minReadMinutes')}</Label>
                    <Input
                      type="number"
                      min={0}
                      value={localMinReadMinutes === '' ? '' : localMinReadMinutes}
                      onChange={(e) => {
                        const val = e.target.value
                        if (val === '') {
                          setLocalMinReadMinutes('')
                        } else {
                          const parsed = Number(val)
                          setLocalMinReadMinutes(Number.isNaN(parsed) ? '' : parsed)
                        }
                      }}
                      placeholder="5"
                      className="h-10 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">{t('home.filtersDrawer.minReactions')}</Label>
                    <Input
                      type="number"
                      min={0}
                      value={localMinReactions === '' ? '' : localMinReactions}
                      onChange={(e) => {
                        const val = e.target.value
                        if (val === '') {
                          setLocalMinReactions('')
                        } else {
                          const parsed = Number(val)
                          setLocalMinReactions(Number.isNaN(parsed) ? '' : parsed)
                        }
                      }}
                      placeholder="10"
                      className="h-10 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">{t('home.filtersDrawer.minViews')}</Label>
                    <Input
                      type="number"
                      min={0}
                      value={localMinViews === '' ? '' : localMinViews}
                      onChange={(e) => {
                        const val = e.target.value
                        if (val === '') {
                          setLocalMinViews('')
                        } else {
                          const parsed = Number(val)
                          setLocalMinViews(Number.isNaN(parsed) ? '' : parsed)
                        }
                      }}
                      placeholder="100"
                      className="h-10 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Теги */}
            <AccordionItem value="tags" className="border rounded-xl px-4 overflow-visible isolate">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('home.filtersDrawer.tags')}</span>
                  {localTags.length > 0 && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">{localTags.length}</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-3 pb-4 overflow-visible">
                <div className="space-y-4">
                  {/* Ввод тега */}
                  <div className="flex gap-2">
                    <Input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleAddTag()
                        }
                      }}
                      placeholder={t('home.filtersDrawer.addCustomTag')}
                      className="h-10 flex-1"
                    />
                    <Button variant="outline" onClick={handleAddTag} className="h-10 px-4">
                      {t('home.filtersDrawer.add')}
                    </Button>
                  </div>

                  {/* Выбранные теги */}
                  {localTags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {localTags.map((tag) => (
                        <Badge
                          key={tag}
                          variant="default"
                          className="cursor-pointer pr-1.5 gap-1"
                          onClick={() => handleRemoveTag(tag)}
                        >
                          {tag}
                          <X className="w-3 h-3" />
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Быстрый выбор */}
                  {allTags.length > 0 && (
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">{t('home.filtersDrawer.quickPick')}</Label>
                      <div className="flex flex-wrap gap-1.5">
                        {allTags.slice(0, 12).map((tag) => (
                          <Badge
                            key={tag}
                            variant={localTags.includes(tag) ? 'default' : 'outline'}
                            className="cursor-pointer text-xs"
                            onClick={() =>
                              setLocalTags((prev) =>
                                prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                              )
                            }
                          >
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
      </div>

      {/* Footer */}
      <div className="flex items-center gap-3 pt-4 border-t mt-auto shrink-0">
        <Button 
          variant="outline" 
          className="flex-1 h-11 gap-2" 
          onClick={handleClearAll}
          disabled={activeFiltersCount === 0}
        >
          <RotateCcw className="w-4 h-4" />
          {t('home.filtersDrawer.resetFilters')}
        </Button>
        <Button 
          className="flex-1 h-11 gap-2" 
          onClick={handleApply}
        >
          <Check className="w-4 h-4" />
          {t('home.filtersDrawer.applyFilters')}
          {activeFiltersCount > 0 && (
            <Badge variant="secondary" className="ml-1 h-5 px-1.5 bg-primary-foreground/20 text-primary-foreground">
              {activeFiltersCount}
            </Badge>
          )}
        </Button>
      </div>
    </div>
  )

  // Render as Sheet with appropriate side based on device
  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={handleClose}>
        <SheetContent side="bottom" className="h-[92vh] flex flex-col p-0 gap-0" hideCloseButton>
          <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <Filter className="w-5 h-5 text-muted-foreground shrink-0" />
              <h2 className="text-lg font-semibold truncate">
                {t('home.filtersDrawer.filters')} {activeFiltersCount > 0 && `(${activeFiltersCount})`}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleClose(false)}
              className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-muted/60 transition-colors shrink-0"
              style={{ minWidth: 32, minHeight: 32 }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 overflow-hidden px-5 pt-4 pb-4">
            {content}
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent 
        side="right" 
        className="w-full sm:max-w-md flex flex-col p-0 gap-0"
        hideCloseButton
      >
        <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Filter className="w-5 h-5 text-muted-foreground shrink-0" />
            <h2 className="text-lg font-semibold truncate">
              {t('home.filtersDrawer.filters')} {activeFiltersCount > 0 && `(${activeFiltersCount})`}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => handleClose(false)}
            className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-muted/60 transition-colors shrink-0"
            style={{ minWidth: 32, minHeight: 32 }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-hidden px-5 pt-4 pb-4">
          {content}
        </div>
      </SheetContent>
    </Sheet>
  )
}

export default FiltersDrawer
