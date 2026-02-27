/**
 * Community Hub Page — central entry point for the Community section.
 * Shows greeting, CTA, section cards, and activity widgets (recent discussions, trending, bookmarks).
 * Works on both mobile and desktop.
 */
import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router';
import { Rows, LayoutGrid, MessageSquare, PlusCircle, FileText } from 'lucide-react';
import { SplittingText } from '@/components/SplittingText';
import { HubRecentDiscussions } from '@/components/community/HubRecentDiscussions';
import { HubTrendingArticles } from '@/components/community/HubTrendingArticles';
import { HubBookmarksPreview } from '@/components/community/HubBookmarksPreview';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuthStore } from '@/stores/authStore';
import { useCommunityBasePath } from '@/hooks/useRealm';
import { REALMS, isValidRealmSlug, DEFAULT_REALM_SLUG, type RealmSlug } from '@/lib/realms';
import { cn } from '@/lib/utils';

const sections = [
  { id: 'articles' as const, icon: Rows, path: '/community/articles', titleKey: 'communityHub.articles.title' },
  { id: 'posts' as const, icon: LayoutGrid, path: '/community/posts', titleKey: 'communityHub.posts.title' },
  { id: 'discussions' as const, icon: MessageSquare, path: '/community/discussions', titleKey: 'communityHub.discussions.title' },
];

const HUB_WELCOME_VARIANT_COUNT = 10;

function pickHubWelcomeIndex(): number {
  return Math.floor(Math.random() * HUB_WELCOME_VARIANT_COUNT);
}

export default function CommunityHubPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { realm } = useParams<{ realm?: string }>();
  const communityBase = useCommunityBasePath();
  const user = useAuthStore((s) => s.user);
  const [welcomeIndex] = useState(pickHubWelcomeIndex);
  const toCommunity = (p: string) => (p.startsWith('/community') ? communityBase + p.slice('/community'.length) : p);
  const currentSlug: RealmSlug = realm && isValidRealmSlug(realm) ? realm : DEFAULT_REALM_SLUG;

  useDocumentTitle(t('communityHub.title'));

  const mainContent = (
    <main className="container px-4 sm:px-6 py-6 space-y-8 pb-24 max-w-5xl mx-auto">
        {/* Realm switcher: IT | Science | Life — above hero */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">{t('realms.current')}:</span>
          <div className="flex items-center gap-0.5 p-1.5 rounded-[var(--radius-md)] bg-muted/40" role="tablist" aria-label={t('realmPicker.title')}>
            {REALMS.map((r) => {
              const isActive = r.slug === currentSlug;
              return (
                <button
                  key={r.slug}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => navigate(`/${r.slug}/community`)}
                  className={cn(
                    'flex-1 min-w-0 py-1.5 px-3 rounded-[var(--radius-sm)] text-sm font-medium transition-colors',
                    'hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                    isActive ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {t(`realms.${r.slug}`)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hero: random welcome (SplittingText) + optional greeting line */}
        <div className="rounded-[var(--radius-lg)] bg-muted/30 px-4 py-5 sm:px-5 sm:py-6 space-y-4">
          <h2 className="block text-3xl font-bold tracking-tight text-foreground xl:text-4xl">
            <SplittingText as="span" split="words" staggerDelay={0.06} delayUntilInView={false}>
              {t(`auth.welcomeVariants.${welcomeIndex}.title`)}
            </SplittingText>
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground xl:text-lg max-w-2xl">
            <SplittingText as="span" split="words" staggerDelay={0.04} delayUntilInView={false}>
              {t(`auth.welcomeVariants.${welcomeIndex}.subtitle`)}
            </SplittingText>
          </p>
        </div>

        {/* CTA */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={toCommunity('/community/discussions/create')}
            className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <PlusCircle className="h-4 w-4 shrink-0" aria-hidden />
            {t('communityHub.cta.askQuestion')}
          </Link>
          <Link
            to={toCommunity('/community/articles/create')}
            className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <FileText className="h-4 w-4 shrink-0" aria-hidden />
            {t('communityHub.cta.createArticle')}
          </Link>
          {!user && (
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {t('communityHub.cta.signIn')}
            </Link>
          )}
        </div>

        {/* Section links: icon + title only */}
        <div className="flex flex-wrap gap-2">
          {sections.map((section) => {
            const Icon = section.icon;
            return (
              <Link
                key={section.id}
                to={toCommunity(section.path)}
                className="inline-flex items-center gap-3 rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle px-4 py-3 transition-all duration-300 hover:border-primary/40 hover:shadow-md hover:shadow-primary/10 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <div className="h-9 w-9 shrink-0 rounded-[var(--radius-md)] bg-primary/10 flex items-center justify-center">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <span className="text-sm font-semibold text-foreground">{t(section.titleKey)}</span>
              </Link>
            );
          })}
        </div>

        {/* Activity / widgets */}
        <section aria-labelledby="hub-activity-heading">
          <h2 id="hub-activity-heading" className="text-sm font-semibold text-foreground mb-3">
            {t('communityHub.activitySection')}
          </h2>
          <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${user ? 'lg:grid-cols-3' : ''}`}>
            <HubRecentDiscussions />
            <HubTrendingArticles />
            {user && <HubBookmarksPreview />}
          </div>
        </section>
    </main>
  );

  return <div className="min-h-screen bg-background">{mainContent}</div>;
}
