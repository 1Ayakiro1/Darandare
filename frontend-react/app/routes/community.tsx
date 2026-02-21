import { Outlet } from 'react-router'
import { AppShellLayout } from '@/components/app-shell'

export default function CommunityLayout() {
  return (
    <AppShellLayout>
      <Outlet />
    </AppShellLayout>
  )
}
