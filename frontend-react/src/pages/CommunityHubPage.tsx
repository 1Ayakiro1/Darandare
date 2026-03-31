/**
 * Community Hub Page — dashboard-style entry for the Community section (with realm).
 * Shows greeting, "For you" shortcut, section cards, CTAs, and activity widgets.
 * All community links use communityBase (e.g. /it/community) for current realm.
 */
import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import {
  ListBullets,
  SquaresFour,
  ChatCircle,
  PlusCircle,
  FileText,
  Heart,
  CaretRight,
} from '@phosphor-icons/react'
import { SplittingText } from '@/components/SplittingText'
import { HubRecentDiscussions } from '@/components/community/HubRecentDiscussions'
import { HubTrendingArticles } from '@/components/community/HubTrendingArticles'
import { HubBookmarksPreview } from '@/components/community/HubBookmarksPreview'
import { HubExpertise } from '@/components/community/HubExpertise'
import { HubDraftsIdeas } from '@/components/community/HubDraftsIdeas'
import { HubTopicOfWeek } from '@/components/community/HubTopicOfWeek'
import { HubDailyQuests } from '@/components/community/HubDailyQuests'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useAuthStore } from '@/stores/authStore'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { cn } from '@/lib/utils'
import { useAppShell } from '@/components/app-shell'

const sections = [
  { id: 'articles' as const, icon: ListBullets, path: '/community/articles', titleKey: 'communityHub.articles.title', descKey: 'communityHub.articles.description' },
  { id: 'posts' as const, icon: SquaresFour, path: '/community/posts', titleKey: 'communityHub.posts.title', descKey: 'communityHub.posts.description' },
  { id: 'discussions' as const, icon: ChatCircle, path: '/community/discussions', titleKey: 'communityHub.discussions.title', descKey: 'communityHub.discussions.description' },
];

const HUB_WELCOME_VARIANT_COUNT = 10;

function pickHubWelcomeIndex(): number {
  return Math.floor(Math.random() * HUB_WELCOME_VARIANT_COUNT);
}

const cardBase =
  'flex min-h-[44px] sm:min-h-[52px] items-center gap-3 rounded-[var(--radius-lg)] border-0 bg-surface-subtle shadow-none px-4 py-3 transition-all duration-200 hover:bg-surface-hover/60 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2'

export default function CommunityHubPage() {
  const { t } = useTranslation()
  const communityBase = useCommunityBasePath()
  const user = useAuthStore((s) => s.user)
  const { setPageTitle } = useAppShell()
  // Fixed initial so server and first client render match (avoids hydration #418); random in useEffect.
  const [welcomeIndex, setWelcomeIndex] = useState(0)
  useEffect(() => {
    setWelcomeIndex(pickHubWelcomeIndex())
  }, [])
  const toCommunity = (p: string) =>
    p.startsWith('/community') ? communityBase + p.slice('/community'.length) : p

  useDocumentTitle(t('communityHub.title'))

  // Sync dynamic welcome title with AppShell TopBar title
  useEffect(() => {
    const title = t(`auth.welcomeVariants.${welcomeIndex}.title`)
    setPageTitle(title)
    return () => setPageTitle(null)
  }, [welcomeIndex, t, setPageTitle])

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
          {/* Quick access: For you (global feed only) */}
          <section>
            <div className="grid grid-cols-1 max-w-[420px]">
              <Link
                to="/for-you"
                className={cn(cardBase, 'bg-primary/5 hover:bg-primary/10 focus-visible:ring-primary')}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary/10">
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
                <CaretRight size={16} className="shrink-0 text-primary" aria-hidden />
              </Link>
            </div>
          </section>

          {/* Masonry-like Bento Grid: Overview */}
          <section>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 auto-rows-min">
              {/* Main prominent block: Topic of the week */}
              <div className="md:col-span-2 lg:col-span-2 row-span-2 h-full min-h-[300px]">
                <HubTopicOfWeek />
              </div>
              
              {/* For Your Expertise */}
              <div className="md:col-span-2 lg:col-span-2 h-full">
                <HubExpertise />
              </div>

              {/* Activity & Quests - Made bigger and wider */}
              <div className="md:col-span-2 lg:col-span-2 h-full">
                <HubDailyQuests />
              </div>

              {/* Trending Articles - Stretched horizontally */}
              <div className="md:col-span-2 lg:col-span-4 h-full">
                <HubTrendingArticles />
              </div>
              
              {/* Recent Discussions */}
              <div className="md:col-span-1 lg:col-span-2 h-full">
                <HubRecentDiscussions />
              </div>

              {/* Drafts & Ideas */}
              <div className="md:col-span-1 lg:col-span-2 h-full">
                <HubDraftsIdeas />
              </div>

              {user && (
                <div className="md:col-span-2 lg:col-span-4 h-full">
                  <HubBookmarksPreview />
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
