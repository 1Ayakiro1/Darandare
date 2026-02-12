import { Outlet } from 'react-router-dom';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { AdminSidebar } from './AdminSidebar';
import { AdminBreadcrumb } from './AdminBreadcrumb';
import { SiteHeader } from '@/components/SiteHeader';
import { Separator } from '@/components/ui/separator';
import { useEffect, useState } from 'react';
import { adminPanelApi } from '@/api/adminPanel';
import type { DashboardStats } from '@/types/admin';

export function AdminLayout() {
  const [pendingCount, setPendingCount] = useState(0);
  const [reportsCount, setReportsCount] = useState(0);

  useEffect(() => {
    // Fetch sidebar badge counts
    const fetchCounts = () => {
      adminPanelApi<DashboardStats>('dashboard.stats')
        .then((stats) => {
          setPendingCount(stats.pendingModeration || 0);
          setReportsCount(stats.openReports || 0);
        })
        .catch(() => {});
    };

    fetchCounts();

    // Refresh counts every 60 seconds
    const interval = setInterval(fetchCounts, 60_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      {/* Sidebar sits below the header by using a wrapper with top offset */}
      <div
        className="flex flex-1"
        style={{ '--admin-header-h': '3.5rem' } as React.CSSProperties}
      >
        <SidebarProvider defaultOpen={true}>
          <AdminSidebar pendingCount={pendingCount} reportsCount={reportsCount} />
          <SidebarInset>
            <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border/40 px-4">
              <SidebarTrigger className="-ml-1" />
              <Separator orientation="vertical" className="mr-2 h-4" />
              <AdminBreadcrumb />
            </header>
            <main className="flex-1 overflow-auto p-4 md:p-6">
              <Outlet />
            </main>
          </SidebarInset>
        </SidebarProvider>
      </div>
    </div>
  );
}
