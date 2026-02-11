import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  MessageSquare,
  FileText,
  HelpCircle,
  BarChart3,
  TrendingUp,
} from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getPosts } from '@/api/posts';
import { getDiscussions } from '@/api/discussions';
import { PostCard } from '@/components/community/PostCard';
import { PostEditor } from '@/components/community/PostEditor';
import { DiscussionCard } from '@/components/community/DiscussionCard';
import type { DiscussionSortOption } from '@/types/discussion';
import type { PostSortOption } from '@/types/post';

type CommunityTab = 'all' | 'posts' | 'discussions' | 'polls';

export default function CommunityPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('community.title'));
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  // State
  const tabParam = searchParams.get('tab') as CommunityTab | null;
  const activeTab: CommunityTab = tabParam || 'all';
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [postsPage, setPostsPage] = useState(1);
  const [discussionsPage, setDiscussionsPage] = useState(1);
  const [postSort] = useState<PostSortOption>('newest');
  const [discussionSort] = useState<DiscussionSortOption>('newest');

  const tagFilter = searchParams.get('tag') || undefined;
  const PAGE_SIZE = 20;

  // Queries
  const postsQuery = useQuery({
    queryKey: ['posts', postsPage, postSort, searchQuery, tagFilter],
    queryFn: () =>
      getPosts({
        page: postsPage,
        limit: PAGE_SIZE,
        sort: postSort,
        search: searchQuery || undefined,
        tags: tagFilter ? [tagFilter] : undefined,
      }),
    staleTime: 2 * 60 * 1000,
    enabled: activeTab === 'all' || activeTab === 'posts',
  });

  const discussionsQuery = useQuery({
    queryKey: [
      'discussions',
      discussionsPage,
      discussionSort,
      searchQuery,
      tagFilter,
      activeTab === 'polls' ? 'poll' : undefined,
    ],
    queryFn: () =>
      getDiscussions({
        page: discussionsPage,
        limit: PAGE_SIZE,
        sort: discussionSort,
        search: searchQuery || undefined,
        tags: tagFilter ? [tagFilter] : undefined,
        type: activeTab === 'polls' ? 'poll' : undefined,
      }),
    staleTime: 2 * 60 * 1000,
    enabled: activeTab === 'all' || activeTab === 'discussions' || activeTab === 'polls',
  });

  const handleTabChange = (tab: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (tab === 'all') {
      newParams.delete('tab');
    } else {
      newParams.set('tab', tab);
    }
    setSearchParams(newParams);
    setPostsPage(1);
    setDiscussionsPage(1);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const newParams = new URLSearchParams(searchParams);
    if (searchQuery) {
      newParams.set('q', searchQuery);
    } else {
      newParams.delete('q');
    }
    setSearchParams(newParams);
    setPostsPage(1);
    setDiscussionsPage(1);
  };

  const handlePostCreated = () => {
    queryClient.invalidateQueries({ queryKey: ['posts'] });
  };

  const totalPostsPages = Math.ceil((postsQuery.data?.total || 0) / PAGE_SIZE);
  const totalDiscussionsPages = Math.ceil((discussionsQuery.data?.total || 0) / PAGE_SIZE);

  return (
    <>
      <SiteHeader />
      <div className="mx-auto w-full max-w-5xl px-4 py-6">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t('community.title')}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t('community.subtitle')}</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => navigate('/create/discussion')}
            >
              <MessageSquare className="h-4 w-4" />
              {t('community.newDiscussion')}
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-6 lg:flex-row">
          {/* Main content */}
          <div className="min-w-0 flex-1">
            {/* Search */}
            <form onSubmit={handleSearch} className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder={t('community.searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </form>

            {/* Active tag filter */}
            {tagFilter && (
              <div className="mb-4 flex items-center gap-2">
                <span className="text-sm text-muted-foreground">{t('community.filterByTag')}:</span>
                <Badge variant="secondary" className="gap-1">
                  #{tagFilter}
                  <button
                    onClick={() => {
                      const newParams = new URLSearchParams(searchParams);
                      newParams.delete('tag');
                      setSearchParams(newParams);
                    }}
                    className="ml-0.5 hover:text-destructive"
                  >
                    &times;
                  </button>
                </Badge>
              </div>
            )}

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={handleTabChange} className="mb-4">
              <TabsList className="w-full justify-start">
                <TabsTrigger value="all" className="gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5" />
                  {t('community.tabAll')}
                </TabsTrigger>
                <TabsTrigger value="posts" className="gap-1.5">
                  <FileText className="h-3.5 w-3.5" />
                  {t('community.tabPosts')}
                </TabsTrigger>
                <TabsTrigger value="discussions" className="gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5" />
                  {t('community.tabDiscussions')}
                </TabsTrigger>
                <TabsTrigger value="polls" className="gap-1.5">
                  <BarChart3 className="h-3.5 w-3.5" />
                  {t('community.tabPolls')}
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Post editor (inline, in posts/all tab) */}
            {(activeTab === 'all' || activeTab === 'posts') && (
              <div className="mb-4">
                <PostEditor onPostCreated={handlePostCreated} />
              </div>
            )}

            {/* Content */}
            {(activeTab === 'all' || activeTab === 'posts') && (
              <div className="space-y-3">
                {postsQuery.isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <Card key={i}>
                      <CardContent className="p-4">
                        <div className="flex gap-3">
                          <Skeleton className="h-9 w-9 rounded-full" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-16 w-full" />
                            <Skeleton className="h-4 w-48" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : postsQuery.data?.posts.length === 0 ? (
                  <Card>
                    <CardContent className="flex flex-col items-center gap-2 py-12">
                      <FileText className="h-10 w-10 text-muted-foreground/50" />
                      <p className="text-sm text-muted-foreground">{t('community.noPosts')}</p>
                    </CardContent>
                  </Card>
                ) : (
                  postsQuery.data?.posts.map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))
                )}

                {/* Posts pagination */}
                {totalPostsPages > 1 && (
                  <Pagination className="mt-4">
                    <PaginationContent>
                      {postsPage > 1 && (
                        <PaginationItem>
                          <PaginationPrevious onClick={() => setPostsPage((p) => p - 1)} />
                        </PaginationItem>
                      )}
                      {Array.from({ length: Math.min(totalPostsPages, 5) }, (_, i) => i + 1).map(
                        (page) => (
                          <PaginationItem key={page}>
                            <PaginationLink
                              isActive={page === postsPage}
                              onClick={() => setPostsPage(page)}
                            >
                              {page}
                            </PaginationLink>
                          </PaginationItem>
                        )
                      )}
                      {postsPage < totalPostsPages && (
                        <PaginationItem>
                          <PaginationNext onClick={() => setPostsPage((p) => p + 1)} />
                        </PaginationItem>
                      )}
                    </PaginationContent>
                  </Pagination>
                )}
              </div>
            )}

            {/* Discussions */}
            {(activeTab === 'all' || activeTab === 'discussions' || activeTab === 'polls') && (
              <div className={cn('space-y-3', activeTab === 'all' && 'mt-6')}>
                {activeTab === 'all' && (
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">{t('community.discussions')}</h2>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleTabChange('discussions')}
                    >
                      {t('common.viewAll')}
                    </Button>
                  </div>
                )}

                {discussionsQuery.isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <Card key={i}>
                      <CardContent className="p-4">
                        <div className="flex gap-3">
                          <Skeleton className="h-9 w-9 rounded-lg" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-5 w-3/4" />
                            <Skeleton className="h-3 w-full" />
                            <Skeleton className="h-3 w-48" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : discussionsQuery.data?.discussions.length === 0 ? (
                  <Card>
                    <CardContent className="flex flex-col items-center gap-2 py-12">
                      <MessageSquare className="h-10 w-10 text-muted-foreground/50" />
                      <p className="text-sm text-muted-foreground">
                        {t('community.noDiscussions')}
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  discussionsQuery.data?.discussions.map((discussion) => (
                    <DiscussionCard key={discussion.id} discussion={discussion} />
                  ))
                )}

                {/* Discussions pagination */}
                {totalDiscussionsPages > 1 && (
                  <Pagination className="mt-4">
                    <PaginationContent>
                      {discussionsPage > 1 && (
                        <PaginationItem>
                          <PaginationPrevious
                            onClick={() => setDiscussionsPage((p) => p - 1)}
                          />
                        </PaginationItem>
                      )}
                      {Array.from(
                        { length: Math.min(totalDiscussionsPages, 5) },
                        (_, i) => i + 1
                      ).map((page) => (
                        <PaginationItem key={page}>
                          <PaginationLink
                            isActive={page === discussionsPage}
                            onClick={() => setDiscussionsPage(page)}
                          >
                            {page}
                          </PaginationLink>
                        </PaginationItem>
                      ))}
                      {discussionsPage < totalDiscussionsPages && (
                        <PaginationItem>
                          <PaginationNext
                            onClick={() => setDiscussionsPage((p) => p + 1)}
                          />
                        </PaginationItem>
                      )}
                    </PaginationContent>
                  </Pagination>
                )}
              </div>
            )}
          </div>

          {/* Sidebar (desktop) */}
          <aside className="hidden w-72 shrink-0 lg:block">
            <div className="sticky top-20 space-y-4">
              {/* Create actions */}
              <Card>
                <CardContent className="space-y-2 p-4">
                  <Button
                    className="w-full justify-start gap-2"
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/create/discussion')}
                  >
                    <HelpCircle className="h-4 w-4" />
                    {t('community.askQuestion')}
                  </Button>
                  <Button
                    className="w-full justify-start gap-2"
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/create/discussion?type=discussion')}
                  >
                    <MessageSquare className="h-4 w-4" />
                    {t('community.startDiscussion')}
                  </Button>
                  <Button
                    className="w-full justify-start gap-2"
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/create/discussion?type=poll')}
                  >
                    <BarChart3 className="h-4 w-4" />
                    {t('community.createPoll')}
                  </Button>
                </CardContent>
              </Card>

              {/* Stats placeholder */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{t('community.stats')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 p-4 pt-0">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{t('community.totalPosts')}</span>
                    <span className="font-medium">{postsQuery.data?.total || 0}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{t('community.totalDiscussions')}</span>
                    <span className="font-medium">{discussionsQuery.data?.total || 0}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
