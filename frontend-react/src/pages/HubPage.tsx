/**
 * Hub page — single hub (topic) with subscribe button and feed of articles/posts
 */
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getHubDisplayName } from '@/lib/hub-i18n';
import { getHubBySlug } from '@/api/hubs';
import { useHubSubscription } from '@/hooks/useHubSubscription';
import { queryKeys } from '@/lib/queryConstants';
import { getArticles } from '@/api/articles';
import { getPosts } from '@/api/posts';
import { SiteHeader } from '@/components/SiteHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArticleCardSkeleton } from '@/components/skeletons/ArticleCardSkeleton';
import { ArticleCard } from '@/components/ArticleCard';
import { PostCard } from '@/components/community/PostCard';
import { useAppShell } from '@/components/app-shell';
import { useAuthStore } from '@/stores/authStore';
import { useRealmSlugOrDefault, useRealmId, useCommunityBasePath } from '@/hooks/useRealm';
import { normalizeR2Url } from '@/lib/r2-url-helper';
import { Bell, BellOff, Folder } from 'lucide-react';

export type HubFeedSort = 'newest' | 'popular';

export default function HubPage() {
  const { hubSlug } = useParams<{ hubSlug: string }>();
  const realmSlug = useRealmSlugOrDefault();
  const realmId = useRealmId();
  const communityBase = useCommunityBasePath();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { insideAppShell } = useAppShell();
  const user = useAuthStore((s) => s.user);
  const { subscribedHubIds, toggleMutation, handleSubscribeToHub } = useHubSubscription();
  const [sort, setSort] = useState<HubFeedSort>('newest');

  const { data: hub, isLoading: hubLoading } = useQuery({
    queryKey: queryKeys.hubBySlug(realmSlug, hubSlug!),
    queryFn: () => getHubBySlug(hubSlug!, realmId),
    enabled: !!hubSlug,
  });

  const hubId = hub?.id;
  const isSubscribed = hubId ? subscribedHubIds.includes(hubId) : false;

  const { data: articlesData, isLoading: articlesLoading } = useQuery({
    queryKey: queryKeys.articlesHub(realmSlug, hubId, sort),
    queryFn: () => getArticles({ hubIds: hubId ? [hubId] : [], pageSize: 20, sort, realmId: realmId ?? undefined }),
    enabled: !!hubId,
  });

  const { data: postsData, isLoading: postsLoading } = useQuery({
    queryKey: queryKeys.postsHub(realmSlug, hubId, sort),
    queryFn: () => getPosts({ hubIds: hubId ? [hubId] : [], limit: 20, sort }),
    enabled: !!hubId,
  });

  useDocumentTitle(hub ? `${getHubDisplayName(hub, t)} | ${t('appShell.secondPanel.configureFeed')}` : t('appShell.secondPanel.configureFeed'));

  if (hubSlug && !hubLoading && !hub) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center px-4">
          <p className="text-muted-foreground">{t('common.notFound')}</p>
          <Button variant="link" onClick={() => navigate(`${communityBase}/feed-settings`)}>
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
          {hub.banner_url && (
            <div className="mb-4 -mx-4 sm:-mx-6 overflow-hidden rounded-lg">
              <img
                src={normalizeR2Url(hub.banner_url) ?? hub.banner_url}
                alt=""
                className="w-full h-24 sm:h-32 object-cover bg-muted"
              />
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex gap-3 min-w-0">
              <Avatar className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-lg">
                <AvatarImage
                  src={normalizeR2Url(hub.image_url ?? '') ?? undefined}
                  alt={getHubDisplayName(hub, t)}
                  className="rounded-lg"
                />
                <AvatarFallback className="rounded-lg bg-muted text-lg">
                  {hub.image_url ? (getHubDisplayName(hub, t).slice(0, 2).toUpperCase() || '?') : <Folder className="h-6 w-6 text-muted-foreground" />}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{getHubDisplayName(hub, t)}</h1>
                <p className="text-sm text-muted-foreground">@{hub.slug}</p>
                {hub.description && (
                  <p className="mt-1 text-sm text-muted-foreground">{hub.description}</p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  {t('feedSettings.subscribersCount', { count: hub.subscribers_count })}
                </p>
              </div>
            </div>
            {user && (
              <Button
                variant={isSubscribed ? 'secondary' : 'default'}
                size="sm"
                className="min-h-[44px] shrink-0 gap-2"
                onClick={() => handleSubscribeToHub(hub)}
                disabled={toggleMutation.isPending}
                aria-label={isSubscribed ? t('feedSettings.unsubscribe') : t('feedSettings.subscribeTo', { name: getHubDisplayName(hub, t) })}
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
          <ArticleCardSkeleton />
          <ArticleCardSkeleton />
        </div>
      ) : !hasContent ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          {t('feedSettings.noContentInHub')}
        </p>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-2">
            <Select value={sort} onValueChange={(v) => setSort(v as HubFeedSort)}>
              <SelectTrigger className="w-[180px] min-h-[44px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">{t('feedSettings.sortNewest')}</SelectItem>
                <SelectItem value="popular">{t('feedSettings.sortPopular')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {articles.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-muted-foreground mb-3">{t('feedSettings.articlesSection')}</h2>
              <div className="space-y-4">
                {articles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    onArticleClick={(id) => navigate(`${communityBase}/articles/${id}`)}
                    subscribedHubIds={subscribedHubIds}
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
                    subscribedHubIds={subscribedHubIds}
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
