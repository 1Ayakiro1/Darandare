import { useEffect, useState, useCallback } from 'react';
import { Filter } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/use-toast';
import { adminPanelApi } from '@/api/adminPanel';
import { useTranslation } from '@/hooks/useTranslation';
import type { AdminFeedbackItem } from '@/types/admin';

export default function AdminFeedbackPage() {
  const { t } = useTranslation();
  const [items, setItems] = useState<AdminFeedbackItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<AdminFeedbackItem | null>(null);
  const [editStatus, setEditStatus] = useState('');
  const [editNote, setEditNote] = useState('');

  const fetchFeedback = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminPanelApi<{ items: AdminFeedbackItem[]; total: number }>(
        'feedback.list',
        { page, status: statusFilter, limit: 20 }
      );
      setItems(data.items);
      setTotal(data.total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  const openEditDialog = (item: AdminFeedbackItem) => {
    setSelectedItem(item);
    setEditStatus(item.status);
    setEditNote(item.admin_note || '');
    setEditDialogOpen(true);
  };

  const handleUpdate = async () => {
    if (!selectedItem) return;
    try {
      await adminPanelApi('feedback.update', {
        feedback_id: selectedItem.id,
        status: editStatus,
        admin_note: editNote,
      });
      toast({ title: t('admin.feedback.updated') });
      setEditDialogOpen(false);
      fetchFeedback();
    } catch (e: any) {
      toast({ title: t('common.error'), description: e.message, variant: 'destructive' });
    }
  };

  const totalPages = Math.ceil(total / 20);
  const statusColors: Record<string, string> = {
    open: 'destructive',
    in_progress: 'outline',
    resolved: 'default',
    closed: 'secondary',
  };
  const typeColors: Record<string, string> = {
    bug: 'destructive',
    feature: 'default',
    improvement: 'outline',
    other: 'secondary',
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-4">
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === 'all' ? '' : v); setPage(1); }}>
          <SelectTrigger className="w-40">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder={t('admin.feedback.allStatuses')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('admin.feedback.allStatuses')}</SelectItem>
            <SelectItem value="open">{t('admin.feedback.open')}</SelectItem>
            <SelectItem value="in_progress">{t('admin.feedback.inProgress')}</SelectItem>
            <SelectItem value="resolved">{t('admin.feedback.resolved')}</SelectItem>
            <SelectItem value="closed">{t('admin.feedback.closed')}</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">{t('admin.common.total')}: {total}</span>
      </div>

      <div className="space-y-3">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="pt-6"><Skeleton className="h-16 w-full" /></CardContent>
            </Card>
          ))
        ) : items.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              {t('admin.common.noResults')}
            </CardContent>
          </Card>
        ) : (
          items.map((item) => (
            <Card key={item.id} className="cursor-pointer hover:bg-accent/30 transition-colors" onClick={() => openEditDialog(item)}>
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={item.profiles?.avatar_url || undefined} />
                    <AvatarFallback className="text-xs">{item.profiles?.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-medium text-sm">{item.title}</span>
                      <Badge variant={typeColors[item.type] as any} className="text-xs">
                        {(() => {
                          const key = `admin.feedback.types.${item.type}`;
                          const label = t(key);
                          return label !== key ? label : item.type;
                        })()}
                      </Badge>
                      <Badge variant={statusColors[item.status] as any} className="text-xs">
                        {(() => {
                          const key = `admin.feedback.statuses.${item.status}`;
                          const label = t(key);
                          return label !== key ? label : item.status;
                        })()}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{item.description}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span>{item.profiles?.username || '—'}</span>
                      <span>{new Date(item.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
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

      {/* Edit dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedItem?.title}</DialogTitle>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-4">
              <p className="text-sm">{selectedItem.description}</p>
              <div>
                <Label>{t('admin.feedback.status')}</Label>
                <Select value={editStatus} onValueChange={setEditStatus}>
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">{t('admin.feedback.open')}</SelectItem>
                    <SelectItem value="in_progress">{t('admin.feedback.inProgress')}</SelectItem>
                    <SelectItem value="resolved">{t('admin.feedback.resolved')}</SelectItem>
                    <SelectItem value="closed">{t('admin.feedback.closed')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t('admin.feedback.adminNote')}</Label>
                <Textarea
                  className="mt-1.5"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder={t('admin.feedback.adminNotePlaceholder')}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={handleUpdate}>{t('common.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
