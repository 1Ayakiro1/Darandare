import { useEffect, useState, useCallback } from 'react';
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
import { adminPanelApi } from '@/api/adminPanel';
import { useTranslation } from '@/hooks/useTranslation';
import type { AdminAuditLog } from '@/types/admin';

export default function AdminAuditPage() {
  const { t } = useTranslation();
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminPanelApi<{ logs: AdminAuditLog[] }>('audit.list', { page, limit: 30 });
      setLogs(data.logs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const sourceVariants: Record<string, 'secondary' | 'outline'> = {
    admin: 'secondary',
    subscription: 'secondary',
  };

  const getActionLabel = (action: string) => {
    const label = t(`admin.audit.actions.${action}` as any);
    return label && !label.startsWith('admin.audit') ? label : action;
  };

  const getSourceLabel = (source: string) => {
    const label = t(`admin.audit.sources.${source}` as any);
    return label && !label.startsWith('admin.audit') ? label : source;
  };

  const getTargetTypeLabel = (targetType: string) => {
    const label = t(`admin.audit.targetTypes.${targetType}` as any);
    return label && !label.startsWith('admin.audit') ? label : targetType;
  };

  const hasMore = logs.length >= 30;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('admin.audit.actor')}</TableHead>
              <TableHead>{t('admin.audit.action')}</TableHead>
              <TableHead>{t('admin.audit.source')}</TableHead>
              <TableHead>{t('admin.audit.details')}</TableHead>
              <TableHead>{t('admin.audit.date')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                </TableRow>
              ))
            ) : logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                  {t('admin.common.noResults')}
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id} className="hover:bg-accent/50">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={log.profiles?.avatar_url || undefined} />
                        <AvatarFallback>
                          {(log.profiles?.username || log.admin_id || log.actor_id || '?').slice(0, 1).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">
                          {log.profiles?.username || log.admin_id || log.actor_id || '—'}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={sourceVariants[log.source || 'admin'] || 'secondary'}>
                      {getActionLabel(log.action)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {log.source ? (
                      <Badge variant="outline">
                        {getSourceLabel(log.source)}
                      </Badge>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground min-w-0 max-w-[220px]">
                    <div className="flex flex-col gap-0.5">
                      {log.target_type && (
                        <span>
                          {getTargetTypeLabel(log.target_type)}: {log.target_id?.slice(0, 8) || '—'}
                        </span>
                      )}
                      {log.ip_address && (
                        <span>{t('admin.audit.ipLabel')}: {log.ip_address}</span>
                      )}
                      {!log.target_type && !log.ip_address && '—'}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-center gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          {t('admin.common.prev')}
        </Button>
        <span className="text-sm text-muted-foreground">
          {t('admin.common.page')} {page}
        </span>
        <Button variant="outline" size="sm" disabled={!hasMore} onClick={() => setPage((p) => p + 1)}>
          {t('admin.common.next')}
        </Button>
      </div>
    </div>
  );
}
