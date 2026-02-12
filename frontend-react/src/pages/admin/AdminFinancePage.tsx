import { useEffect, useState, useCallback } from 'react';
import { DollarSign, TrendingUp, CreditCard, Calendar } from 'lucide-react';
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
import type { AdminPayment, FinanceStats } from '@/types/admin';

export default function AdminFinancePage() {
  const { t } = useTranslation();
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

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{t('admin.finance.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('admin.finance.description')}</p>
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t('admin.finance.totalRevenue')}</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats ? formatRub(stats.totalRevenue) : <Skeleton className="h-8 w-24" />}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t('admin.finance.monthRevenue')}</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats ? formatRub(stats.thisMonthRevenue) : <Skeleton className="h-8 w-24" />}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t('admin.finance.weekRevenue')}</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats ? formatRub(stats.thisWeekRevenue) : <Skeleton className="h-8 w-24" />}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t('admin.finance.totalPayments')}</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats ? stats.totalPayments : <Skeleton className="h-8 w-12" />}</div>
          </CardContent>
        </Card>
      </div>

      {/* Payments table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('admin.finance.allPayments')}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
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
                    {Array.from({ length: 5 }).map((__, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-20" /></TableCell>
                    ))}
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
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={p.profiles?.avatar_url || undefined} />
                          <AvatarFallback className="text-xs">{p.profiles?.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm">{p.profiles?.username || '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{p.amount} {p.currency?.toUpperCase()}</TableCell>
                    <TableCell>
                      <Badge variant={p.status === 'succeeded' ? 'default' : p.status === 'pending' ? 'outline' : 'secondary'} className="text-xs">
                        {p.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{p.billing_period || '—'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</TableCell>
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
    </div>
  );
}
