/**
 * Shared right sidebar for all Community pages.
 * Renders the Sections switcher block at top, then page-specific children blocks.
 */
import { SidebarSections } from './sidebar/SidebarSections';

type SectionId = 'articles' | 'posts' | 'discussions';

interface CommunitySidebarProps {
  activeSection: SectionId;
  children?: React.ReactNode;
}

export function CommunitySidebar({ activeSection, children }: CommunitySidebarProps) {
  return (
    <aside className="order-1 lg:order-2 min-w-0 max-w-full">
      {/* Desktop: vertical stack */}
      <div className="hidden lg:block space-y-3">
        <SidebarSections activeSection={activeSection} />
        {children}
      </div>
    </aside>
  );
}
