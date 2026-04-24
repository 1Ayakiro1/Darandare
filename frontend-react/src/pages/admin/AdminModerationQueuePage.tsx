import { useEffect, useState, useCallback } from 'react';
import { CheckCircle, XCircle, FileText, ChatsCircle, Eye } from '@phosphor-icons/react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { PillsGroup } from '@/components/ui/pills-group';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { adminPanelApi } from '@/api/adminPanel';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppShell } from '@/components/app-shell';
import { useRealmSlugOrDefault } from '@/hooks/useRealm';
import { AdminHeaderTotal } from '@/components/admin/AdminHeaderTotal';
import { AdminRealmFilter } from '@/components/admin/AdminRealmFilter';
import type { AdminContentItem } from '@/types/admin';

export default function AdminModerationQueuePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const realmSlug = useRealmSlugOrDefault();
  const { setRightActions } = useAppShell();
  const [tab, setTab] = useState<'articles' | 'posts'>('articles');
  const [realmId, setRealmId] = useState<string | null>(null);
  const [items, setItems] = useState<AdminContentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<AdminContentItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState<string | null>(null);

  const fetchQueue = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminPanelApi<{ items: AdminContentItem[]; total: number }>(
        'moderation.queue',
        { content_type: tab, realm_id: realmId ?? undefined }
      );
      setItems(data.items);
      setTotal(data.total);
    } catch (e: any) {
      console.error('[moderation.queue] Failed:', e?.message || e);
      toast.error(`[moderation.queue] ${e?.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  }, [tab, realmId]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  useEffect(() => {
    setRightActions(<AdminHeaderTotal total={total} />);
    return () => setRightActions(null);
  }, [total, setRightActions]);

  const handleApprove = async (item: AdminContentItem) => {
    setProcessing(item.id);
    try {
      const contentType = tab === 'articles' ? 'article' : 'post';
      await adminPanelApi('moderation.approve', { content_type: contentType, content_id: item.id });
      toast.success(t('admin.moderation.approved'));
      fetchQueue();
    } catch (e: any) {
      toast.error(e.message || t('common.error'));
    } finally {
      setProcessing(null);
    }
  };

  const openRejectDialog = (item: AdminContentItem) => {
    setSelectedItem(item);
    setRejectReason('');
    setRejectDialogOpen(true);
  };

  const handleReject = async () => {
    if (!selectedItem) return;
    setProcessing(selectedItem.id);
    try {
      const contentType = tab === 'articles' ? 'article' : 'post';
      await adminPanelApi('moderation.reject', {
        content_type: contentType,
        content_id: selectedItem.id,
        reason: rejectReason,
      });
      toast.success(t('admin.moderation.rejected'));
      setRejectDialogOpen(false);
      fetchQueue();
    } catch (e: any) {
      toast.error(e.message || t('common.error'));
    } finally {
      setProcessing(null);
    }
  };

  const pillsOptions = [
    { value: 'articles' as const, label: (<span className="inline-flex items-center gap-1.5"><FileText className="h-3.5 w-3.5" />{t('admin.moderation.articles')}</span>) },
    { value: 'posts' as const, label: (<span className="inline-flex items-center gap-1.5"><ChatsCircle className="h-3.5 w-3.5" />{t('admin.moderation.posts')}</span>) },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-nowrap items-center gap-4">
        <AdminRealmFilter value={realmId} onChange={setRealmId} />
        <PillsGroup
          layoutId="admin-moderation-type-pill"
          value={tab}
          onChange={(v) => setTab(v as 'articles' | 'posts')}
          options={pillsOptions}
          align="start"
          unselectedVariant="card"
          noBottomMargin
        />
      </div>

      <div className="space-y-4">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="border-0 shadow-none bg-surface-subtle">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-48" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-2/3" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : items.length === 0 ? (
            <Card className="border-0 shadow-none bg-surface-subtle">
              <CardContent className="py-12 text-center text-muted-foreground">
                <CheckCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground/60" />
                <p className="text-lg font-medium">{t('admin.moderation.allClear')}</p>
                <p className="text-sm">{t('admin.moderation.noPending')}</p>
              </CardContent>
            </Card>
          ) : (
            items.map((item) => (
              <Card key={item.id} className="border-0 shadow-none bg-surface-subtle">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={item.profiles?.avatar_url || undefined} />
                      <AvatarFallback>{item.profiles?.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-sm">{item.profiles?.username}</p>
                        <span className="text-xs text-muted-foreground">
                          {new Date(item.created_at).toLocaleString()}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {t('admin.moderation.pendingReview')}
                        </Badge>
                      </div>
                      <h3 className="font-semibold mb-1">{item.title || t('admin.moderation.untitled')}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-3">
                        {item.excerpt || item.content || ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {tab === 'articles' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/${realmSlug}/articles/${item.id}`)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          {t('admin.moderation.preview') || 'Preview'}
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => handleApprove(item)}
                        disabled={processing === item.id}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        {t('admin.moderation.approve')}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => openRejectDialog(item)}
                        disabled={processing === item.id}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        {t('admin.moderation.reject')}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}

      </div>

      {/* Reject dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.moderation.rejectTitle')}</DialogTitle>
            <DialogDescription>{t('admin.moderation.rejectDescription')}</DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder={t('admin.moderation.rejectReasonPlaceholder')}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="destructive" onClick={handleReject} disabled={!!processing}>
              {t('admin.moderation.confirmReject')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
