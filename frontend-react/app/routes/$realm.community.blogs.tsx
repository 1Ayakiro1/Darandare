import { Outlet } from 'react-router'
import { useAdminRole } from '@/hooks/useAdminRole'
import InDevelopmentPage from '@/pages/InDevelopmentPage'

export default function BlogsLayout() {
  const { isModerator, isAdmin, isOwner, effectiveRole } = useAdminRole()
  
  // Checking for admin, owner, moderator, or developer
  const hasAccess = isModerator || isAdmin || isOwner || effectiveRole === 'developer' || effectiveRole === 'manager'
  
  if (!hasAccess) {
    return <InDevelopmentPage />
  }

  return <Outlet />
}

