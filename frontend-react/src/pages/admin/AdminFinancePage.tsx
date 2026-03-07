import { useEffect, useState, useCallback } from 'react';
import { CurrencyDollar, TrendUp, CreditCard, Calendar } from '@phosphor-icons/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { useAppShell } from '@/components/app-shell';
import { AdminHeaderTotal } from '@/components/admin/AdminHeaderTotal';
import type { AdminPayment, FinanceStats } from '@/types/admin';

export default function AdminFinancePage() {
  const { t } = useTranslation();
  const { setRightActions } = useAppShell();
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [stats, setStats] = useState<FinanceStats | null>(null);
  const [loading, setLoading] = useState(true);

  const formatRub = (amount: number) =>
    new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(amount);

  useEffect(() => {
    adminPanelApi<FinanceStats>('finance.stats').then(setStats).catch(console.error);
  }, []);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminPanelApi<{ payments: AdminPayment[]; total: number }>(
        'finance.list',
        { page, limit: 20 }
      );
      setPayments(data.payments);
      setTotal(data.total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  useEffect(() => {
    setRightActions(<AdminHeaderTotal total={total} />);
    return () => setRightActions(null);
  }, [total, setRightActions]);

  const totalPages = Math.ceil(total / 20);

  const cardStyle = 'border-0 shadow-none bg-surface-subtle';

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Stats cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className={cardStyle}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t('admin.finance.totalRevenue')}</CardTitle>
            <CurrencyDollar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats ? formatRub(stats.totalRevenue) : <Skeleton className="h-8 w-24" />}</div>
          </CardContent>
        </Card>
        <Card className={cardStyle}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t('admin.finance.monthRevenue')}</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats ? formatRub(stats.thisMonthRevenue) : <Skeleton className="h-8 w-24" />}</div>
          </CardContent>
        </Card>
        <Card className={cardStyle}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t('admin.finance.weekRevenue')}</CardTitle>
            <TrendUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats ? formatRub(stats.thisWeekRevenue) : <Skeleton className="h-8 w-24" />}</div>
          </CardContent>
        </Card>
        <Card className={cardStyle}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t('admin.finance.totalPayments')}</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats ? stats.totalPayments : <Skeleton className="h-8 w-12" />}</div>
          </CardContent>
        </Card>
      </div>

      <h2 className="text-base font-semibold">{t('admin.finance.allPayments')}</h2>

      <div className="rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('admin.finance.user')}</TableHead>
              <TableHead>{t('admin.finance.amount')}</TableHead>
              <TableHead>{t('admin.finance.status')}</TableHead>
              <TableHead>{t('admin.finance.period')}</TableHead>
              <TableHead>{t('admin.finance.date')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                </TableRow>
              ))
            ) : payments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                  {t('admin.common.noResults')}
                </TableCell>
              </TableRow>
            ) : (
              payments.map((p) => (
                <TableRow key={p.id} className="hover:bg-accent/50">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={p.profiles?.avatar_url || undefined} />
                        <AvatarFallback>{p.profiles?.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{p.profiles?.username || '—'}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm font-medium">
                    {p.currency === 'rub' ? formatRub(p.amount) : `${p.amount} ${p.currency?.toUpperCase() || ''}`}
                  </TableCell>
                  <TableCell>
                    <Badge variant={p.status === 'succeeded' ? 'secondary' : p.status === 'pending' ? 'outline' : 'destructive'}>
                      {p.status === 'succeeded' ? t('admin.finance.statusSucceeded') : p.status === 'pending' ? t('admin.finance.statusPending') : p.status === 'failed' ? t('admin.finance.statusFailed') : p.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{p.billing_period || '—'}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</TableCell>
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
  );
}
