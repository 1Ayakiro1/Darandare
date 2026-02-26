/**
 * Sections navigation block for the sidebar.
 * Renders Articles / Posts / Discussions buttons with active state.
 */
import { useNavigate, useLocation } from 'react-router';
import { useCommunityBasePath } from '@/hooks/useRealm';
import { normalizeCommunityPathname } from '@/lib/realms';
import { Rows, LayoutGrid, MessageSquare, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { SidebarCard, SidebarCardHeader } from './SidebarCard';

type SectionId = 'articles' | 'posts' | 'discussions';

interface SidebarSectionsProps {
  activeSection?: SectionId;
}

const sections: { id: SectionId; icon: typeof Rows; path: string; labelKey: string }[] = [
  { id: 'articles', icon: Rows, path: '/community/articles', labelKey: 'home.sections.articles' },
  { id: 'posts', icon: LayoutGrid, path: '/community/posts', labelKey: 'home.sections.posts' },
  {
    id: 'discussions',
    icon: MessageSquare,
    path: '/community/discussions',
    labelKey: 'home.sections.discussions',
  },
];

export function SidebarSections({ activeSection }: SidebarSectionsProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const communityBase = useCommunityBasePath();
  const { t } = useTranslation();
  const normalPath = normalizeCommunityPathname(location.pathname);

  return (
    <SidebarCard>
      <SidebarCardHeader
        title={t('home.sections.title')}
        action={
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs px-2 text-muted-foreground hover:text-primary shrink-0"
            onClick={() => navigate(communityBase)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        }
      />
      <div className="space-y-1">
        {sections.map((section) => {
          const Icon = section.icon;
          const isActive =
            activeSection === section.id || normalPath.startsWith(section.path);
          return (
            <button
              key={section.id}
              type="button"
              className={cn(
                'group w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 border border-transparent hover:border-border/50',
                isActive && 'bg-surface-hover border-border/50'
              )}
              onClick={() => navigate(communityBase + section.path.slice('/community'.length))}
            >
              <Icon className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
              <span className="text-sm font-medium text-foreground group-hover:text-primary">
                {t(section.labelKey)}
              </span>
            </button>
          );
        })}
      </div>
    </SidebarCard>
  );
}
