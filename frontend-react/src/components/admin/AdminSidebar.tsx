import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  ShieldCheck,
  FileText,
  AlertTriangle,
  DollarSign,
  ScrollText,
  Newspaper,
  Bell,
  MessageSquare,
  Settings,
  ListChecks,
  ClipboardCheck,
} from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';
import { useAdminRole } from '@/hooks/useAdminRole';
import { useTranslation } from '@/hooks/useTranslation';
import { Badge } from '@/components/ui/badge';

interface NavItem {
  label: string;
  icon: React.ElementType;
  path: string;
  badge?: number;
  level: 'owner' | 'admin' | 'moderator';
}

interface NavGroup {
  label: string;
  level: 'owner' | 'admin' | 'moderator';
  items: NavItem[];
}

export function AdminSidebar({ pendingCount = 0, reportsCount = 0 }: { pendingCount?: number; reportsCount?: number }) {
  const { t } = useTranslation();
  const { canAccess } = useAdminRole();
  const location = useLocation();
  const navigate = useNavigate();
  const { state: sidebarState } = useSidebar();

  const navGroups: NavGroup[] = [
    {
      label: t('admin.nav.overview'),
      level: 'moderator',
      items: [
        { label: t('admin.nav.dashboard'), icon: LayoutDashboard, path: '/admin/dashboard', level: 'moderator' },
      ],
    },
    {
      label: t('admin.nav.management'),
      level: 'moderator',
      items: [
        { label: t('admin.nav.users'), icon: Users, path: '/admin/users', level: 'moderator' },
        { label: t('admin.nav.subscriptions'), icon: CreditCard, path: '/admin/subscriptions', level: 'admin' },
        { label: t('admin.nav.moderation'), icon: ClipboardCheck, path: '/admin/moderation', badge: pendingCount, level: 'moderator' },
        { label: t('admin.nav.content'), icon: FileText, path: '/admin/content', level: 'moderator' },
        { label: t('admin.nav.reports'), icon: AlertTriangle, path: '/admin/reports', badge: reportsCount, level: 'moderator' },
      ],
    },
    {
      label: t('admin.nav.analytics'),
      level: 'admin',
      items: [
        { label: t('admin.nav.finance'), icon: DollarSign, path: '/admin/finance', level: 'admin' },
        { label: t('admin.nav.audit'), icon: ScrollText, path: '/admin/audit', level: 'admin' },
      ],
    },
    {
      label: t('admin.nav.communication'),
      level: 'moderator',
      items: [
        { label: t('admin.nav.news'), icon: Newspaper, path: '/admin/news', level: 'admin' },
        { label: t('admin.nav.notifications'), icon: Bell, path: '/admin/notifications', level: 'admin' },
        { label: t('admin.nav.feedback'), icon: MessageSquare, path: '/admin/feedback', level: 'moderator' },
      ],
    },
    {
      label: t('admin.nav.system'),
      level: 'admin',
      items: [
        { label: t('admin.nav.settings'), icon: Settings, path: '/admin/settings', level: 'owner' },
        { label: t('admin.nav.tasks'), icon: ListChecks, path: '/admin/tasks', level: 'moderator' },
      ],
    },
  ];

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <Sidebar
      collapsible="icon"
      className="border-r border-border/50 !top-[3.5rem] !h-[calc(100svh-3.5rem)] sm:!top-[4rem] sm:!h-[calc(100svh-4rem)]"
    >
      <SidebarHeader className="px-4 py-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary shrink-0" />
          {sidebarState === 'expanded' && (
            <span className="font-semibold text-sm">{t('admin.title')}</span>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent>
        {navGroups.map((group) => {
          if (!canAccess(group.level)) return null;
          const visibleItems = group.items.filter((item) => canAccess(item.level));
          if (visibleItems.length === 0) return null;

          return (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleItems.map((item) => (
                    <SidebarMenuItem key={item.path}>
                      <SidebarMenuButton
                        onClick={() => navigate(item.path)}
                        isActive={isActive(item.path)}
                        tooltip={item.label}
                        className={isActive(item.path) ? 'bg-primary/10 text-primary hover:bg-primary/15' : 'hover:bg-surface-hover'}
                      >
                        <item.icon className="h-4 w-4" />
                        <span>{item.label}</span>
                        {item.badge ? (
                          <Badge className="ml-auto h-5 min-w-[20px] px-1.5 text-[10px] font-semibold bg-primary/15 text-primary border-0">
                            {item.badge}
                          </Badge>
                        ) : null}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>
      <SidebarFooter className="px-4 py-3 text-xs text-muted-foreground">
        {sidebarState === 'expanded' && (
          <span>Aetheris Admin v1.0</span>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
