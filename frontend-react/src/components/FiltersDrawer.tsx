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
  Calendar as CalendarIcon,
  Filter,
  Globe,
  User,
  X,
  Tag,
} from 'lucide-react'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { useTranslation } from '@/hooks/useTranslation'
import { cn } from '@/lib/utils'
import { motion } from 'motion/react'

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

// Pills with theme radius and animated indicator (unified style)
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
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className={cn(
        'relative shrink-0 rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-medium min-h-[40px] transition-colors duration-200',
        'focus:outline-none focus:ring-2 focus:ring-primary/20',
        selected
          ? 'z-10 text-primary-foreground'
          : 'bg-muted/50 text-muted-foreground hover:bg-muted/70 hover:text-foreground'
      )}
    >
      {selected && (
        <motion.span
          layoutId="filter-difficulty-pill"
          className="absolute inset-0 z-0 rounded-[var(--radius-md)] bg-primary"
          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
          aria-hidden
        />
      )}
      <span className="relative z-10">{label}</span>
    </motion.button>
  )
}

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
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className={cn(
        'relative shrink-0 rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-medium min-h-[40px] transition-colors duration-200',
        'focus:outline-none focus:ring-2 focus:ring-primary/20',
        selected
          ? 'z-10 text-primary-foreground'
          : 'bg-muted/50 text-muted-foreground hover:bg-muted/70 hover:text-foreground'
      )}
    >
      {selected && (
        <motion.span
          layoutId="filter-sort-pill"
          className="absolute inset-0 z-0 rounded-[var(--radius-md)] bg-primary"
          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
          aria-hidden
        />
      )}
      <span className="relative z-10">{label}</span>
    </motion.button>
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
      setAccordionOpen(undefined)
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
    { label: t('home.filtersDrawer.newestFirstShort'), value: 'newest' as const },
    { label: t('home.filtersDrawer.oldestFirstShort'), value: 'oldest' as const },
    { label: t('home.filtersDrawer.mostPopularShort'), value: 'popular' as const },
  ]

  const [accordionOpen, setAccordionOpen] = useState<string | undefined>(undefined)

  // Helper to format date for display
  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return null
    return new Date(dateStr).toLocaleDateString()
  }

  // Helper to handle date selection
  const handleDateSelect = (date: Date | undefined, setter: (val: string) => void) => {
    if (date) {
      // Adjust to local timezone to avoid off-by-one errors when converting to string
      const offset = date.getTimezoneOffset()
      const adjustedDate = new Date(date.getTime() - (offset * 60 * 1000))
      setter(adjustedDate.toISOString().split('T')[0])
    } else {
      setter('')
    }
  }

  const content = (
    <div className="flex flex-col h-full max-h-full overflow-hidden">
      {/* Header */}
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

      {/* Content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 space-y-6 min-h-0">
          
          {/* Сложность */}
          <FilterSection title={t('home.filtersDrawer.difficulty')}>
            <div className="relative -mx-2 flex flex-wrap justify-start gap-2 overflow-x-auto px-2 pb-1 scrollbar-hide sm:mx-0 sm:px-0">
              {difficultyOptions.map((option) => (
                <DifficultyChip
                  key={option.value}
                  label={option.label}
                  selected={localDifficulty === option.value}
                  onClick={() => {
                    setLocalDifficulty(localDifficulty === option.value ? 'all' : option.value)
                  }}
                />
              ))}
            </div>
          </FilterSection>

          {/* Сортировка */}
          <FilterSection title={t('home.filtersDrawer.sortBy')}>
            <div className="relative -mx-2 flex flex-wrap justify-start gap-2 overflow-x-auto px-2 pb-1 scrollbar-hide sm:mx-0 sm:px-0">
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

          {/* Расширенные фильтры */}
          <Accordion type="single" value={accordionOpen} onValueChange={setAccordionOpen} collapsible className="space-y-3">
            
            {/* Категория и язык */}
            <AccordionItem value="category-language" className="border border-border/60 rounded-lg px-4 bg-muted/15">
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
              <AccordionContent>
                <div className="space-y-4 pt-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">{t('home.filtersDrawer.category')}</Label>
                    <Select value={localCategory} onValueChange={setLocalCategory}>
                      <SelectTrigger className="h-10 bg-background border-input">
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
                      <SelectTrigger className="h-10 bg-background border-input">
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
            <AccordionItem value="author" className="border border-border/60 rounded-lg px-4 bg-muted/15">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('home.filtersDrawer.author')}</span>
                  {localAuthor.trim() && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">1</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-1.5 pt-2">
                  <Label className="text-xs text-muted-foreground">{t('home.filtersDrawer.author')}</Label>
                  <Input
                    value={localAuthor}
                    onChange={(e) => setLocalAuthor(e.target.value)}
                    placeholder={t('home.filtersDrawer.authorPlaceholder')}
                    className="h-10"
                  />
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Дата публикации */}
            <AccordionItem value="date" className="border border-border/60 rounded-lg px-4 bg-muted/15">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('home.filtersDrawer.publishedDate')}</span>
                  {(localPublishedFrom || localPublishedTo) && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">1</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">{t('home.filtersDrawer.from')}</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full h-10 justify-start text-left font-normal px-3",
                            !localPublishedFrom && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {localPublishedFrom ? formatDateDisplay(localPublishedFrom) : <span>Pick a date</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={localPublishedFrom ? new Date(localPublishedFrom) : undefined}
                          onSelect={(date) => handleDateSelect(date, setLocalPublishedFrom)}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">{t('home.filtersDrawer.to')}</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full h-10 justify-start text-left font-normal px-3",
                            !localPublishedTo && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {localPublishedTo ? formatDateDisplay(localPublishedTo) : <span>Pick a date</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={localPublishedTo ? new Date(localPublishedTo) : undefined}
                          onSelect={(date) => handleDateSelect(date, setLocalPublishedTo)}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Метрики */}
            <AccordionItem value="metrics" className="border border-border/60 rounded-lg px-4 bg-muted/15">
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
              <AccordionContent>
                <div className="space-y-4 pt-2">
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
            <AccordionItem value="tags" className="border border-border/60 rounded-lg px-4 bg-muted/15">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('home.filtersDrawer.tags')}</span>
                  {localTags.length > 0 && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">{localTags.length}</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4 pt-2">
                  {/* Ввод тега */}
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">{t('home.filtersDrawer.tags')}</Label>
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
                  </div>

                  {/* Выбранные теги */}
                  {localTags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {localTags.map((tag) => (
                        <Badge
                          key={tag}
                          variant="secondary"
                          className="cursor-pointer rounded-md text-xs px-2.5 py-0.5 font-semibold bg-primary/10 text-primary hover:bg-primary/15 pr-1.5 gap-1 transition-colors"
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
                      <div className="flex flex-wrap gap-2">
                        {allTags.slice(0, 12).map((tag) => {
                          const isSelected = localTags.includes(tag)
                          return (
                            <Badge
                              key={tag}
                              variant="secondary"
                              className={cn(
                                'cursor-pointer rounded-md text-xs px-2.5 py-0.5 font-semibold transition-colors',
                                isSelected
                                  ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90'
                                  : 'bg-primary/10 text-primary hover:bg-primary/15'
                              )}
                              onClick={() =>
                                setLocalTags((prev) =>
                                  prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                                )
                              }
                            >
                              {tag}
                            </Badge>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
      </div>

      {/* Footer */}
      <div className="flex gap-2 px-6 py-4 border-t shrink-0">
        <Button 
          variant="ghost" 
          className="flex-1" 
          onClick={handleClearAll}
          disabled={activeFiltersCount === 0}
        >
          {t('home.filtersDrawer.resetFilters')}
        </Button>
        <Button 
          className="flex-1" 
          onClick={handleApply}
        >
          {t('home.filtersDrawer.applyFilters')}
        </Button>
      </div>
    </div>
  )

  // Render as Sheet with appropriate side based on device
  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={handleClose}>
        <SheetContent side="bottom" className="h-[92vh] flex flex-col p-0 gap-0" hideCloseButton>
          {content}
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
        {content}
      </SheetContent>
    </Sheet>
  )
}

export default FiltersDrawer
