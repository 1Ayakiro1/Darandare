/**
 * Collections sidebar block.
 * Self-contained with its own useQuery.
 */
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FolderOpen, ChevronRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { getCollections } from '@/api/collections';
import type { Collection } from '@/types/collection';
import { USE_SIDEBAR_MOCK, MOCK_COLLECTIONS } from '@/data/mockSidebar';
import { SidebarCard, SidebarCardHeader } from './SidebarCard';

export function SidebarCollections() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const { data: collectionsDataRaw } = useQuery({
    queryKey: ['collections-home', 3],
    queryFn: () => getCollections({ page: 1, pageSize: 3, sort: 'likes' }),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const collectionsData = collectionsDataRaw;
  const collections = USE_SIDEBAR_MOCK && (collectionsData?.data ?? []).length === 0
    ? MOCK_COLLECTIONS as Collection[]
    : (collectionsData?.data ?? []);

  return (
    <SidebarCard>
      <SidebarCardHeader
        title={t('home.collectionsPanel.title')}
        action={
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs px-2 text-muted-foreground hover:text-primary shrink-0"
            onClick={() => navigate('/collections')}
            aria-label={t('home.collectionsPanel.title')}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        }
      />
      {collections.length === 0 ? (
        <div className="py-3">
          <Button
            size="sm"
            variant="default"
            className="w-full h-8 text-xs gap-1.5 rounded-[var(--radius-md)] shadow-sm"
            onClick={() => navigate('/collections/create')}
          >
            <Plus className="h-3.5 w-3.5" />
            {t('home.collectionsPanel.create')}
          </Button>
        </div>
      ) : (
        <ul className="space-y-1" role="list">
          {collections.slice(0, 4).map((c: Collection) => (
            <li key={c.id}>
              <button
                type="button"
                className="group w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 border border-transparent hover:border-border/50"
                onClick={() => navigate(`/collections/${c.id}`)}
              >
                <FolderOpen className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate group-hover:text-primary">
                    {c.title}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {c.articlesCount ?? 0} {t('home.collectionsPanel.articlesShort')}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40 group-hover:text-primary" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </SidebarCard>
  );
}
