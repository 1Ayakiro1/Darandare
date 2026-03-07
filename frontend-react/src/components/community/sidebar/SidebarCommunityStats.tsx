/**
 * Community stats sidebar widget (for Posts page).
 * Shows a mini stats view: posts today, comments, etc.
 */
import { useQuery } from '@tanstack/react-query';
import { Users, ChatCircle, FileText } from '@phosphor-icons/react';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/hooks/useTranslation';
import { supabase } from '@/lib/supabase';
import { SidebarCard, SidebarCardHeader } from './SidebarCard';

async function fetchCommunityStats() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString();

  const [postsRes, commentsRes, discussionsRes] = await Promise.all([
    supabase
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', todayStr),
    supabase
      .from('post_comments')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', todayStr),
    supabase
      .from('discussions')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', todayStr),
  ]);

  return {
    postsToday: postsRes.count ?? 0,
    commentsToday: commentsRes.count ?? 0,
    discussionsToday: discussionsRes.count ?? 0,
  };
}

export function SidebarCommunityStats() {
  const { t } = useTranslation();

  const { data, isLoading } = useQuery({
    queryKey: ['sidebar-community-stats'],
    queryFn: fetchCommunityStats,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  return (
    <SidebarCard>
      <SidebarCardHeader title={t('posts.sidebar.communityStats')} />
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-8 w-8 rounded-[var(--radius-sm)]" />
              <div className="space-y-1">
                <Skeleton className="h-4 w-8" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-[var(--radius-sm)] bg-primary/5 flex items-center justify-center">
              <FileText className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{data?.postsToday ?? 0}</p>
              <p className="text-xs text-muted-foreground">{t('posts.sidebar.postsToday')}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-[var(--radius-sm)] bg-primary/5 flex items-center justify-center">
              <ChatCircle size={16} className="text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{data?.commentsToday ?? 0}</p>
              <p className="text-xs text-muted-foreground">{t('posts.sidebar.commentsToday')}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-[var(--radius-sm)] bg-primary/5 flex items-center justify-center">
              <Users className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{data?.discussionsToday ?? 0}</p>
              <p className="text-xs text-muted-foreground">{t('posts.sidebar.discussionsToday')}</p>
            </div>
          </div>
        </div>
      )}
    </SidebarCard>
  );
}
