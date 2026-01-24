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
  Eye,
  Heart,
  BookOpen,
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
  value: _value,
  selected,
  onClick,
  icon: Icon,
  color: _color,
}: {
  label: string
  value: string
  selected: boolean
  onClick: () => void
  icon?: React.ComponentType<{ className?: string }>
  color?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium transition-all duration-200',
        'border focus:outline-none focus:ring-2 focus:ring-primary/20',
        selected
          ? 'bg-primary text-primary-foreground border-primary shadow-sm'
          : 'bg-muted/50 text-muted-foreground border-transparent hover:bg-muted hover:text-foreground'
      )}
    >
      {Icon && <Icon className="w-3.5 h-3.5" />}
      {label}
      {selected && <Check className="w-3.5 h-3.5 ml-0.5" />}
    </button>
  )
}

// Компонент карточки сортировки
function SortCard({
  label,
  description,
  selected,
  onClick,
  icon: Icon,
}: {
  label: string
  description: string
  selected: boolean
  onClick: () => void
  icon: React.ComponentType<{ className?: string }>
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200',
        'border focus:outline-none focus:ring-2 focus:ring-primary/20',
        selected
          ? 'bg-primary/5 border-primary/50 shadow-sm'
          : 'bg-transparent border-border/50 hover:bg-muted/50 hover:border-border'
      )}
    >
      <div
        className={cn(
          'flex items-center justify-center w-9 h-9 rounded-lg transition-colors',
          selected ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
        )}
      >
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 text-left">
        <p className={cn('text-sm font-medium', selected && 'text-primary')}>{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {selected && (
        <div className="flex items-center justify-center w-5 h-5 rounded-full bg-primary">
          <Check className="w-3 h-3 text-primary-foreground" />
        </div>
      )}
    </button>
  )
}

// Секция с заголовком
function FilterSection({
  icon: Icon,
  title,
  badge,
  children,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  badge?: number
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-muted-foreground" />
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

// Компонент карточки метрики с preset-кнопками
function MetricCard({
  icon: Icon,
  label,
  description,
  value,
  onChange,
  presets,
  unit,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  description: string
  value: number | ''
  onChange: (val: number | '') => void
  presets: number[]
  unit?: string
}) {
  const [isCustomMode, setIsCustomMode] = useState(false)
  const [customInput, setCustomInput] = useState('')
  const isActive = value !== ''
  const isCustomValue = value !== '' && !presets.includes(value as number)

  const handleCustomSubmit = () => {
    const parsed = Number(customInput)
    if (!Number.isNaN(parsed) && parsed >= 0) {
      onChange(parsed)
    }
    setIsCustomMode(false)
    setCustomInput('')
  }

  const handleCustomCancel = () => {
    setIsCustomMode(false)
    setCustomInput('')
  }

  return (
    <div
      className={cn(
        'rounded-xl border p-4 transition-all duration-200',
        isActive 
          ? 'bg-primary/5 border-primary/30' 
          : 'bg-transparent border-border/50 hover:border-border'
      )}
    >
      <div className="flex items-start gap-3 mb-3">
        <div
          className={cn(
            'flex items-center justify-center w-9 h-9 rounded-lg shrink-0',
            isActive ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
          )}
        >
          <Icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className={cn('text-sm font-medium', isActive && 'text-primary')}>{label}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        {isActive && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="p-1 rounded-md hover:bg-muted transition-colors"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {presets.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => {
              onChange(value === preset ? '' : preset)
              setIsCustomMode(false)
            }}
            className={cn(
              'inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all',
              'border focus:outline-none focus:ring-2 focus:ring-primary/20',
              value === preset
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-muted/50 text-muted-foreground border-transparent hover:bg-muted hover:text-foreground'
            )}
          >
            {preset}{unit && <span className="opacity-70">{unit}</span>}
            {value === preset && <Check className="w-3 h-3 ml-0.5" />}
          </button>
        ))}
        
        {isCustomMode ? (
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={0}
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleCustomSubmit()
                } else if (e.key === 'Escape') {
                  handleCustomCancel()
                }
              }}
              placeholder="0"
              autoFocus
              className="w-20 h-8 px-2.5 text-xs rounded-lg border border-primary bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={handleCustomSubmit}
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleCustomCancel}
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-muted text-muted-foreground hover:bg-muted/80 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setIsCustomMode(true)
              setCustomInput(isCustomValue ? String(value) : '')
            }}
            className={cn(
              'inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all',
              'border border-dashed focus:outline-none focus:ring-2 focus:ring-primary/20',
              isCustomValue
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-transparent text-muted-foreground border-muted-foreground/30 hover:border-muted-foreground/50 hover:text-foreground'
            )}
          >
            {isCustomValue ? (
              <>
                {value}{unit && <span className="opacity-70">{unit}</span>}
                <Check className="w-3 h-3 ml-0.5" />
              </>
            ) : (
              'Другое...'
            )}
          </button>
        )}
      </div>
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
    { label: t('home.filtersDrawer.all'), value: 'all' as const, icon: Layers },
    { label: t('home.filtersDrawer.beginner'), value: 'beginner' as const, icon: Sparkles },
    { label: t('home.filtersDrawer.intermediate'), value: 'intermediate' as const, icon: TrendingUp },
    { label: t('home.filtersDrawer.advanced'), value: 'advanced' as const, icon: Flame },
  ]

  const sortOptions = [
    { 
      label: t('home.filtersDrawer.newestFirst'), 
      value: 'newest' as const, 
      description: t('home.filtersDrawer.newestFirstDescription'),
      icon: Clock,
    },
    { 
      label: t('home.filtersDrawer.oldestFirst'), 
      value: 'oldest' as const, 
      description: t('home.filtersDrawer.oldestFirstDescription'),
      icon: Calendar,
    },
    { 
      label: t('home.filtersDrawer.mostPopular'), 
      value: 'popular' as const, 
      description: t('home.filtersDrawer.mostPopularDescription'),
      icon: Flame,
    },
  ]

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent 
        side="right" 
        className="w-full sm:max-w-md flex flex-col p-0 gap-0"
      >
        {/* Header */}
        <SheetHeader className="px-6 py-5 border-b bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10">
              <SlidersHorizontal className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <SheetTitle className="text-lg font-semibold">
                {t('home.filtersDrawer.title')}
              </SheetTitle>
              <SheetDescription className="text-sm text-muted-foreground mt-0.5">
                {activeFiltersCount === 0 
                  ? 'Нет активных фильтров'
                  : `${activeFiltersCount} ${activeFiltersCount === 1 ? 'фильтр активен' : 'фильтров активно'}`
                }
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          
          {/* Сложность - всегда видна */}
          <FilterSection icon={Layers} title={t('home.filtersDrawer.difficulty')}>
            <div className="flex flex-wrap gap-2">
              {difficultyOptions.map((option) => (
                <DifficultyChip
                  key={option.value}
                  label={option.label}
                  value={option.value}
                  selected={localDifficulty === option.value}
                  onClick={() => setLocalDifficulty(option.value)}
                  icon={option.icon}
                />
              ))}
            </div>
          </FilterSection>

          {/* Сортировка - всегда видна */}
          <FilterSection icon={ArrowUpDown} title={t('home.filtersDrawer.sortBy')}>
            <div className="space-y-2">
              {sortOptions.map((option) => (
                <SortCard
                  key={option.value}
                  label={option.label}
                  description={option.description}
                  selected={localSort === option.value}
                  onClick={() => setLocalSort(option.value)}
                  icon={option.icon}
                />
              ))}
            </div>
          </FilterSection>

          {/* Расширенные фильтры в аккордеоне */}
          <Accordion type="multiple" className="space-y-2">
            
            {/* Категория и язык */}
            <AccordionItem value="category-language" className="border rounded-xl px-4">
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
              <AccordionContent className="pb-4 space-y-4">
                <div className="space-y-2">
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
                <div className="space-y-2">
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
              </AccordionContent>
            </AccordionItem>

            {/* Автор */}
            <AccordionItem value="author" className="border rounded-xl px-4">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('home.filtersDrawer.author')}</span>
                  {localAuthor.trim() && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">1</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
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
            <AccordionItem value="date" className="border rounded-xl px-4">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('home.filtersDrawer.publishedDate')}</span>
                  {(localPublishedFrom || localPublishedTo) && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">1</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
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
            <AccordionItem value="metrics" className="border rounded-xl px-4">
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
              <AccordionContent className="pb-4 space-y-3">
                <MetricCard
                  icon={BookOpen}
                  label={t('home.filtersDrawer.minReadMinutes')}
                  description="Показывать статьи с указанным временем чтения"
                  value={localMinReadMinutes}
                  onChange={setLocalMinReadMinutes}
                  presets={[3, 5, 10, 15, 20]}
                  unit=" мин"
                />
                <MetricCard
                  icon={Heart}
                  label={t('home.filtersDrawer.minReactions')}
                  description="Минимальное количество реакций на статью"
                  value={localMinReactions}
                  onChange={setLocalMinReactions}
                  presets={[5, 10, 25, 50, 100]}
                />
                <MetricCard
                  icon={Eye}
                  label={t('home.filtersDrawer.minViews')}
                  description="Минимальное количество просмотров"
                  value={localMinViews}
                  onChange={setLocalMinViews}
                  presets={[50, 100, 250, 500, 1000]}
                />
              </AccordionContent>
            </AccordionItem>

            {/* Теги */}
            <AccordionItem value="tags" className="border rounded-xl px-4">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('home.filtersDrawer.tags')}</span>
                  {localTags.length > 0 && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">{localTags.length}</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4 space-y-4">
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
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Выбранные теги</Label>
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
                  </div>
                )}

                {/* Быстрый выбор */}
                {allTags.length > 0 && (
                  <div className="space-y-2">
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
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Footer */}
        <SheetFooter className="px-6 py-4 border-t bg-muted/30">
          <div className="flex w-full gap-3">
            <Button 
              variant="ghost" 
              className="flex-1 h-11" 
              onClick={handleClearAll}
              disabled={activeFiltersCount === 0}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              {t('home.filtersDrawer.resetFilters')}
            </Button>
            <Button 
              className="flex-1 h-11" 
              onClick={handleApply}
            >
              <Filter className="w-4 h-4 mr-2" />
              {t('home.filtersDrawer.applyFilters')}
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-2 h-5 px-1.5 bg-primary-foreground/20 text-primary-foreground">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

export default FiltersDrawer
