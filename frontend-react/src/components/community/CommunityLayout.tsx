/**
 * Shared layout wrapper for all Community section pages.
 * Handles the 2-column or 3-column grid, mobile section tabs, and sidebar.
 */
import { useNavigate, useLocation } from 'react-router-dom';
import { Rows, LayoutGrid, MessageSquare } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { CommunitySidebar } from './CommunitySidebar';

type SectionId = 'articles' | 'posts' | 'discussions';

interface CommunityLayoutProps {
  activeSection: SectionId;
  leftPanel?: React.ReactNode;
  children: React.ReactNode;
  sidebarBlocks?: React.ReactNode;
}

const mobileTabs: { id: SectionId; icon: typeof Rows; path: string; labelKey: string }[] = [
  { id: 'articles', icon: Rows, path: '/community/articles', labelKey: 'home.sections.articles' },
  { id: 'posts', icon: LayoutGrid, path: '/community/posts', labelKey: 'home.sections.posts' },
  {
    id: 'discussions',
    icon: MessageSquare,
    path: '/community/discussions',
    labelKey: 'home.sections.discussions',
  },
];

export function CommunityLayout({
  activeSection,
  leftPanel,
  children,
  sidebarBlocks,
}: CommunityLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  const hasLeftPanel = Boolean(leftPanel);

  return (
    <div className="min-h-screen bg-background relative">
      <SiteHeader />

      <main
        id="main"
        className="container space-y-6 sm:space-y-8 lg:space-y-10 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6"
      >
        {/* Mobile section tabs */}
        <div className="lg:hidden">
          <div className="flex items-center gap-1 p-1 rounded-[var(--radius-md)] bg-surface-subtle border border-border/60">
            {mobileTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive =
                activeSection === tab.id || location.pathname.startsWith(tab.path);
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={cn(
                    'flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-[var(--radius-sm)] text-xs font-medium transition-colors',
                    isActive
                      ? 'bg-background text-foreground shadow-sm border border-border/60'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                  onClick={() => navigate(tab.path)}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t(tab.labelKey)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main grid */}
        <section
          className={cn(
            'flex flex-col gap-4 sm:gap-6 w-full max-w-full',
            hasLeftPanel
              ? 'lg:grid lg:grid-cols-[240px_1fr_300px] lg:gap-6'
              : 'lg:grid lg:grid-cols-[1fr_300px] lg:gap-6'
          )}
        >
          {/* Left panel (Discussions only, hidden on mobile) */}
          {hasLeftPanel && (
            <div className="hidden lg:block order-1 min-w-0">
              <div className="sticky top-20">{leftPanel}</div>
            </div>
          )}

          {/* Main content */}
          <div
            className={cn(
              'space-y-6 min-w-0',
              hasLeftPanel ? 'order-2 lg:order-2' : 'order-2 lg:order-1'
            )}
          >
            {children}
          </div>

          {/* Right sidebar */}
          <div className={hasLeftPanel ? 'order-3' : 'order-1 lg:order-2'}>
            <div className="sticky top-20">
              <CommunitySidebar activeSection={activeSection}>
                {sidebarBlocks}
              </CommunitySidebar>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
