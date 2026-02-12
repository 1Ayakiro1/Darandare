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
  TrendingDown,
  ArrowUpRight,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface ChartDataPoint {
  date: string;
  revenue: number;
  users: number;
  articles: number;
  posts: number;
}

/* ── Stat Card ─────────────────────────────────────────────────── */

function StatCard({
  title,
  value,
  icon: Icon,
  description,
  trend,
  trendDirection,
  onClick,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  description?: string;
  trend?: string;
  trendDirection?: 'up' | 'down' | 'neutral';
  onClick?: () => void;
}) {
  return (
    <Card
      className={`transition-all duration-200 ${onClick ? 'cursor-pointer hover:shadow-md hover:border-primary/30 active:scale-[0.98]' : ''}`}
      onClick={onClick}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2 p-3 sm:p-6">
        <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className="rounded-md bg-muted/50 p-1.5 sm:p-2">
          <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent className="p-3 pt-0 sm:p-6 sm:pt-0">
        <div className="text-lg sm:text-2xl font-bold tracking-tight">{value}</div>
        <div className="flex items-center gap-1 mt-0.5 sm:mt-1">
          {trend && (
            <span
              className={`inline-flex items-center gap-0.5 text-[10px] sm:text-xs font-medium ${
                trendDirection === 'up'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : trendDirection === 'down'
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-muted-foreground'
              }`}
            >
              {trendDirection === 'up' ? (
                <TrendingUp className="h-3 w-3" />
              ) : trendDirection === 'down' ? (
                <TrendingDown className="h-3 w-3" />
              ) : null}
              {trend}
            </span>
          )}
          {description && (
            <span className="text-[10px] sm:text-xs text-muted-foreground">{description}</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/* ── Custom Recharts Tooltip ───────────────────────────────────── */

function ChartTooltipContent({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background px-3 py-2 shadow-md">
      <p className="text-xs font-medium text-muted-foreground mb-1">
        {new Date(label).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
      </p>
      {payload.map((entry: any, idx: number) => (
        <div key={idx} className="flex items-center gap-2 text-xs">
          <div className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="capitalize text-muted-foreground">{entry.name}:</span>
          <span className="font-medium">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

/* ── Main Dashboard ────────────────────────────────────────────── */

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAdmin, isOwner } = useAdminRole();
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
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{t('admin.dashboard.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('admin.dashboard.description')}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
                <Skeleton className="mt-2 h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card><CardContent className="pt-6"><Skeleton className="h-[240px]" /></CardContent></Card>
          <Card><CardContent className="pt-6"><Skeleton className="h-[240px]" /></CardContent></Card>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const formatRevenue = (amount: number) =>
    new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(amount);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{t('admin.dashboard.title')}</h2>
        <p className="text-sm text-muted-foreground">{t('admin.dashboard.description')}</p>
      </div>

      {/* Stat cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t('admin.dashboard.totalUsers')}
          value={stats.totalUsers.toLocaleString()}
          icon={Users}
          onClick={() => navigate('/admin/users')}
        />
        <StatCard
          title={t('admin.dashboard.activeSubscriptions')}
          value={stats.activeSubscriptions.toLocaleString()}
          icon={CreditCard}
          onClick={() => navigate('/admin/subscriptions')}
        />
        {isOwner && (
          <StatCard
            title={t('admin.dashboard.totalRevenue')}
            value={formatRevenue(stats.totalRevenue)}
            icon={DollarSign}
            onClick={() => navigate('/admin/finance')}
          />
        )}
        <StatCard
          title={t('admin.dashboard.openReports')}
          value={stats.openReports}
          icon={AlertTriangle}
          onClick={() => navigate('/admin/reports')}
        />
        <StatCard
          title={t('admin.dashboard.totalArticles')}
          value={stats.totalArticles.toLocaleString()}
          icon={FileText}
          onClick={() => navigate('/admin/content')}
        />
        <StatCard
          title={t('admin.dashboard.totalPosts')}
          value={stats.totalPosts.toLocaleString()}
          icon={MessageSquare}
          onClick={() => navigate('/admin/content')}
        />
        <StatCard
          title={t('admin.dashboard.totalDiscussions')}
          value={stats.totalDiscussions.toLocaleString()}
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
        <div className="grid gap-3 sm:gap-4 lg:grid-cols-7">
          {/* Revenue chart -- owner only, spans 4 cols */}
          {isOwner && (
            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle className="text-base">{t('admin.dashboard.revenueChart')}</CardTitle>
                <CardDescription>{t('admin.dashboard.last30Days')}</CardDescription>
              </CardHeader>
              <CardContent className="pl-2">
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="gradientRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="hsl(var(--border))"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v) => new Date(v).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      stroke="hsl(var(--muted-foreground))"
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      stroke="hsl(var(--muted-foreground))"
                      tickLine={false}
                      axisLine={false}
                      width={60}
                    />
                    <RechartsTooltip content={<ChartTooltipContent />} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name={t('admin.dashboard.revenueLabel') || 'Revenue'}
                      stroke="hsl(var(--primary))"
                      fillOpacity={1}
                      fill="url(#gradientRevenue)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Activity chart -- spans 3 cols (or full width if no revenue chart) */}
          <Card className={isOwner ? 'lg:col-span-3' : 'lg:col-span-7'}>
            <CardHeader>
              <CardTitle className="text-base">{t('admin.dashboard.registrationsChart')}</CardTitle>
              <CardDescription>{t('admin.dashboard.last30Days')}</CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={chartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => new Date(v).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    stroke="hsl(var(--muted-foreground))"
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    stroke="hsl(var(--muted-foreground))"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    width={30}
                  />
                  <RechartsTooltip content={<ChartTooltipContent />} />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
                  />
                  <Bar
                    dataKey="users"
                    name={t('admin.dashboard.usersLabel') || 'Users'}
                    fill="hsl(var(--primary))"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="articles"
                    name={t('admin.dashboard.articlesLabel') || 'Articles'}
                    fill="hsl(var(--primary) / 0.5)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="posts"
                    name={t('admin.dashboard.postsLabel') || 'Posts'}
                    fill="hsl(var(--primary) / 0.25)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent users */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">{t('admin.dashboard.recentUsers')}</CardTitle>
            <CardDescription>{t('admin.dashboard.recentUsersDesc')}</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => navigate('/admin/users')}
          >
            {t('admin.dashboard.viewAll') || 'View all'}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {stats.recentUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center gap-3 cursor-pointer hover:bg-muted/50 rounded-lg p-2 -mx-2 transition-colors"
                onClick={() => navigate(`/admin/users/${user.id}`)}
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.avatar_url || undefined} />
                  <AvatarFallback className="text-xs">{user.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{user.username}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(user.created_at).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant="outline" className="text-[10px] font-normal">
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
