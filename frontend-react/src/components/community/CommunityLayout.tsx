/**
 * Shared layout wrapper for all Community section pages.
 * Left rail (desktop): section nav + optional channels; main content; discovery via Discover sheet.
 * Mobile section switching via Hub or header submenu.
 */
import { useState } from 'react';
import { Compass } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CommunityLeftNav } from './CommunityLeftNav';
import { DiscoverSheet } from './DiscoverSheet';
import { useTranslation } from '@/hooks/useTranslation';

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
  const { t } = useTranslation();
  const [discoverOpen, setDiscoverOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background relative">
      <SiteHeader />

      <main
        id="main"
        className="container space-y-6 sm:space-y-8 lg:space-y-10 pb-4 sm:pb-6 pt-4 sm:pt-6 px-4 sm:px-6"
      >
        <section
          className={cn(
            'flex flex-col gap-4 sm:gap-6 w-full max-w-full',
            'lg:grid lg:grid-cols-[220px_1fr] lg:gap-6'
          )}
        >
          {/* Left rail (desktop only): section nav + optional channels */}
          <div className="hidden lg:block order-1 min-w-0">
            <CommunityLeftNav activeSection={activeSection} extraContent={leftPanel} />
          </div>

          {/* Mobile horizontal sidebar (order-1 on mobile, hidden on lg) */}
          {mobileSidebar && (
            <div className="lg:hidden order-1 overflow-hidden min-w-0 max-w-full">
              {mobileSidebar}
            </div>
          )}

          {/* Main content + Discover button */}
          <div className="space-y-6 min-w-0 order-2">
            {sidebarBlocks != null && (
              <div className="flex items-center justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2 min-w-[44px] shrink-0"
                  onClick={() => setDiscoverOpen(true)}
                  aria-label={t('community.discover')}
                >
                  <Compass className="h-4 w-4" />
                  <span className="hidden sm:inline">{t('community.discover')}</span>
                </Button>
              </div>
            )}
            {children}
          </div>
        </section>
      </main>

      <DiscoverSheet open={discoverOpen} onOpenChange={setDiscoverOpen}>
        {sidebarBlocks}
      </DiscoverSheet>
    </div>
  );
}
