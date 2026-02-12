import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  FileText,
  MessageSquare,
  CreditCard,
  AlertTriangle,
  ClipboardCheck,
  DollarSign,
  TrendingUp,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { adminPanelApi } from '@/api/adminPanel';
import { useTranslation } from '@/hooks/useTranslation';
import { useAdminRole } from '@/hooks/useAdminRole';
import type { DashboardStats } from '@/types/admin';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface ChartDataPoint {
  date: string;
  revenue: number;
  users: number;
  articles: number;
  posts: number;
}

function StatCard({
  title,
  value,
  icon: Icon,
  description,
  trend,
  onClick,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  description?: string;
  trend?: string;
  onClick?: () => void;
}) {
  return (
    <Card
      className={`border border-border/60 bg-surface-subtle shadow-sm ${onClick ? 'cursor-pointer hover:border-primary/40 hover:shadow-primary/5 transition-all' : ''}`}
      onClick={onClick}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
        {trend && (
          <p className="text-xs text-green-500 flex items-center gap-1 mt-1">
            <TrendingUp className="h-3 w-3" /> {trend}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAdmin } = useAdminRole();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminPanelApi<DashboardStats>('dashboard.stats')
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));

    // Fetch chart data (admin+ only)
    if (isAdmin) {
      adminPanelApi<{ chartData: ChartDataPoint[] }>('dashboard.chart_data')
        .then((res) => setChartData(res.chartData || []))
        .catch(console.error);
    }
  }, [isAdmin]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('admin.dashboard.title')}</h1>
          <p className="text-muted-foreground">{t('admin.dashboard.description')}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
                <Skeleton className="mt-1 h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const formatRevenue = (amount: number) =>
    new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(amount);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('admin.dashboard.title')}</h1>
        <p className="text-muted-foreground">{t('admin.dashboard.description')}</p>
      </div>

      {/* Stats grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t('admin.dashboard.totalUsers')}
          value={stats.totalUsers}
          icon={Users}
          onClick={() => navigate('/admin/users')}
        />
        <StatCard
          title={t('admin.dashboard.activeSubscriptions')}
          value={stats.activeSubscriptions}
          icon={CreditCard}
          onClick={() => navigate('/admin/subscriptions')}
        />
        <StatCard
          title={t('admin.dashboard.totalRevenue')}
          value={formatRevenue(stats.totalRevenue)}
          icon={DollarSign}
          onClick={() => navigate('/admin/finance')}
        />
        <StatCard
          title={t('admin.dashboard.openReports')}
          value={stats.openReports}
          icon={AlertTriangle}
          onClick={() => navigate('/admin/reports')}
        />
        <StatCard
          title={t('admin.dashboard.totalArticles')}
          value={stats.totalArticles}
          icon={FileText}
          onClick={() => navigate('/admin/content')}
        />
        <StatCard
          title={t('admin.dashboard.totalPosts')}
          value={stats.totalPosts}
          icon={MessageSquare}
          onClick={() => navigate('/admin/content')}
        />
        <StatCard
          title={t('admin.dashboard.totalDiscussions')}
          value={stats.totalDiscussions}
          icon={MessageSquare}
        />
        <StatCard
          title={t('admin.dashboard.pendingModeration')}
          value={stats.pendingModeration}
          icon={ClipboardCheck}
          onClick={() => navigate('/admin/moderation')}
        />
      </div>

      {/* Charts */}
      {isAdmin && chartData.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Revenue chart */}
          <Card className="border border-border/60 bg-surface-subtle shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">{t('admin.dashboard.revenueChart')}</CardTitle>
              <CardDescription>{t('admin.dashboard.last30Days')}</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => new Date(v).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: 'var(--radius)',
                      fontSize: 12,
                    }}
                    labelFormatter={(v) => new Date(v).toLocaleDateString()}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="hsl(var(--primary))"
                    fillOpacity={1}
                    fill="url(#colorRevenue)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* User registrations chart */}
          <Card className="border border-border/60 bg-surface-subtle shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">{t('admin.dashboard.registrationsChart')}</CardTitle>
              <CardDescription>{t('admin.dashboard.last30Days')}</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => new Date(v).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: 'var(--radius)',
                      fontSize: 12,
                    }}
                    labelFormatter={(v) => new Date(v).toLocaleDateString()}
                  />
                  <Bar dataKey="users" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="articles" fill="hsl(var(--primary) / 0.5)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="posts" fill="hsl(var(--primary) / 0.3)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent users */}
      <Card className="border border-border/60 bg-surface-subtle shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">{t('admin.dashboard.recentUsers')}</CardTitle>
          <CardDescription>{t('admin.dashboard.recentUsersDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {stats.recentUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center gap-3 cursor-pointer hover:bg-accent/50 rounded-lg p-2 -m-2 transition-colors"
                onClick={() => navigate(`/admin/users/${user.id}`)}
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.avatar_url || undefined} />
                  <AvatarFallback>{user.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{user.username}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(user.created_at).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant="outline" className="text-xs">
                  {user.role}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
