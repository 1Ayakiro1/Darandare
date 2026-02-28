import type { AppShellSectionId } from './constants'
import { getSectionFromPath } from './constants'
import { normalizeCommunityPathname } from '@/lib/realms'

export interface ShellRouteProps {
  pathname: string
  pathnameNormalized: string
  search: string
  section: AppShellSectionId
  isSettingsPage: boolean
  isAdmin: boolean
}

export function getShellRouteProps(pathname: string, search: string): ShellRouteProps {
  const pathnameNormalized = normalizeCommunityPathname(pathname)
  return {
    pathname,
    pathnameNormalized,
    search: search ?? '',
    section: getSectionFromPath(pathname),
    isSettingsPage:
      pathnameNormalized === '/community/settings' || pathnameNormalized.startsWith('/community/settings/'),
    isAdmin: pathname.startsWith('/admin'),
  }
}
