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
        id="main"
        className={cn(
          'container mx-auto px-4 pb-24 pt-4 sm:px-6 sm:pb-24 sm:pt-6',
          'space-y-6 sm:space-y-8'
        )}
      >
        <div className="mx-auto w-full max-w-[var(--feed-max-width)] space-y-6 sm:space-y-8">
          {/* Hero: welcome */}
          <section
            className="px-0"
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
          </section>

          {/* Quick access: For you (global feed only) */}
          <section aria-labelledby="hub-quick-heading">
            <h2 id="hub-quick-heading" className="text-sm font-semibold text-foreground mb-3 sm:mb-4">
              {t('communityHub.quickAccess')}
            </h2>
            <div className="grid grid-cols-1 max-w-[420px]">
              <Link
                to="/for-you"
                className={cn(
                  cardBase,
                  'border-primary/70 bg-primary/12 hover:bg-primary/16 hover:border-primary focus-visible:ring-primary shadow-sm hover:shadow-primary/20'
                )}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary/20">
                  <Heart className="h-5 w-5 text-primary" aria-hidden />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">
                    {t('forYou.title')}
                  </span>
                  <span className="block truncate text-xs text-foreground/80 mt-0.5">
                    {t('forYou.description')}
                  </span>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-primary" aria-hidden />
              </Link>
            </div>
          </section>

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
        </div>
      </main>
    </div>
  )
}
