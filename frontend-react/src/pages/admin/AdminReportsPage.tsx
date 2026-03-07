import { useEffect, useState, useCallback } from 'react';
import { CheckCircle, XCircle, Funnel } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import { toast } from 'sonner';
import { adminPanelApi } from '@/api/adminPanel';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppShell } from '@/components/app-shell';
import { AdminHeaderTotal } from '@/components/admin/AdminHeaderTotal';
import type { AdminReport } from '@/types/admin';

export default function AdminReportsPage() {
  const { t } = useTranslation();
  const { setRightActions } = useAppShell();
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<AdminReport | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [resolveAction, setResolveAction] = useState<'resolved' | 'dismissed'>('resolved');
  const [selectedReports, setSelectedReports] = useState<Set<string>>(new Set());

  const toggleSelect = (id: string) => {
    setSelectedReports((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedReports.size === reports.length) {
      setSelectedReports(new Set());
    } else {
      setSelectedReports(new Set(reports.map((r) => r.id)));
    }
  };

  const isAllSelected = reports.length > 0 && selectedReports.size === reports.length;

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminPanelApi<{ reports: AdminReport[]; total: number }>(
        'reports.list',
        { page, status: statusFilter, limit: 20 }
      );
      setReports(data.reports);
      setTotal(data.total);
      setSelectedReports(new Set());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  useEffect(() => {
    setRightActions(<AdminHeaderTotal total={total} />);
    return () => setRightActions(null);
  }, [total, setRightActions]);

  const openResolveDialog = (report: AdminReport, action: 'resolved' | 'dismissed') => {
    setSelectedReport(report);
    setResolveAction(action);
    setAdminNote('');
    setResolveDialogOpen(true);
  };

  const handleResolve = async () => {
    if (!selectedReport) return;
    try {
      await adminPanelApi('reports.resolve', {
        report_id: selectedReport.id,
        status: resolveAction,
        admin_note: adminNote,
      });
      toast.success(resolveAction === 'resolved' ? t('admin.reports.resolved') : t('admin.reports.dismissed'));
      setResolveDialogOpen(false);
      setSelectedReports(new Set());
      fetchReports();
    } catch (e: any) {
      toast.error(e.message || t('common.error'));
    }
  };

  const totalPages = Math.ceil(total / 20);

  const statusColors: Record<string, string> = {
    open: 'destructive',
    reviewing: 'outline',
    resolved: 'secondary',
    dismissed: 'secondary',
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-row flex-nowrap items-center gap-3">
        <Select value={statusFilter || 'all'} onValueChange={(v) => { setStatusFilter(v === 'all' ? '' : v); setPage(1); }}>
          <SelectTrigger className="w-[140px] h-9">
            <Funnel className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder={t('admin.reports.allStatuses')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('admin.reports.allStatuses')}</SelectItem>
            <SelectItem value="open">{t('admin.reports.open')}</SelectItem>
            <SelectItem value="reviewing">{t('admin.reports.reviewing')}</SelectItem>
            <SelectItem value="resolved">{t('admin.reports.resolvedStatus')}</SelectItem>
            <SelectItem value="dismissed">{t('admin.reports.dismissedStatus')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {selectedReports.size > 0 && (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/30 px-4 py-2">
          <span className="text-sm font-medium">{t('common.selected', { count: selectedReports.size })}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              toast.info(t('common.notImplemented'));
              setSelectedReports(new Set());
            }}
          >
            {t('admin.reports.dismissSelected')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              toast.info(t('common.notImplemented'));
              setSelectedReports(new Set());
            }}
          >
            {t('admin.reports.resolveSelected')}
          </Button>
        </div>
      )}

      <div className="rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" />
              <TableHead>{t('admin.reports.reporter')}</TableHead>
              <TableHead>{t('admin.reports.targetType')}</TableHead>
              <TableHead>{t('admin.reports.reason')}</TableHead>
              <TableHead>{t('admin.reports.status')}</TableHead>
              <TableHead>{t('admin.reports.date')}</TableHead>
              <TableHead className="text-right">{t('admin.common.actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-4" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : reports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  {t('admin.common.noResults')}
                </TableCell>
              </TableRow>
            ) : (
              reports.map((report) => (
                <TableRow key={report.id} className="hover:bg-accent/50">
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={selectedReports.has(report.id)}
                      onCheckedChange={() => toggleSelect(report.id)}
                      aria-label={t('common.selected', { count: 1 })}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={report.profiles?.avatar_url || undefined} />
                        <AvatarFallback>{report.profiles?.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{report.profiles?.username || '—'}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {(() => {
                        const key = `admin.reports.targetTypes.${report.target_type}`;
                        const label = t(key);
                        return label !== key ? label : report.target_type;
                      })()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">{report.reason}</TableCell>
                  <TableCell>
                    <Badge variant={(statusColors[report.status] || 'secondary') as 'destructive' | 'outline' | 'secondary'}>
                      {report.status === 'open' ? t('admin.reports.open') : report.status === 'reviewing' ? t('admin.reports.reviewing') : report.status === 'resolved' ? t('admin.reports.resolvedStatus') : report.status === 'dismissed' ? t('admin.reports.dismissedStatus') : report.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(report.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    {report.status === 'open' || report.status === 'reviewing' ? (
                      <div className="flex flex-nowrap justify-end gap-2">
                        <Button
                          size="sm"
                          variant="default"
                          className="shrink-0"
                          onClick={() => openResolveDialog(report, 'resolved')}
                        >
                          <CheckCircle className="h-3.5 w-3.5 mr-1" />
                          {t('admin.reports.resolve')}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="shrink-0"
                          onClick={() => openResolveDialog(report, 'dismissed')}
                        >
                          <XCircle className="h-3.5 w-3.5 mr-1" />
                          {t('admin.reports.dismiss')}
                        </Button>
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">{report.admin_note || '—'}</span>
                    )}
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

      {/* Resolve/Dismiss dialog */}
      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {resolveAction === 'resolved' ? t('admin.reports.resolveTitle') : t('admin.reports.dismissTitle')}
            </DialogTitle>
          </DialogHeader>
          {selectedReport && (
            <div className="space-y-3 text-sm">
              <p><strong>{t('admin.reports.reason')}:</strong> {selectedReport.reason}</p>
              {selectedReport.description && <p><strong>{t('admin.reports.descriptionLabel')}:</strong> {selectedReport.description}</p>}
            </div>
          )}
          <Textarea
            placeholder={t('admin.reports.adminNotePlaceholder')}
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setResolveDialogOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={handleResolve}>
              {resolveAction === 'resolved' ? t('admin.reports.resolve') : t('admin.reports.dismiss')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
