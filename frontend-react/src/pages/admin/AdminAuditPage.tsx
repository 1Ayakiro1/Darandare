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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { adminPanelApi } from '@/api/adminPanel';
import { useTranslation } from '@/hooks/useTranslation';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { MOBILE_BREAKPOINT } from '@/lib/constants';
import type { AdminAuditLog } from '@/types/admin';

const idContentClass = 'font-mono text-xs max-w-[320px] break-all';

/** System actors (e.g. payment webhooks) — show localized name, not "User". */
const SYSTEM_ACTOR_KEYS: Record<string, string> = {
  yookassa: 'admin.audit.actorYookassa',
};

function getActorDisplay(log: AdminAuditLog): { label: string; idForTooltip: string | null } {
  if (log.profiles?.username) {
    return { label: log.profiles.username, idForTooltip: null };
  }
  const rawId = log.admin_id || log.actor_id || null;
  if (!rawId) return { label: '—', idForTooltip: null };
  const systemKey = SYSTEM_ACTOR_KEYS[rawId.toLowerCase()];
  if (systemKey) {
    return { label: systemKey, idForTooltip: null };
  }
  return { label: 'admin.audit.userLabel', idForTooltip: rawId };
}

export default function AdminAuditPage() {
  const { t } = useTranslation();
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT);
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const LIMIT = 30;
  /** When backend doesn't return total, cap max page to avoid infinite pagination. */
  const MAX_PAGE_WHEN_TOTAL_UNKNOWN = 500;
  const [total, setTotal] = useState<number | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminPanelApi<{ logs: AdminAuditLog[]; total?: number }>('audit.list', {
        page,
        limit: LIMIT,
      });
      setLogs(data.logs ?? []);
      setTotal(data.total != null ? data.total : null);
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

  const totalPages =
    total != null ? Math.max(1, Math.ceil(total / LIMIT)) : null;
  const hasMore =
    totalPages != null
      ? page < totalPages
      : logs.length >= LIMIT && page < MAX_PAGE_WHEN_TOTAL_UNKNOWN;

  return (
    <TooltipProvider delayDuration={200}>
    <div className="space-y-4 sm:space-y-6">
      <div className="rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="whitespace-nowrap">{t('admin.audit.actor')}</TableHead>
              <TableHead className="whitespace-nowrap">{t('admin.audit.action')}</TableHead>
              <TableHead className="whitespace-nowrap">{t('admin.audit.source')}</TableHead>
              <TableHead className="whitespace-nowrap">{t('admin.audit.details')}</TableHead>
              <TableHead className="whitespace-nowrap">{t('admin.audit.date')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell className="whitespace-nowrap"><Skeleton className="h-8 w-32" /></TableCell>
                  <TableCell className="whitespace-nowrap"><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell className="whitespace-nowrap"><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell className="whitespace-nowrap"><Skeleton className="h-4 w-40" /></TableCell>
                  <TableCell className="whitespace-nowrap"><Skeleton className="h-4 w-24" /></TableCell>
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
                  <TableCell className="whitespace-nowrap">
                    {(() => {
                      const { label, idForTooltip } = getActorDisplay(log);
                      const displayText = label === '—' ? '—' : label.startsWith('admin.') ? t(label) : label;
                      const fallbackLetter = label === '—' ? '?' : (displayText === '—' ? '?' : displayText.slice(0, 1).toUpperCase());
                      return (
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8 shrink-0">
                            <AvatarImage src={log.profiles?.avatar_url || undefined} />
                            <AvatarFallback>{fallbackLetter}</AvatarFallback>
                          </Avatar>
                          {label === '—' ? (
                            <p className="font-medium text-sm text-muted-foreground">—</p>
                          ) : idForTooltip != null ? (
                            isMobile ? (
                              <Popover>
                                <PopoverTrigger asChild>
                                  <p className="font-medium text-sm cursor-pointer underline decoration-dotted underline-offset-2">
                                    {displayText}
                                  </p>
                                </PopoverTrigger>
                                <PopoverContent side="top" className={idContentClass}>
                                  {idForTooltip}
                                </PopoverContent>
                              </Popover>
                            ) : (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <p className="font-medium text-sm cursor-help underline decoration-dotted underline-offset-2">
                                    {displayText}
                                  </p>
                                </TooltipTrigger>
                                <TooltipContent side="top" className={idContentClass}>
                                  {idForTooltip}
                                </TooltipContent>
                              </Tooltip>
                            )
                          ) : (
                            <p className="font-medium text-sm">{displayText}</p>
                          )}
                        </div>
                      );
                    })()}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge variant={sourceVariants[log.source || 'admin'] || 'secondary'} className="whitespace-nowrap">
                      {getActionLabel(log.action)}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {log.source ? (
                      <Badge variant="outline" className="whitespace-nowrap">
                        {getSourceLabel(log.source)}
                      </Badge>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    <span className="inline-block whitespace-nowrap">
                      {log.target_type && (
                        log.target_id ? (
                          isMobile ? (
                            <Popover>
                              <PopoverTrigger asChild>
                                <span className="cursor-pointer underline decoration-dotted underline-offset-2">
                                  {getTargetTypeLabel(log.target_type)}
                                </span>
                              </PopoverTrigger>
                              <PopoverContent side="top" className={idContentClass}>
                                {log.target_id}
                              </PopoverContent>
                            </Popover>
                          ) : (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="cursor-help underline decoration-dotted underline-offset-2">
                                  {getTargetTypeLabel(log.target_type)}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent side="top" className={idContentClass}>
                                {log.target_id}
                              </TooltipContent>
                            </Tooltip>
                          )
                        ) : (
                          <span>{getTargetTypeLabel(log.target_type)}</span>
                        )
                      )}
                      {log.target_type && log.ip_address && ' · '}
                      {log.ip_address && (
                        <span>{t('admin.audit.ipLabel')}: {log.ip_address}</span>
                      )}
                      {!log.target_type && !log.ip_address && '—'}
                    </span>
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
          {totalPages != null && ` / ${totalPages}`}
        </span>
        <Button variant="outline" size="sm" disabled={!hasMore} onClick={() => setPage((p) => p + 1)}>
          {t('admin.common.next')}
        </Button>
      </div>
    </div>
    </TooltipProvider>
  );
}
