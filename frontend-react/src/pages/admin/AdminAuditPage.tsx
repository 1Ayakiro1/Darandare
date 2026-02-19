import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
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

  const sourceColors: Record<string, string> = {
    admin: 'default',
    subscription: 'secondary',
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="rounded-lg border overflow-x-auto">
        <div className="divide-y">
            {loading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="flex-1 space-y-1">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-4 w-24" />
                </div>
              ))
            ) : logs.length === 0 ? (
              <div className="text-center text-muted-foreground py-12">
                {t('admin.common.noResults')}
              </div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="flex items-start gap-4 p-4 hover:bg-accent/30 transition-colors">
                  <Avatar className="h-8 w-8 mt-0.5">
                    <AvatarImage src={log.profiles?.avatar_url || undefined} />
                    <AvatarFallback className="text-xs">{log.profiles?.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{log.profiles?.username || log.admin_id || log.actor_id || '—'}</span>
                      <Badge variant={sourceColors[log.source || 'admin'] as any} className="text-xs">
                        {(() => {
                          const label = t(`admin.audit.actions.${log.action}` as any);
                          return (label && !label.startsWith('admin.audit')) ? label : log.action;
                        })()}
                      </Badge>
                      {log.source && (
                        <Badge variant="outline" className="text-xs">
                          {(() => {
                            const label = t(`admin.audit.sources.${log.source}` as any);
                            return (label && !label.startsWith('admin.audit')) ? label : log.source;
                          })()}
                        </Badge>
                      )}
                    </div>
                    {log.target_type && (
                      <p className="text-xs text-muted-foreground">
                        {(() => {
                          const label = t(`admin.audit.targetTypes.${log.target_type}` as any);
                          const typeLabel = (label && !label.startsWith('admin.audit')) ? label : log.target_type;
                          return <>{typeLabel}: {log.target_id?.slice(0, 8) || '—'}</>;
                        })()}
                      </p>
                    )}
                    {log.ip_address && (
                      <p className="text-xs text-muted-foreground">{t('admin.audit.ipLabel')}: {log.ip_address}</p>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
      </div>

      <div className="flex items-center justify-center gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          {t('admin.common.prev')}
        </Button>
        <span className="text-sm text-muted-foreground">{t('admin.common.page')} {page}</span>
        <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)} disabled={logs.length < 30}>
          {t('admin.common.next')}
        </Button>
      </div>
    </div>
  );
}
