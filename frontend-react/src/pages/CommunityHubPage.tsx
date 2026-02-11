/**
 * Community Hub Page — mobile entry point for the Community section.
 * Shows section cards, quick access links, and discussion channels.
 * On desktop, redirects to /community/articles.
 */
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Rows, LayoutGrid, MessageSquare, TrendingUp, Bookmark, Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { SiteHeader } from '@/components/SiteHeader';
import { DiscussionChannels } from '@/components/community/DiscussionChannels';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useMediaQuery } from '@/hooks/useMediaQuery';


const sections = [
  {
    id: 'articles' as const,
    icon: Rows,
    path: '/community/articles',
    titleKey: 'communityHub.articles.title',
    descKey: 'communityHub.articles.description',
  },
  {
    id: 'posts' as const,
    icon: LayoutGrid,
    path: '/community/posts',
    titleKey: 'communityHub.posts.title',
    descKey: 'communityHub.posts.description',
  },
  {
    id: 'discussions' as const,
    icon: MessageSquare,
    path: '/community/discussions',
    titleKey: 'communityHub.discussions.title',
    descKey: 'communityHub.discussions.description',
  },
];

const quickLinks = [
  { icon: TrendingUp, path: '/trending', labelKey: 'communityHub.quick.trending' },
  { icon: Bookmark, path: '/reading-list', labelKey: 'communityHub.quick.bookmarks' },
  { icon: Users, path: '/community/discussions?sort=active', labelKey: 'communityHub.quick.active' },
];

export default function CommunityHubPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isDesktop = useMediaQuery('(min-width: 1024px)');

  useDocumentTitle(t('communityHub.title'));

  // On desktop, redirect to articles
  useEffect(() => {
    if (isDesktop) {
      navigate('/community/articles', { replace: true });
    }
  }, [isDesktop, navigate]);

  const handleChannelSelect = (slug: string | null) => {
    if (slug) {
      navigate(`/community/discussions?channel=${slug}`);
    } else {
      navigate('/community/discussions');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <main className="container px-4 sm:px-6 py-6 space-y-8 pb-24">
        {/* Page title */}
        <div>
          <h1 className="text-xl font-bold text-foreground">{t('communityHub.title')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('communityHub.subtitle')}</p>
        </div>

        {/* Section cards */}
        <div className="grid grid-cols-3 gap-3">
          {sections.map((section) => {
            const Icon = section.icon;
            return (
              <Card
                key={section.id}
                className="cursor-pointer border border-border/60 bg-surface-subtle transition-all duration-300 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 active:scale-[0.98]"
                onClick={() => navigate(section.path)}
              >
                <CardContent className="p-4 flex flex-col items-center text-center gap-2.5">
                  <div className="h-10 w-10 rounded-[var(--radius-md)] bg-primary/10 flex items-center justify-center">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{t(section.titleKey)}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                      {t(section.descKey)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Quick access */}
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-3">
            {t('communityHub.quickAccess')}
          </h2>
          <div className="space-y-1">
            {quickLinks.map((link) => {
              const Icon = link.icon;
              return (
                <button
                  key={link.path}
                  type="button"
                  className="group w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover border border-transparent hover:border-border/50"
                  onClick={() => navigate(link.path)}
                >
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                  <span className="text-sm font-medium text-foreground group-hover:text-primary">
                    {t(link.labelKey)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Discussion channels */}
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-3">
            {t('communityHub.channels')}
          </h2>
          <div className="rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle p-4 shadow-sm">
            <DiscussionChannels
              activeCategorySlug={null}
              onCategorySelect={handleChannelSelect}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
