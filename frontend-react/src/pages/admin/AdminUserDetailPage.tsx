import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { ArrowLeft } from '@phosphor-icons/react';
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
import { useAppShell } from '@/components/app-shell/AppShellContext';
import type { AdminUserDetail } from '@/types/admin';

export default function AdminUserDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { setPageTitle } = useAppShell();
  const [data, setData] = useState<AdminUserDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    adminPanelApi<AdminUserDetail>('users.view', { user_id: id })
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (data?.profile?.username) setPageTitle(data.profile.username);
    return () => setPageTitle(null);
  }, [data?.profile?.username, setPageTitle]);

  if (loading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!data?.profile) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">{t('admin.common.noResults')}</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate('/admin/users')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          {t('admin.common.back')}
        </Button>
      </div>
    );
  }

  const profile = data.profile;

  const formatRub = (amount: number) =>
    new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(amount);

  const cardStyle = 'border-0 shadow-none bg-surface-subtle';

  const formatDateSafe = (value: string | undefined | null) => {
    if (!value) return '—';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString();
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/admin/users')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <p className="text-muted-foreground text-sm">{profile.id}</p>
      </div>

      {/* Profile card */}
      <Card className={cardStyle}>
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={profile.avatar_url || undefined} />
              <AvatarFallback className="text-lg">{profile.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <p className="text-lg font-medium">{profile.username}</p>
                <Badge variant="outline">
                {(() => {
                  const key = `admin.roles.${profile.role}`;
                  const label = t(key);
                  return label !== key ? label : profile.role;
                })()}
              </Badge>
                {profile.blocked && <Badge variant="destructive">{t('admin.users.banned')}</Badge>}
              </div>
              {profile.nickname && <p className="text-sm text-muted-foreground">{profile.nickname}</p>}
              <p className="text-sm text-muted-foreground">
                {t('admin.users.joined')}: {new Date(profile.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Subscription */}
        <Card className={cardStyle}>
          <CardHeader>
            <CardTitle className="text-base">{t('admin.users.subscription')}</CardTitle>
          </CardHeader>
          <CardContent>
            {data.subscription ? (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('admin.users.plan')}</span>
                  <span className="font-medium">
                    {(() => {
                      const key = `admin.users.plans.${data.subscription.plan}`;
                      const label = t(key);
                      return label !== key ? label : data.subscription.plan;
                    })()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('admin.users.status')}</span>
                  <Badge variant={data.subscription.status === 'active' ? 'secondary' : 'outline'}>
                    {(() => {
                      const key = `admin.users.subscriptionStatus.${data.subscription.status}`;
                      const label = t(key);
                      return label !== key ? label : data.subscription.status;
                    })()}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('admin.users.periodEnd')}</span>
                  <span>{formatDateSafe(data.subscription.period_end)}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t('admin.users.noSubscription')}</p>
            )}
          </CardContent>
        </Card>

        {/* Ban history */}
        <Card className={cardStyle}>
          <CardHeader>
            <CardTitle className="text-base">{t('admin.users.banHistory')}</CardTitle>
          </CardHeader>
          <CardContent>
            {data.bans.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('admin.users.noBans')}</p>
            ) : (
              <div className="space-y-3">
                {data.bans.map((ban) => (
                  <div key={ban.id} className="text-sm rounded-lg border border-border/60 p-3 space-y-1">
                    <div className="flex flex-nowrap items-center gap-2">
                      <Badge variant={ban.is_active ? 'destructive' : 'secondary'}>
                        {ban.is_active ? t('admin.users.activeBan') : t('admin.users.expired')}
                      </Badge>
                      <span className="text-sm text-muted-foreground shrink-0">
                        {new Date(ban.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p>{ban.reason}</p>
                    {ban.expires_at && (
                      <p className="text-sm text-muted-foreground">
                        {t('admin.users.expiresAt')}: {new Date(ban.expires_at).toLocaleString()}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payments */}
      <div>
        <h3 className="text-base font-semibold">{t('admin.users.payments')}</h3>
        <div className="rounded-lg border overflow-x-auto mt-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('admin.finance.amount')}</TableHead>
                <TableHead>{t('admin.finance.status')}</TableHead>
                <TableHead>{t('admin.finance.period')}</TableHead>
                <TableHead>{t('admin.finance.date')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.payments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                    {t('admin.common.noResults')}
                  </TableCell>
                </TableRow>
              ) : (
                data.payments.map((p) => (
                  <TableRow key={p.id} className="hover:bg-accent/50">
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
      </div>

      {/* Articles */}
      {data.articles.length > 0 && (
        <Card className={cardStyle}>
          <CardHeader>
            <CardTitle className="text-base">{t('admin.users.articles')} ({data.articles.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.articles.map((a) => (
                <div key={a.id} className="flex flex-nowrap items-center justify-between gap-2 text-sm rounded-lg border border-border/60 p-3">
                  <span className="font-medium truncate min-w-0 flex-1">{a.title}</span>
                  <div className="flex flex-nowrap items-center gap-2 shrink-0">
                    {a.moderation_status !== 'approved' && (
                      <Badge variant="outline">
                        {a.moderation_status === 'pending_review' ? t('admin.content.statusPending') : a.moderation_status === 'rejected' ? t('admin.content.statusRejected') : a.moderation_status}
                      </Badge>
                    )}
                    <span className="text-sm text-muted-foreground">{t('admin.users.viewsCount', { count: String(a.views || 0) })}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
