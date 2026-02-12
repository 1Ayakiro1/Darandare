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
  PanelLeft,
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
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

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
  const { state: sidebarState, toggleSidebar } = useSidebar();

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
      level: 'moderator',
      items: [
        { label: t('admin.nav.finance'), icon: DollarSign, path: '/admin/finance', level: 'owner' },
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
      level: 'moderator',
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
      className="border-r border-border/40 !top-[3.5rem] !h-[calc(100svh-3.5rem)] sm:!top-[4rem] sm:!h-[calc(100svh-4rem)]"
    >
      <SidebarHeader className="px-3 py-3 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:items-center">
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:justify-center">
          <ShieldCheck className="h-5 w-5 text-primary shrink-0" />
          {sidebarState === 'expanded' && (
            <span className="font-semibold text-sm tracking-tight">{t('admin.title')}</span>
          )}
        </div>
      </SidebarHeader>

      <Separator className="mx-3 w-auto group-data-[collapsible=icon]:mx-2" />

      <SidebarContent className="px-1 py-2 group-data-[collapsible=icon]:px-0">
        {navGroups.map((group) => {
          if (!canAccess(group.level)) return null;
          const visibleItems = group.items.filter((item) => canAccess(item.level));
          if (visibleItems.length === 0) return null;

          return (
            <SidebarGroup key={group.label} className="py-1">
              <SidebarGroupLabel className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground/70 px-3 mb-0.5">
                {group.label}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleItems.map((item) => {
                    const active = isActive(item.path);
                    return (
                      <SidebarMenuItem key={item.path}>
                        <SidebarMenuButton
                          onClick={() => navigate(item.path)}
                          isActive={active}
                          tooltip={item.label}
                          className={
                            active
                              ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                              : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50'
                          }
                        >
                          <item.icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                          {item.badge ? (
                            <Badge
                              variant="secondary"
                              className="ml-auto h-5 min-w-[20px] px-1.5 text-[10px] font-semibold rounded-full"
                            >
                              {item.badge}
                            </Badge>
                          ) : null}
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <Separator className="mx-3 w-auto group-data-[collapsible=icon]:mx-2" />

      <SidebarFooter className="px-3 py-2 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:items-center">
        <div className="flex items-center justify-between group-data-[collapsible=icon]:justify-center">
          {sidebarState === 'expanded' && (
            <span className="text-[10px] text-muted-foreground/50 font-mono">v1.0</span>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground/50 hover:text-muted-foreground"
            onClick={toggleSidebar}
          >
            <PanelLeft className="h-4 w-4" />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
