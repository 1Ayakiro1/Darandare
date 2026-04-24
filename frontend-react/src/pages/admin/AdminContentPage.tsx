import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useAppShell } from '@/components/app-shell';
import { AdminHeaderTotal } from '@/components/admin/AdminHeaderTotal';
import { MagnifyingGlass, Trash, FileText, ChatsCircle, Hash, ArrowSquareOut } from '@phosphor-icons/react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { PillsGroup } from '@/components/ui/pills-group';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { adminPanelApi } from '@/api/adminPanel';
import { useTranslation } from '@/hooks/useTranslation';
import { AdminRealmFilter } from '@/components/admin/AdminRealmFilter';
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
      return <Badge variant="secondary">{t('admin.content.statusApproved')}</Badge>;
    case 'pending':
      return <Badge variant="outline">{t('admin.content.statusPending')}</Badge>;
    case 'rejected':
      return <Badge variant="destructive">{t('admin.content.statusRejected')}</Badge>;
    default:
      return <Badge variant="outline">{t('admin.content.statusOther')}</Badge>;
  }
}

export default function AdminContentPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { setRightActions } = useAppShell();
  const [tab, setTab] = useState<ContentType>('articles');
  const [items, setItems] = useState<AdminContentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [realmId, setRealmId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ type: string; id: string } | null>(null);
  const [deleteReason, setDeleteReason] = useState('');

  const toggleSelect = (id: string) => {
    setSelectedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };


  const fetchContent = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminPanelApi<{ items: AdminContentItem[]; total: number }>(
        'content.list',
        { content_type: tab, page, search, limit: 20, realm_id: realmId ?? undefined }
      );
      setItems(data.items);
      setTotal(data.total);
      setSelectedItems(new Set());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [tab, page, search, realmId]);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  useEffect(() => {
    setRightActions(<AdminHeaderTotal total={total} />);
    return () => setRightActions(null);
  }, [total, setRightActions]);

  const handleDelete = async (contentType: string, contentId: string, reason: string) => {
    try {
      const singularType = contentType.replace(/s$/, '');
      await adminPanelApi('content.delete', { content_type: singularType, content_id: contentId, reason });
      toast.success(t('admin.content.deleted'));
      setSelectedItems(new Set());
      fetchContent();
    } catch (e: any) {
      toast.error(e.message || t('common.error'));
    }
  };

  const totalPages = Math.ceil(total / 20);
  const icons: Record<ContentType, React.ElementType> = {
    articles: FileText,
    posts: ChatsCircle,
    discussions: ChatsCircle,
    comments: Hash,
  };

  const getTitle = (item: AdminContentItem) => {
    return item.title || (item.content ? item.content.slice(0, 80) + '...' : item.text?.slice(0, 80) || '—');
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="space-y-4">
        <PillsGroup
          layoutId="admin-content-type-pill"
          value={tab}
          onChange={(v) => {
            setTab(v as ContentType)
            setPage(1)
            setSearch('')
            setSelectedItems(new Set())
          }}
          options={CONTENT_TYPES.map((ct) => {
            const Icon = icons[ct]
            return {
              value: ct,
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5" />
                  {t(`admin.content.${ct}`)}
                </span>
              ),
            }
          })}
          align="start"
          unselectedVariant="card"
        />

        <div className="flex flex-nowrap items-center gap-4">
          <AdminRealmFilter
            value={realmId}
            onChange={(id) => { setRealmId(id); setPage(1); }}
          />
          <div className="relative flex-1 max-w-sm">
            <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t('admin.content.searchPlaceholder')}
              className="pl-9"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
        </div>

      {selectedItems.size > 0 && (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/30 px-4 py-2">
          <span className="text-sm font-medium">{t('common.selected', { count: selectedItems.size })}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  toast.info(t('common.notImplemented'));
                  setSelectedItems(new Set());
                }}
              >
                {t('admin.content.approveSelected')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  toast.info(t('common.notImplemented'));
                  setSelectedItems(new Set());
                }}
              >
                {t('admin.content.rejectSelected')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  toast.info(t('common.notImplemented'));
                  setSelectedItems(new Set());
                }}
              >
                {t('admin.content.deleteSelected')}
              </Button>
        </div>
      )}

      <div className="rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" />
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
                  <TableCell><Skeleton className="h-4 w-4" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                  {tab !== 'comments' && <TableCell><Skeleton className="h-5 w-16" /></TableCell>}
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={tab === 'comments' ? 5 : 6} className="text-center text-muted-foreground py-8">
                  {t('admin.common.noResults')}
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow
                  key={item.id}
                  className="cursor-pointer hover:bg-accent/50"
                  onClick={() => navigate(getContentUrl(tab, item))}
                >
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={selectedItems.has(item.id)}
                      onCheckedChange={() => toggleSelect(item.id)}
                      aria-label={t('common.selected', { count: 1 })}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={item.profiles?.avatar_url || undefined} />
                        <AvatarFallback>{item.profiles?.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{item.profiles?.username || '—'}</p>
                      </div>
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
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-nowrap justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(getContentUrl(tab, item));
                        }}
                      >
                        <ArrowSquareOut className="h-3.5 w-3.5 mr-1" />
                        {t('admin.content.viewContent')}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        className="shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget({ type: tab, id: item.id });
                          setDeleteReason('');
                          setDeleteDialogOpen(true);
                        }}
                      >
                        <Trash className="h-3.5 w-3.5 mr-1" />
                        {t('admin.content.confirmDelete')}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            {t('admin.common.prev')}
          </Button>
          <span className="text-sm text-muted-foreground">{page} / {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            {t('admin.common.next')}
          </Button>
        </div>
      )}
      </div>

      {/* Delete with reason dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.content.deleteTitle')}</DialogTitle>
            <DialogDescription>{t('admin.content.deleteDescription')}</DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder={t('admin.content.deleteReasonPlaceholder')}
            value={deleteReason}
            onChange={(e) => setDeleteReason(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteTarget) {
                  handleDelete(deleteTarget.type, deleteTarget.id, deleteReason);
                  setDeleteDialogOpen(false);
                }
              }}
              disabled={!deleteReason.trim()}
            >
              {t('admin.content.confirmDelete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
