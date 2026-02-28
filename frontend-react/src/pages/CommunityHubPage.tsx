/**
 * Community Hub Page — dashboard-style entry for the Community section (with realm).
 * Shows greeting, "For you" shortcut, section cards, CTAs, and activity widgets.
 * All community links use communityBase (e.g. /it/community) for current realm.
 */
import { useState } from 'react'
import { Link } from 'react-router'
import {
  Rows,
  LayoutGrid,
  MessageSquare,
  PlusCircle,
  FileText,
  Heart,
  ChevronRight,
} from 'lucide-react'
import { SplittingText } from '@/components/SplittingText'
import { HubRecentDiscussions } from '@/components/community/HubRecentDiscussions'
import { HubTrendingArticles } from '@/components/community/HubTrendingArticles'
import { HubBookmarksPreview } from '@/components/community/HubBookmarksPreview'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useAuthStore } from '@/stores/authStore'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { RealmSwitcher } from '@/components/app-shell/RealmSwitcher'
import { cn } from '@/lib/utils'

const sections = [
  { id: 'articles' as const, icon: Rows, path: '/community/articles', titleKey: 'communityHub.articles.title', descKey: 'communityHub.articles.description' },
  { id: 'posts' as const, icon: LayoutGrid, path: '/community/posts', titleKey: 'communityHub.posts.title', descKey: 'communityHub.posts.description' },
  { id: 'discussions' as const, icon: MessageSquare, path: '/community/discussions', titleKey: 'communityHub.discussions.title', descKey: 'communityHub.discussions.description' },
];

const HUB_WELCOME_VARIANT_COUNT = 10;

function pickHubWelcomeIndex(): number {
  return Math.floor(Math.random() * HUB_WELCOME_VARIANT_COUNT);
}

const cardBase =
  'flex min-h-[44px] sm:min-h-[52px] items-center gap-3 rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle px-4 py-3 transition-all duration-200 hover:border-primary/40 hover:shadow-md hover:shadow-primary/5 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

export default function CommunityHubPage() {
  const { t } = useTranslation()
  const communityBase = useCommunityBasePath()
  const user = useAuthStore((s) => s.user)
  const [welcomeIndex] = useState(pickHubWelcomeIndex)
  const toCommunity = (p: string) =>
    p.startsWith('/community') ? communityBase + p.slice('/community'.length) : p

  useDocumentTitle(t('communityHub.title'))

  return (
    <div className="min-h-screen bg-background">
      <main
        className={cn(
          'container mx-auto max-w-5xl px-4 pb-24 pt-4 sm:px-6 sm:pb-24 sm:pt-6',
          'space-y-6 sm:space-y-8'
        )}
      >
        {/* Realm switcher — current realm context */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">
            {t('realms.current')}:
          </span>
          <div className="w-full sm:w-auto sm:min-w-[200px] sm:max-w-[260px]">
            <RealmSwitcher />
          </div>
        </div>

        {/* Hero: welcome */}
        <section
          className="rounded-[var(--radius-lg)] bg-muted/30 px-4 py-5 sm:px-5 sm:py-6"
          aria-labelledby="hub-welcome-heading"
        >
          <h2
            id="hub-welcome-heading"
            className="block text-2xl font-bold tracking-tight text-foreground sm:text-3xl xl:text-4xl"
          >
            <SplittingText as="span" split="words" staggerDelay={0.06} delayUntilInView={false}>
              {t(`auth.welcomeVariants.${welcomeIndex}.title`)}
            </SplittingText>
          </h2>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground sm:mt-3 xl:text-lg max-w-2xl">
            <SplittingText as="span" split="words" staggerDelay={0.04} delayUntilInView={false}>
              {t(`auth.welcomeVariants.${welcomeIndex}.subtitle`)}
            </SplittingText>
          </p>
        </section>

        {/* Quick access: For you (global) + sections (realm-scoped) */}
        <section aria-labelledby="hub-quick-heading">
          <h2 id="hub-quick-heading" className="text-sm font-semibold text-foreground mb-3 sm:mb-4">
            {t('communityHub.quickAccess')}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {/* For you — same as left nav: /for-you (global feed) */}
            <Link
              to="/for-you"
              className={cn(
                cardBase,
                'bg-primary/10 border-primary/30 hover:border-primary/50 hover:shadow-primary/10'
              )}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary/20">
                <Heart className="h-5 w-5 text-primary" aria-hidden />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {t('forYou.title')}
                </span>
                <span className="block truncate text-xs text-muted-foreground mt-0.5">
                  {t('forYou.description')}
                </span>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            </Link>

            {/* Section cards — realm-scoped via toCommunity(communityBase) */}
            {sections.map((section) => {
              const Icon = section.icon
              return (
                <Link
                  key={section.id}
                  to={toCommunity(section.path)}
                  className={cardBase}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary/10">
                    <Icon className="h-5 w-5 text-primary" aria-hidden />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-foreground">
                      {t(section.titleKey)}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground mt-0.5">
                      {t(section.descKey)}
                    </span>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              )
            })}
          </div>
        </section>

        {/* Primary CTAs — realm-scoped */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Link
            to={toCommunity('/community/discussions/create')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <PlusCircle className="h-4 w-4 shrink-0" aria-hidden />
            {t('communityHub.cta.askQuestion')}
          </Link>
          <Link
            to={toCommunity('/community/articles/create')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <FileText className="h-4 w-4 shrink-0" aria-hidden />
            {t('communityHub.cta.createArticle')}
          </Link>
          {!user && (
            <Link
              to="/auth"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {t('communityHub.cta.signIn')}
            </Link>
          )}
        </div>

        {/* Activity widgets */}
        <section aria-labelledby="hub-activity-heading">
          <h2 id="hub-activity-heading" className="text-sm font-semibold text-foreground mb-3 sm:mb-4">
            {t('communityHub.activitySection')}
          </h2>
          <div
            className={cn(
              'grid gap-4 grid-cols-1 md:grid-cols-2',
              user && 'lg:grid-cols-3'
            )}
          >
            <HubRecentDiscussions />
            <HubTrendingArticles />
            {user && <HubBookmarksPreview />}
          </div>
        </section>
      </main>
    </div>
  )
}
