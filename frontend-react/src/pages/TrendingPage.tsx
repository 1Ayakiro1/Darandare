import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

import { AccountSheet } from '@/components/AccountSheet'
import { SidebarCard, SidebarCardHeader } from '@/components/community/sidebar/SidebarCard'
import { SidebarPopularTags } from '@/components/community/sidebar/SidebarPopularTags'
import { SidebarTopAuthors } from '@/components/community/sidebar/SidebarTopAuthors'
import { PillsGroup } from '@/components/ui/pills-group'
import { Skeleton } from '@/components/ui/skeleton'
import {
  getTrendingArticles,
  getTrendingPopularTags,
  type TrendingPeriod,
} from '@/api/articles'
import { useTranslation } from '@/hooks/useTranslation'
import { ScrollArea } from '@/components/ui/scroll-area'

const PERIODS: { id: TrendingPeriod; labelKey: string }[] = [
  { id: 'day', labelKey: 'trending.timeframes.day' },
  { id: 'week', labelKey: 'trending.timeframes.week' },
  { id: 'month', labelKey: 'trending.timeframes.month' },
  { id: 'year', labelKey: 'trending.timeframes.year' },
]

/** Отображаемое имя: сначала никнейм (tag), затем nickname, затем username. */
function authorDisplay(a: { tag?: string; nickname?: string; username?: string } | null | undefined): string {
  if (!a) return '—'
  return (a.tag || a.nickname || a.username || '—').trim() || '—'
}

function formatDateShort(value: string | undefined): string {
  if (!value) return '—'
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export default function TrendingPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const isInAppShell = location.pathname === '/community/articles/trending'
  const [period, setPeriod] = useState<TrendingPeriod>('week')

  const { data: articles = [], isLoading: loadingArticles } = useQuery({
    queryKey: ['trending-articles-snapshot', period],
    queryFn: () => getTrendingArticles(undefined, 30, period),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })

  const { data: popularTagsData = [] } = useQuery({
    queryKey: ['trending-tags', period],
    queryFn: () => getTrendingPopularTags(period, 20),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })
  const popularTags = popularTagsData.map((x) => x.tag)

  const handleTagClick = (tag: string) => {
    navigate('/community/articles', { state: { tagFilter: tag } })
  }

  const mainContent = (
    <>
      {/* Переключатель периода — в стиле PillsGroup (как на странице тарифов) */}
      <PillsGroup<TrendingPeriod>
        layoutId="trending-period-pill"
        value={period}
        onChange={setPeriod}
        options={PERIODS.map(({ id, labelKey }) => ({
          value: id,
          label: t(labelKey),
        }))}
        unselectedVariant="card"
        align="start"
        className="!mb-0"
      />

      {/* Блок в том же виде, что и «В тренде сейчас» на Сводке */}
      <SidebarCard>
        <SidebarCardHeader
          title={t(`trending.topArticlesFor${period === 'day' ? 'Day' : period === 'week' ? 'Week' : period === 'month' ? 'Month' : 'Year'}`)}
        />

        {loadingArticles ? (
          <div className="space-y-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2.5">
                <Skeleton className="h-6 w-6 shrink-0 rounded-[var(--radius-sm)]" />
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
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="rounded-[var(--radius-md)] border border-dashed border-border/50 bg-surface-subtle py-8 text-center">
            <p className="text-xs text-muted-foreground">{t('trending.emptyLeaderboard')}</p>
          </div>
        ) : (
          <div className="space-y-1">
            {articles.map((article, idx) => {
              const rank = idx + 1
              return (
                <button
                  key={article.id}
                  type="button"
                  className="group flex w-full items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                  onClick={() => navigate(`/community/articles/${article.id}`)}
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-muted/60 text-[11px] font-semibold text-foreground"
                    aria-hidden
                  >
                    {rank}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                      {article.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground mt-0.5">
                      <span className="truncate max-w-[100px]">{authorDisplay(article.author)}</span>
                      <span className="shrink-0 text-border">&bull;</span>
                      <span className="shrink-0">
                        {(article.views ?? 0).toLocaleString()}{' '}
                        <span className="hidden sm:inline">{t('home.trending.views')}</span>
                      </span>
                      <span className="shrink-0 text-border">&bull;</span>
                      <span className="shrink-0">{formatDateShort(article.publishedAt || article.createdAt)}</span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </SidebarCard>

      <SidebarTopAuthors hideAction period={period} />

      <SidebarPopularTags
        titleKey="trending.topTags"
        tags={popularTags.length > 0 ? popularTags : undefined}
        selectedTags={[]}
        onTagClick={handleTagClick}
      />
    </>
  )

  if (isInAppShell) {
    return (
      <ScrollArea className="h-full">
        <div className="w-full min-w-0 space-y-4 sm:space-y-6 p-4 sm:p-6 pb-4 sm:pb-6">
          {mainContent}
        </div>
      </ScrollArea>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(-1)}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('common.back')}
            </Button>
            <Separator orientation="vertical" className="h-6" />
            <h1 className="text-lg font-semibold">{t('trending.pageTitle')}</h1>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <AccountSheet />
          </div>
        </div>
      </header>
      <div className="h-16" />
      <main id="main" className="w-full min-w-0 space-y-4 sm:space-y-6 p-4 sm:p-6 pb-4 sm:pb-6">
        {mainContent}
      </main>
    </div>
  )
}
