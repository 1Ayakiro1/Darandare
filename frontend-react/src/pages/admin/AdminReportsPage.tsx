import { useEffect, useState, useCallback } from 'react';
import { CheckCircle, XCircle, Filter } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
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
import { toast } from '@/components/ui/use-toast';
import { adminPanelApi } from '@/api/adminPanel';
import { useTranslation } from '@/hooks/useTranslation';
import type { AdminReport } from '@/types/admin';

export default function AdminReportsPage() {
  const { t } = useTranslation();
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<AdminReport | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [resolveAction, setResolveAction] = useState<'resolved' | 'dismissed'>('resolved');

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminPanelApi<{ reports: AdminReport[]; total: number }>(
        'reports.list',
        { page, status: statusFilter, limit: 20 }
      );
      setReports(data.reports);
      setTotal(data.total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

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
      toast({ title: resolveAction === 'resolved' ? t('admin.reports.resolved') : t('admin.reports.dismissed') });
      setResolveDialogOpen(false);
      fetchReports();
    } catch (e: any) {
      toast({ title: t('common.error'), description: e.message, variant: 'destructive' });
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
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{t('admin.reports.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('admin.reports.description')}</p>
      </div>

      <div className="flex items-center gap-4">
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === 'all' ? '' : v); setPage(1); }}>
          <SelectTrigger className="w-40">
            <Filter className="h-4 w-4 mr-2" />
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
        <span className="text-sm text-muted-foreground">
          {t('admin.common.total')}: {total}
        </span>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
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
                    {Array.from({ length: 6 }).map((__, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-20" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    {t('admin.common.noResults')}
                  </TableCell>
                </TableRow>
              ) : (
                reports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={report.profiles?.avatar_url || undefined} />
                          <AvatarFallback className="text-xs">{report.profiles?.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm">{report.profiles?.username || '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{report.target_type}</Badge></TableCell>
                    <TableCell className="text-sm">{report.reason}</TableCell>
                    <TableCell>
                      <Badge variant={statusColors[report.status] as any || 'secondary'} className="text-xs">
                        {report.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(report.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      {report.status === 'open' || report.status === 'reviewing' ? (
                        <div className="flex items-center justify-end gap-1">
                          <Button size="sm" variant="default" onClick={() => openResolveDialog(report, 'resolved')}>
                            <CheckCircle className="h-3.5 w-3.5 mr-1" />
                            {t('admin.reports.resolve')}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => openResolveDialog(report, 'dismissed')}>
                            <XCircle className="h-3.5 w-3.5 mr-1" />
                            {t('admin.reports.dismiss')}
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">{report.admin_note || '—'}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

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
