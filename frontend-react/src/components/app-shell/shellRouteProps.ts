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

/**
 * Returns the parent path (pathnameNormalized) for Back button, or null if current page
 * is a section root / list where Back should not be shown.
 * Back = semantic "up" in app hierarchy (e.g. article → articles list), not browser history.
 */
export function getBackTarget(pathnameNormalized: string): string | null {
  const base = pathnameNormalized.replace(/\/$/, '') || '/community'
  if (base === '/community' || base === '/community/') return null
  // Section roots: no Back
  if (
    base === '/community/articles' ||
    base === '/community/posts' ||
    base === '/community/discussions' ||
    base === '/community/blogs' ||
    base === '/community/channels' ||
    base === '/community/collections' ||
    base === '/community/settings' ||
    base === '/community/notifications' ||
    base === '/community/bookmarks' ||
    base === '/community/drafts' ||
    base === '/community/reading-list' ||
    base === '/community/feed-settings' ||
    base === '/community/search' ||
    base === '/community/for-you' ||
    base === '/community/trending' ||
    base === '/community/more'
  )
    return null
  // Detail / create / edit: parent section
  if (base.startsWith('/community/articles/')) {
    // Return custom state if the state indicates we came from news
    // Note: getBackTarget is purely path-based, but we can't read state here easily.
    // However, ArticlePage passes a fallback navigation anyway. We'll handle it there.
    return '/community/articles'
  }
  if (base.startsWith('/community/posts/')) return '/community/posts'
  if (base.startsWith('/community/discussions/')) return '/community/discussions'
  if (base.startsWith('/community/blogs/')) return '/community/posts'
  if (base.startsWith('/community/channels/')) return '/community/posts'
  if (base.startsWith('/community/collections/')) return '/community/collections'
  if (base.startsWith('/community/settings/')) return '/community'
  if (base.startsWith('/community/hubs/')) return '/community'
  if (base.startsWith('/community/profile/')) return '/community'
  if (base.startsWith('/community/more/')) return '/community/more'
  return null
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
