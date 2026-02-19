import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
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

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/admin/users')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <p className="text-muted-foreground text-sm">{profile.id}</p>
      </div>

      {/* Profile card */}
      <Card>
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
        <Card>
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
                  <Badge variant={data.subscription.status === 'active' ? 'default' : 'secondary'}>
                    {(() => {
                      const key = `admin.users.subscriptionStatus.${data.subscription.status}`;
                      const label = t(key);
                      return label !== key ? label : data.subscription.status;
                    })()}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('admin.users.periodEnd')}</span>
                  <span>{new Date(data.subscription.period_end).toLocaleDateString()}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t('admin.users.noSubscription')}</p>
            )}
          </CardContent>
        </Card>

        {/* Ban history */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('admin.users.banHistory')}</CardTitle>
          </CardHeader>
          <CardContent>
            {data.bans.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('admin.users.noBans')}</p>
            ) : (
              <div className="space-y-3">
                {data.bans.map((ban) => (
                  <div key={ban.id} className="text-sm border rounded-lg p-3 space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={ban.is_active ? 'destructive' : 'secondary'}>
                        {ban.is_active ? t('admin.users.activeBan') : t('admin.users.expired')}
                      </Badge>
                      <span className="text-muted-foreground text-xs">
                        {new Date(ban.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p>{ban.reason}</p>
                    {ban.expires_at && (
                      <p className="text-xs text-muted-foreground">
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
      {data.payments.length > 0 && (
        <div>
          <h3 className="text-base font-semibold mb-3">{t('admin.users.payments')}</h3>
          <div className="rounded-lg border overflow-x-auto">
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
                {data.payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.amount} {p.currency?.toUpperCase()}</TableCell>
                    <TableCell>
                      <Badge variant={p.status === 'succeeded' ? 'default' : 'secondary'}>
                      {p.status === 'succeeded' ? t('admin.finance.statusSucceeded') : p.status === 'pending' ? t('admin.finance.statusPending') : p.status === 'failed' ? t('admin.finance.statusFailed') : p.status}
                    </Badge>
                    </TableCell>
                    <TableCell>{p.billing_period || '—'}</TableCell>
                    <TableCell className="text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Articles */}
      {data.articles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('admin.users.articles')} ({data.articles.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.articles.map((a) => (
                <div key={a.id} className="flex items-center justify-between text-sm border rounded-lg p-3">
                  <span className="font-medium truncate flex-1">{a.title}</span>
                  <div className="flex items-center gap-2 ml-4">
                    {a.moderation_status !== 'approved' && (
                      <Badge variant="outline">
                        {a.moderation_status === 'pending_review' ? t('admin.content.statusPending') : a.moderation_status === 'rejected' ? t('admin.content.statusRejected') : a.moderation_status}
                      </Badge>
                    )}
                    <span className="text-muted-foreground text-xs">{t('admin.users.viewsCount', { count: String(a.views || 0) })}</span>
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
