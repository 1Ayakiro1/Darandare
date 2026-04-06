import { useAuthStore } from '@/stores/authStore';
import { getRoleByUuid } from '@/config/admins';

const OWNER_ROLES = ['owner', 'main_admin'];
const ADMIN_ROLES = ['owner', 'main_admin', 'admin', 'super_admin'];
const MOD_ROLES = [...ADMIN_ROLES, 'moderator'];

/**
 * Hook to check admin role and permissions.
 * Returns user's effective role and helper booleans.
 */
export function useAdminRole() {
  try {
    const user = useAuthStore((s) => s.user);

    // Если пользователя нет, возвращаем значения по умолчанию
    if (!user) {
      return {
        effectiveRole: '',
        isOwner: false,
        isAdmin: false,
        isModerator: false,
        canAccess: () => false,
      };
    }

    const dbRole = user?.role || '';
    const overrideRole = getRoleByUuid(user?.uuid) || '';
    const effectiveRole = MOD_ROLES.includes(dbRole) ? dbRole : overrideRole;

    const isOwner = OWNER_ROLES.includes(effectiveRole);
    const isAdmin = ADMIN_ROLES.includes(effectiveRole);
    const isModerator = MOD_ROLES.includes(effectiveRole);

    return {
      effectiveRole,
      isOwner,
      isAdmin,
      isModerator,
      /** Can this user access a section that requires the given minimum role level */
      canAccess: (level: 'owner' | 'admin' | 'moderator') => {
        switch (level) {
          case 'owner': return isOwner;
          case 'admin': return isAdmin;
          case 'moderator': return isModerator;
          default: return false;
        }
      },
    };
  } catch (error) {
    // Fallback for security context errors
    console.warn('useAdminRole fallback due to error:', error);
    return {
      effectiveRole: '',
      isOwner: false,
      isAdmin: false,
      isModerator: false,
      canAccess: () => false,
    };
  }
}
