import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Trash2, FileText, MessageSquare, MessageCircle, Hash, ExternalLink } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { toast } from '@/components/ui/use-toast';
import { adminPanelApi } from '@/api/adminPanel';
import { useTranslation } from '@/hooks/useTranslation';
import type { AdminContentItem } from '@/types/admin';

const CONTENT_TYPES = ['articles', 'posts', 'discussions', 'comments'] as const;
type ContentType = typeof CONTENT_TYPES[number];

function getContentUrl(type: ContentType, item: AdminContentItem): string {
  switch (type) {
    case 'articles': return `/community/articles/${item.id}`;
    case 'posts': return `/community/posts/${item.id}`;
    case 'discussions': return `/community/discussions/${item.id}`;
    case 'comments': return item.article_id ? `/community/articles/${item.article_id}#comment-${item.id}` : '#';
    default: return '#';
  }
}

function getStatusBadgeLabel(status: string | undefined): { label: string; variant: 'approved' | 'pending' | 'rejected' | 'other' } {
  if (!status || status === 'approved') return { label: status || 'approved', variant: 'approved' };
  if (status === 'pending_review') return { label: status, variant: 'pending' };
  if (status === 'rejected') return { label: status, variant: 'rejected' };
  return { label: status, variant: 'other' };
}

function ContentStatusBadge({ status, t }: { status: string | undefined; t: (key: string) => string }) {
  const info = getStatusBadgeLabel(status);
  switch (info.variant) {
    case 'approved':
      return <Badge className="text-xs bg-primary/15 text-primary border-0">{t('admin.content.statusApproved')}</Badge>;
    case 'pending':
      return <Badge className="text-xs bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 border-0">{t('admin.content.statusPending')}</Badge>;
    case 'rejected':
      return <Badge variant="destructive" className="text-xs">{t('admin.content.statusRejected')}</Badge>;
    default:
      return <Badge variant="outline" className="text-xs">{status}</Badge>;
  }
}

export default function AdminContentPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [tab, setTab] = useState<ContentType>('articles');
  const [items, setItems] = useState<AdminContentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchContent = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminPanelApi<{ items: AdminContentItem[]; total: number }>(
        'content.list',
        { content_type: tab, page, search, limit: 20 }
      );
      setItems(data.items);
      setTotal(data.total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [tab, page, search]);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  const handleDelete = async (contentType: string, contentId: string) => {
    try {
      const singularType = contentType.replace(/s$/, '');
      await adminPanelApi('content.delete', { content_type: singularType, content_id: contentId });
      toast({ title: t('admin.content.deleted') });
      fetchContent();
    } catch (e: any) {
      toast({ title: t('common.error'), description: e.message, variant: 'destructive' });
    }
  };

  const totalPages = Math.ceil(total / 20);
  const icons: Record<ContentType, React.ElementType> = {
    articles: FileText,
    posts: MessageSquare,
    discussions: MessageCircle,
    comments: Hash,
  };

  const getTitle = (item: AdminContentItem) => {
    return item.title || (item.content ? item.content.slice(0, 80) + '...' : item.text?.slice(0, 80) || '—');
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{t('admin.content.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('admin.content.description')}</p>
      </div>

      <Tabs value={tab} onValueChange={(v) => { setTab(v as ContentType); setPage(1); setSearch(''); }}>
        <TabsList>
          {CONTENT_TYPES.map((ct) => {
            const Icon = icons[ct];
            return (
              <TabsTrigger key={ct} value={ct} className="gap-2">
                <Icon className="h-4 w-4" />
                {t(`admin.content.${ct}`)}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <div className="flex items-center gap-4 mt-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t('admin.content.searchPlaceholder')}
              className="pl-9"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <span className="text-sm text-muted-foreground">
            {t('admin.common.total')}: {total}
          </span>
        </div>

        <TabsContent value={tab}>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('admin.content.author')}</TableHead>
                    <TableHead>{t('admin.content.contentTitle')}</TableHead>
                    {tab !== 'comments' && <TableHead>{t('admin.content.moderationStatus')}</TableHead>}
                    <TableHead>{t('admin.content.date')}</TableHead>
                    <TableHead className="text-right">{t('admin.common.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                      </TableRow>
                    ))
                  ) : items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                        {t('admin.common.noResults')}
                      </TableCell>
                    </TableRow>
                  ) : (
                    items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarImage src={item.profiles?.avatar_url || undefined} />
                              <AvatarFallback className="text-xs">{item.profiles?.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                            </Avatar>
                            <span className="text-sm">{item.profiles?.username || '—'}</span>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-sm">{getTitle(item)}</TableCell>
                        {tab !== 'comments' && (
                          <TableCell>
                            <ContentStatusBadge status={item.moderation_status} t={t} />
                          </TableCell>
                        )}
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(item.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              onClick={() => navigate(getContentUrl(tab, item))}
                              title={t('admin.content.viewContent')}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>{t('admin.content.deleteTitle')}</AlertDialogTitle>
                                <AlertDialogDescription>{t('admin.content.deleteDescription')}</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                                <AlertDialogAction
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  onClick={() => handleDelete(tab, item.id)}
                                >
                                  {t('admin.content.confirmDelete')}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-4">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                {t('admin.common.prev')}
              </Button>
              <span className="text-sm text-muted-foreground">{page} / {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                {t('admin.common.next')}
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
