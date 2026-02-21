import { Outlet } from 'react-router'
import { AdminProtectedRoute } from '@/components/AdminProtectedRoute'
import { AppShellLayout } from '@/components/app-shell'
export default function AdminLayout() {
  return (
    <AdminProtectedRoute>
      <AppShellLayout><Outlet /></AppShellLayout>
    </AdminProtectedRoute>
  )
}
