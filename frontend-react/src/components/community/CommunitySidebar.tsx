/**
 * Shared right sidebar for all Community pages.
 * Renders the Sections switcher block at top, then page-specific children blocks.
 * Wraps in a fragment — parent (CommunityLayout) provides the aside + scroll container.
 */
import { SidebarSections } from './sidebar/SidebarSections';

type SectionId = 'articles' | 'posts' | 'discussions';

interface CommunitySidebarProps {
  activeSection: SectionId;
  children?: React.ReactNode;
}

export function CommunitySidebar({ activeSection, children }: CommunitySidebarProps) {
  return (
    <>
      <SidebarSections activeSection={activeSection} />
      {children}
    </>
  );
}
