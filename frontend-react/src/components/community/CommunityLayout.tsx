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
  /** Mobile horizontal sidebar cards — rendered above the grid on mobile */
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
        {/* Mobile horizontal sidebar — always at the top on mobile */}
        {mobileSidebar && (
          <div className="lg:hidden overflow-hidden">
            {mobileSidebar}
          </div>
        )}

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

          {/* Right sidebar (hidden on mobile, visible on lg) */}
          <aside
            className={cn(
              'min-w-0 max-w-full',
              hasLeftPanel ? 'order-3 hidden lg:block' : 'order-1 lg:order-2'
            )}
          >
            <div className="sticky top-20">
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
