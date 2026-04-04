import { useAdminRole } from '@/hooks/useAdminRole'
import InDevelopmentPage from '@/pages/InDevelopmentPage'

interface ProtectedSectionProps {
  children: React.ReactNode
  /** Если true, раздел доступен только админам */
  adminOnly?: boolean
}

export function ProtectedSection({ children, adminOnly = false }: ProtectedSectionProps) {
  const { isAdmin } = useAdminRole()

  // Если раздел только для админов, а пользователь не админ
  if (adminOnly && !isAdmin) {
    return <InDevelopmentPage />
  }

  // Иначе показываем контент
  return <>{children}</>
}
