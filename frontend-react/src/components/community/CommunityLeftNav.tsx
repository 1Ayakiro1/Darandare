/**
 * Left rail navigation for Community section (desktop).
 * Renders section switcher (Articles / Posts / Discussions) and optional extra content (e.g. DiscussionChannels).
 */
import { useNavigate, useLocation } from 'react-router';
import { useCommunityBasePath } from '@/hooks/useRealm';
import { normalizeCommunityPathname } from '@/lib/realms';
import { Rows, LayoutGrid, MessageSquare, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

export type SectionId = 'articles' | 'posts' | 'discussions';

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

interface CommunityLeftNavProps {
  activeSection: SectionId;
  /** Rendered below section nav (e.g. DiscussionChannels on discussions page) */
  extraContent?: React.ReactNode;
}

export function CommunityLeftNav({ activeSection, extraContent }: CommunityLeftNavProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const communityBase = useCommunityBasePath();
  const normalPath = normalizeCommunityPathname(location.pathname);
  const { t } = useTranslation();

  return (
    <div className="sticky top-[5.5rem] flex h-[calc(100dvh-5.5rem)] min-h-0 w-[220px] shrink-0 flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border/60 bg-surface-subtle">
      {/* Section nav */}
      <div className="shrink-0 border-b border-border/50 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {t('home.sections.title')}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 min-w-[44px] px-2 text-muted-foreground hover:text-primary"
            onClick={() => navigate(communityBase)}
            aria-label={t('community.backToCommunity')}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <nav className="space-y-0.5" aria-label={t('home.sections.title')}>
          {sections.map((section) => {
            const Icon = section.icon;
            const isActive =
              activeSection === section.id || normalPath.startsWith(section.path);
            return (
              <button
                key={section.id}
                type="button"
                className={cn(
                  'group flex w-full min-w-[44px] items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 border border-transparent hover:border-border/50',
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
        </nav>
      </div>

      {/* Optional extra (e.g. channels) */}
      {extraContent && (
        <ScrollArea className="flex-1 min-h-0">
          <div className="p-3 pt-2">{extraContent}</div>
        </ScrollArea>
      )}
    </div>
  );
}
