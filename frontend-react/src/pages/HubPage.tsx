/**
 * Hub page — single hub (topic) with subscribe button and feed of articles/posts
 */
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getHubBySlug, toggleHubSubscription, getSubscribedHubIds, hubsQueryOptions } from '@/api/hubs';
import { getArticles } from '@/api/articles';
import { getPosts } from '@/api/posts';
import { SiteHeader } from '@/components/SiteHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { ArticleCard } from '@/components/ArticleCard';
import { PostCard } from '@/components/community/PostCard';
import { useAppShell } from '@/components/app-shell';
import { useAuthStore } from '@/stores/authStore';
import { Bell, BellOff } from 'lucide-react';

export default function HubPage() {
  const { hubSlug } = useParams<{ hubSlug: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { insideAppShell } = useAppShell();
  const user = useAuthStore((s) => s.user);

  const { data: hub, isLoading: hubLoading } = useQuery({
    queryKey: ['hub-by-slug', hubSlug],
    queryFn: () => getHubBySlug(hubSlug!),
    enabled: !!hubSlug,
  });

  const { data: subscribedIds = [] } = useQuery({
    queryKey: ['subscribed-hub-ids'],
    queryFn: getSubscribedHubIds,
    ...hubsQueryOptions,
    enabled: !!user?.id,
  });

  const hubId = hub?.id;
  const isSubscribed = hubId ? subscribedIds.includes(hubId) : false;

  const { data: articlesData, isLoading: articlesLoading } = useQuery({
    queryKey: ['articles', 'hub', hubId],
    queryFn: () => getArticles({ hubIds: hubId ? [hubId] : [], pageSize: 20 }),
    enabled: !!hubId,
  });

  const { data: postsData, isLoading: postsLoading } = useQuery({
    queryKey: ['posts', 'hub', hubId],
    queryFn: () => getPosts({ hubIds: hubId ? [hubId] : [], limit: 20 }),
    enabled: !!hubId,
  });

  const toggleMutation = useMutation({
    mutationFn: toggleHubSubscription,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscribed-hub-ids'] });
      queryClient.invalidateQueries({ queryKey: ['hub-by-slug', hubSlug] });
      queryClient.invalidateQueries({ queryKey: ['hub-groups-with-hubs'] });
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const { toast } = useToast();
  const handleSubscribeToHub = (h: { id: string; name: string; slug: string }) => {
    toggleMutation.mutate(h.id, {
      onSuccess: () => {
        toast({ title: t('feedSettings.subscribedSuccess', { name: h.name }) });
      },
    });
  };

  useDocumentTitle(hub ? `${hub.name} | ${t('appShell.secondPanel.configureFeed')}` : t('appShell.secondPanel.configureFeed'));

  if (hubSlug && !hubLoading && !hub) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center px-4">
          <p className="text-muted-foreground">{t('common.notFound')}</p>
          <Button variant="link" onClick={() => navigate('/community/feed-settings')}>
            {t('appShell.secondPanel.configureFeed')}
          </Button>
        </div>
      </div>
    );
  }

  const articles = articlesData?.data ?? [];
  const posts = postsData?.posts ?? [];
  const hasContent = articles.length > 0 || posts.length > 0;

  const content = (
    <main className="container max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-24">
      {hubLoading ? (
        <Skeleton className="h-24 w-full rounded-lg mb-6" />
      ) : hub ? (
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{hub.name}</h1>
              {hub.description && (
                <p className="mt-1 text-sm text-muted-foreground">{hub.description}</p>
              )}
            </div>
            {user && (
              <Button
                variant={isSubscribed ? 'secondary' : 'default'}
                size="sm"
                className="min-h-[44px] shrink-0 gap-2"
                onClick={() => toggleMutation.mutate(hub.id)}
                disabled={toggleMutation.isPending}
                aria-label={isSubscribed ? t('feedSettings.unsubscribe') : t('feedSettings.subscribeTo', { name: hub.name })}
              >
                {isSubscribed ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                {isSubscribed ? t('feedSettings.unsubscribe') : t('feedSettings.subscribe')}
              </Button>
            )}
          </div>
        </div>
      ) : null}

      {!hubId ? null : articlesLoading && postsLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : !hasContent ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          {t('feedSettings.noContentInHub')}
        </p>
      ) : (
        <div className="space-y-6">
          {articles.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-muted-foreground mb-3">{t('feedSettings.articlesSection')}</h2>
              <div className="space-y-4">
                {articles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    onArticleClick={(id) => navigate(`/community/articles/${id}`)}
                    subscribedHubIds={subscribedIds}
                    onSubscribeToHub={user ? handleSubscribeToHub : undefined}
                  />
                ))}
              </div>
            </section>
          )}
          {posts.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-muted-foreground mb-3">{t('feedSettings.postsSection')}</h2>
              <div className="space-y-4">
                {posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    subscribedHubIds={subscribedIds}
                    onSubscribeToHub={user ? handleSubscribeToHub : undefined}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );

  if (insideAppShell) {
    return <div className="min-h-screen bg-background">{content}</div>;
  }
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      {content}
    </div>
  );
}
