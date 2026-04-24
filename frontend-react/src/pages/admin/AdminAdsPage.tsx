import { useEffect, useState, useCallback } from 'react';
import { CheckCircle, XCircle, Megaphone, Eye, CursorClick } from '@phosphor-icons/react';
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
import { toast } from 'sonner';
import { adminPanelApi } from '@/api/adminPanel';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppShell } from '@/components/app-shell';
import { AdminHeaderTotal } from '@/components/admin/AdminHeaderTotal';
import { AD_TYPE_LABEL_KEYS, AD_STATUS_LABEL_KEYS, AD_STATUS_COLORS, AD_PRICING_LABEL_KEYS } from '@/types/ad';

interface AdCampaignItem {
  id: string;
  advertiser_id: string;
  type: string;
  title: string;
  content: string;
  link_url: string | null;
  image_url: string | null;
  pricing_model: string;
  price: number;
  status: string;
  rejection_reason: string | null;
  impressions: number;
  clicks: number;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  advertiser?: { username: string; avatar_url: string | null };
}

type StatusFilter = '' | 'pending' | 'approved' | 'active' | 'rejected' | 'completed';

export default function AdminAdsPage() {
  const { t } = useTranslation();
  const { setRightActions } = useAppShell();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');
  const [items, setItems] = useState<AdCampaignItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<AdCampaignItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState<string | null>(null);

  const fetchAds = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminPanelApi<{ items: AdCampaignItem[]; total: number }>(
        'ads.list',
        { status: statusFilter || undefined }
      );
      setItems(data.items);
      setTotal(data.total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchAds();
  }, [fetchAds]);

  useEffect(() => {
    setRightActions(<AdminHeaderTotal total={total} />);
    return () => setRightActions(null);
  }, [total, setRightActions]);

  const handleApprove = async (item: AdCampaignItem) => {
    setProcessing(item.id);
    try {
      await adminPanelApi('ads.approve', { campaign_id: item.id });
      toast.success(t('admin.ads.approved'));
      fetchAds();
    } catch (e: any) {
      toast.error(e.message || t('common.error'));
    } finally {
      setProcessing(null);
    }
  };

  const openRejectDialog = (item: AdCampaignItem) => {
    setSelectedItem(item);
    setRejectReason('');
    setRejectDialogOpen(true);
  };

  const handleReject = async () => {
    if (!selectedItem) return;
    setProcessing(selectedItem.id);
    try {
      await adminPanelApi('ads.reject', {
        campaign_id: selectedItem.id,
        reason: rejectReason,
      });
      toast.success(t('admin.ads.rejected'));
      setRejectDialogOpen(false);
      fetchAds();
    } catch (e: any) {
      toast.error(e.message || t('common.error'));
    } finally {
      setProcessing(null);
    }
  };

  const statusPills = [
    { value: 'pending' as StatusFilter, label: t('admin.ads.pending') },
    { value: 'approved' as StatusFilter, label: t('admin.ads.approvedTab') },
    { value: 'active' as StatusFilter, label: t('admin.ads.active') },
    { value: 'rejected' as StatusFilter, label: t('admin.ads.rejectedTab') },
    { value: '' as StatusFilter, label: t('admin.ads.all') },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-nowrap items-center gap-4">
        <PillsGroup
          layoutId="admin-ads-status-pill"
          value={statusFilter}
          onChange={(v) => setStatusFilter(v as StatusFilter)}
          options={statusPills}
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
              <Megaphone className="h-12 w-12 mx-auto mb-4 text-muted-foreground/60" />
              <p className="text-lg font-medium">{t('admin.ads.noAds')}</p>
              <p className="text-sm">{t('admin.ads.noAdsDescription')}</p>
            </CardContent>
          </Card>
        ) : (
          items.map((item) => (
            <Card key={item.id} className="border-0 shadow-none bg-surface-subtle">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={item.advertiser?.avatar_url || undefined} />
                    <AvatarFallback>{item.advertiser?.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-sm">{item.advertiser?.username}</p>
                      <span className="text-xs text-muted-foreground">
                        {new Date(item.created_at).toLocaleString()}
                      </span>
                      <Badge className={`text-[10px] px-1.5 py-0 ${AD_STATUS_COLORS[item.status as keyof typeof AD_STATUS_COLORS] || ''}`}>
                        {t(AD_STATUS_LABEL_KEYS[item.status as keyof typeof AD_STATUS_LABEL_KEYS] || item.status)}
                      </Badge>
                    </div>
                    <h3 className="font-semibold mb-1">{item.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">{item.content}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                      <span>{t(AD_TYPE_LABEL_KEYS[item.type as keyof typeof AD_TYPE_LABEL_KEYS] || item.type)}</span>
                      <span>·</span>
                      <span>{t(AD_PRICING_LABEL_KEYS[item.pricing_model as keyof typeof AD_PRICING_LABEL_KEYS] || item.pricing_model)}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5"><Eye className="h-3 w-3" />{item.impressions}</span>
                      <span className="inline-flex items-center gap-0.5"><CursorClick className="h-3 w-3" />{item.clicks}</span>
                    </div>
                    {item.rejection_reason && (
                      <p className="text-xs text-destructive mt-1">{t('admin.ads.rejectionReason')}: {item.rejection_reason}</p>
                    )}
                  </div>
                  {item.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => handleApprove(item)}
                        disabled={processing === item.id}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        {t('admin.ads.approve')}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => openRejectDialog(item)}
                        disabled={processing === item.id}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        {t('admin.ads.reject')}
                      </Button>
                    </div>
                  )}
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
            <DialogTitle>{t('admin.ads.rejectTitle')}</DialogTitle>
            <DialogDescription>{t('admin.ads.rejectDescription')}</DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder={t('admin.ads.rejectReasonPlaceholder')}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="destructive" onClick={handleReject} disabled={!!processing || !rejectReason.trim()}>
              {t('admin.ads.confirmReject')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
