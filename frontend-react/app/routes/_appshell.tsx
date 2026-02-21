import { Outlet } from 'react-router'
import { AppShellLayout } from '@/components/app-shell'
export default function AppShellLayoutRoute() {
  return <AppShellLayout><Outlet /></AppShellLayout>
}
