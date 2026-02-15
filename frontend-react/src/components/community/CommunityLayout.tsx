/**
 * Shared layout wrapper for all Community section pages.
 * Handles the 2-column or 3-column grid and sidebar.
 * Mobile section switching is done via Hub page (no inline tabs).
 */
import { SiteHeader } from '@/components/SiteHeader';
import { cn } from '@/lib/utils';
import { CommunitySidebar } from './CommunitySidebar';

type SectionId = 'articles' | 'posts' | 'discussions';

interface CommunityLayoutProps {
  activeSection: SectionId;
  leftPanel?: React.ReactNode;
  children: React.ReactNode;
  sidebarBlocks?: React.ReactNode;
  /** Mobile horizontal sidebar cards */
  mobileSidebar?: React.ReactNode;
}

export function CommunityLayout({
  activeSection,
  leftPanel,
  children,
  sidebarBlocks,
  mobileSidebar,
}: CommunityLayoutProps) {
  const hasLeftPanel = Boolean(leftPanel);

  return (
    <div className="min-h-screen bg-background relative">
      <SiteHeader />

      <main
        id="main"
        className="container space-y-6 sm:space-y-8 lg:space-y-10 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6"
      >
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
              <div className="sticky top-[5.5rem]">{leftPanel}</div>
            </div>
          )}

          {/* Mobile horizontal sidebar (order-1 on mobile, hidden on lg) */}
          {mobileSidebar && (
            <div className="lg:hidden order-1 overflow-hidden min-w-0 max-w-full">
              {mobileSidebar}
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

          {/* Right sidebar (desktop only) */}
          <aside
            className={cn(
              'min-w-0 max-w-full hidden lg:block',
              hasLeftPanel ? 'order-3' : 'lg:order-2'
            )}
          >
            <div className="space-y-3 sticky top-[5.5rem] max-h-[calc(100dvh-5.5rem)] overflow-y-auto overflow-x-hidden overscroll-contain pr-1 -mr-1 snap-y snap-mandatory scroll-smooth scroll-pt-0">
              <CommunitySidebar activeSection={activeSection}>
                {sidebarBlocks}
              </CommunitySidebar>
            </div>
          </aside>
        </section>
      </main>
    </div>
  );
}
