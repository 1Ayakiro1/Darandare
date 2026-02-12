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
    const fetchCounts = () => {
      adminPanelApi<DashboardStats>('dashboard.stats')
        .then((stats) => {
          setPendingCount(stats.pendingModeration || 0);
          setReportsCount(stats.openReports || 0);
        })
        .catch(() => {});
    };

    fetchCounts();
    const interval = setInterval(fetchCounts, 60_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <div className="flex flex-1">
        <SidebarProvider defaultOpen={true}>
          <AdminSidebar pendingCount={pendingCount} reportsCount={reportsCount} />
          <SidebarInset className="flex flex-col min-w-0">
            <header className="flex h-10 sm:h-12 shrink-0 items-center gap-2 border-b border-border/40 px-3 sm:px-4">
              <SidebarTrigger className="-ml-1 h-7 w-7 sm:h-8 sm:w-8" />
              <Separator orientation="vertical" className="mr-1.5 sm:mr-2 h-4" />
              <AdminBreadcrumb />
            </header>
            <main className="flex-1 overflow-auto p-3 sm:p-4 md:p-6">
              <Outlet />
            </main>
          </SidebarInset>
        </SidebarProvider>
      </div>
    </div>
  );
}
