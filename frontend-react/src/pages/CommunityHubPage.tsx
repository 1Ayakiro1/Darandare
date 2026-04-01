/**
 * Community Hub Page — dashboard-style entry for the Community section (with realm).
 * Shows greeting, section cards, CTAs, and activity widgets.
 * All community links use communityBase (e.g. /it/community) for current realm.
 */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Heart, CaretRight } from '@phosphor-icons/react'
import { HubRecentDiscussions } from '@/components/community/HubRecentDiscussions'
import { HubTrendingArticles } from '@/components/community/HubTrendingArticles'
import { HubBookmarksPreview } from '@/components/community/HubBookmarksPreview'
import { HubExpertise } from '@/components/community/HubExpertise'
import { HubDraftsIdeas } from '@/components/community/HubDraftsIdeas'
import { HubTopicOfWeek } from '@/components/community/HubTopicOfWeek'
import { HubDailyQuests } from '@/components/community/HubDailyQuests'
import { HubNotifications } from '@/components/community/HubNotifications'
import { HubStreak } from '@/components/community/HubStreak'
import { HubSubscription } from '@/components/community/HubSubscription'
import { HubAchievements } from '@/components/community/HubAchievements'
import { HubSocial } from '@/components/community/HubSocial'
import { HubLatestNews } from '@/components/community/HubLatestNews'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useAuthStore } from '@/stores/authStore'
import { cn } from '@/lib/utils'
import { useAppShell } from '@/components/app-shell'

const HUB_WELCOME_VARIANT_COUNT = 10;

function pickHubWelcomeIndex(): number {
  return Math.floor(Math.random() * HUB_WELCOME_VARIANT_COUNT);
}

const cardBase =
  'flex min-h-[44px] sm:min-h-[52px] items-center gap-3 rounded-[var(--radius-lg)] border-0 bg-surface-subtle shadow-none px-4 py-3 transition-all duration-200 hover:bg-surface-hover/60 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2'

export default function CommunityHubPage() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const { setPageTitle } = useAppShell()
  const gridRef = useRef<HTMLDivElement | null>(null)
  // Fixed initial so server and first client render match (avoids hydration #418); random in useEffect.
  const [welcomeIndex, setWelcomeIndex] = useState(0)
  useEffect(() => {
    setWelcomeIndex(pickHubWelcomeIndex())
  }, [])
  useDocumentTitle(t('communityHub.title'))

  // Sync dynamic welcome title with AppShell TopBar title
  useEffect(() => {
    const title = t(`auth.welcomeVariants.${welcomeIndex}.title`)
    setPageTitle(title)
    return () => setPageTitle(null)
  }, [welcomeIndex, t, setPageTitle])

  useEffect(() => {
    const grid = gridRef.current
    if (!grid) return

    let raf = 0

    const measure = () => {
      const style = window.getComputedStyle(grid)
      const rowHeight = Number.parseFloat(style.gridAutoRows || '0')
      const rowGap = Number.parseFloat(style.rowGap || '0')
      if (!Number.isFinite(rowHeight) || rowHeight <= 0) return

      const items = Array.from(grid.querySelectorAll<HTMLElement>('[data-masonry-item]'))
      for (const item of items) {
        const height = item.getBoundingClientRect().height
        const span = Math.max(1, Math.ceil((height + rowGap) / (rowHeight + rowGap)))
        item.style.gridRowEnd = `span ${span}`
      }
    }

    const schedule = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(measure)
    }

    const ro = new ResizeObserver(schedule)
    ro.observe(grid)
    for (const item of Array.from(grid.querySelectorAll<HTMLElement>('[data-masonry-item]'))) {
      ro.observe(item)
    }
    schedule()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [user])

  return (
    <div className="min-h-screen bg-background">
      <main
        id="main"
        className={cn(
          'w-full px-4 pb-24 pt-4 sm:px-6 sm:pb-24 sm:pt-6',
          'space-y-6 sm:space-y-8'
        )}
      >
        <div className="w-full space-y-6 sm:space-y-8">
          {/* Quick access: For you (global feed only) */}
          <section>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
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
                    {t('forYou.description', { defaultValue: 'Ваша персональная лента из всех разделов' })}
                  </span>
                </div>
                <CaretRight size={16} className="shrink-0 text-primary" aria-hidden />
              </Link>
            </div>
          </section>

          {/* Bento Grid: Overview */}
          <section>
            <div
              ref={gridRef}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4 auto-rows-[8px] grid-flow-row-dense"
            >
              {/* Main prominent block: Topic of the week */}
              <div data-masonry-item className="md:col-span-2 lg:col-span-2 xl:col-span-4">
                <HubTopicOfWeek />
              </div>
              
              {/* Daily Streak */}
              <div data-masonry-item className="md:col-span-1 lg:col-span-1 xl:col-span-1">
                <HubStreak />
              </div>

              {/* Notifications */}
              <div data-masonry-item className="md:col-span-1 lg:col-span-1 xl:col-span-1">
                <HubNotifications />
              </div>
              
              {/* Subscription / Premium */}
              <div data-masonry-item className="md:col-span-1 lg:col-span-1 xl:col-span-1">
                <HubSubscription />
              </div>

              {/* Trending Articles - Stretched horizontally */}
              <div data-masonry-item className="md:col-span-2 lg:col-span-4 xl:col-span-4">
                <HubTrendingArticles />
              </div>
              
              {/* Activity & Quests */}
              <div data-masonry-item className="md:col-span-2 lg:col-span-2 xl:col-span-2">
                <HubDailyQuests />
              </div>

              {/* For Your Expertise */}
              <div data-masonry-item className="md:col-span-2 lg:col-span-2 xl:col-span-2">
                <HubExpertise />
              </div>

              {/* Drafts & Ideas */}
              <div data-masonry-item className="md:col-span-1 lg:col-span-2 xl:col-span-2">
                <HubDraftsIdeas />
              </div>
              
              {/* Achievements */}
              <div data-masonry-item className="md:col-span-1 lg:col-span-2 xl:col-span-2">
                <HubAchievements />
              </div>

              {/* Recent Discussions */}
              <div data-masonry-item className="md:col-span-1 lg:col-span-2 xl:col-span-2">
                <HubRecentDiscussions />
              </div>

              {/* Latest News */}
              <div data-masonry-item className="md:col-span-1 lg:col-span-2 xl:col-span-2">
                <HubLatestNews />
              </div>

              {user && (
                <div data-masonry-item className="md:col-span-2 lg:col-span-4 xl:col-span-4">
                  <HubBookmarksPreview />
                </div>
              )}

              {/* Social Media */}
              <div data-masonry-item className="md:col-span-2 lg:col-span-4 xl:col-span-2">
                <HubSocial />
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
