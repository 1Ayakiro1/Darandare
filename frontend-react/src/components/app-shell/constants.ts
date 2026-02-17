/**
 * App shell: path and nav config for Community section.
 * Used by AppShellNav, TopBar title mapping, and second panel (contextual sub-nav).
 * Icons: Phosphor (outline by default, fill for active).
 */
import type { Icon } from '@phosphor-icons/react'
import {
  House,
  Newspaper,
  MegaphoneSimple,
  ChatsTeardrop,
  List,
  ChartBar,
  FolderOpen,
  Bookmark,
  Users,
  Compass,
  SquaresFour,
  User,
  PlusCircle,
} from '@phosphor-icons/react'

export const COMMUNITY_BASE = '/community'

export type AppShellSectionId = 'home' | 'articles' | 'posts' | 'discussions'

export interface AppShellNavItem {
  path: string
  labelKey: string
  icon: Icon
}

export interface SecondPanelItem {
  path: string
  labelKey: string
  icon: Icon
}

/** Main nav: Home, Articles, Posts (MegaphoneSimple), Discussions (ChatsTeardrop). */
export const APP_SHELL_NAV_ITEMS: AppShellNavItem[] = [
  { path: '/community', labelKey: 'appShell.nav.home', icon: House },
  { path: '/community/articles', labelKey: 'home.sections.articles', icon: Newspaper },
  { path: '/community/posts', labelKey: 'home.sections.posts', icon: MegaphoneSimple },
  { path: '/community/discussions', labelKey: 'home.sections.discussions', icon: ChatsTeardrop },
]

/** Pathname -> i18n key for TopBar page title */
export const PATH_TO_TITLE_KEY: Record<string, string> = {
  '/community': 'appShell.nav.home',
  '/community/articles': 'appShell.secondPanel.articles.feed',
  '/community/articles/explore': 'community.discover',
  '/community/articles/trending': 'appShell.secondPanel.articles.stats',
  '/community/posts': 'appShell.secondPanel.posts.feed',
  '/community/discussions': 'appShell.secondPanel.discussions.allDiscussions',
  '/community/articles/create': 'appShell.title.createArticle',
  '/community/articles/:id/edit': 'common.edit',
  '/community/discussions/create': 'appShell.title.createDiscussion',
}

export function getTitleKeyForPath(pathname: string): string | undefined {
  if (PATH_TO_TITLE_KEY[pathname]) return PATH_TO_TITLE_KEY[pathname]
  if (pathname.startsWith('/community/articles/') && pathname.includes('/edit')) return 'common.edit'
  if (pathname.match(/^\/community\/articles\/[^/]+$/)) return 'appShell.title.article'
  if (pathname.match(/^\/community\/posts\/[^/]+$/)) return 'appShell.title.post'
  if (pathname.match(/^\/community\/discussions\/[^/]+$/)) return 'appShell.title.discussion'
  return undefined
}

/** Second panel: items per section (contextual sub-nav). "Обзор" only in Articles. */
export const SECOND_PANEL_CONFIG: Record<AppShellSectionId, SecondPanelItem[]> = {
  home: [
    { path: '/community/articles', labelKey: 'appShell.secondPanel.home.feed', icon: Newspaper },
    { path: '/community/posts', labelKey: 'appShell.secondPanel.home.feed', icon: MegaphoneSimple },
    { path: '/community/discussions', labelKey: 'appShell.secondPanel.home.feed', icon: ChatsTeardrop },
    { path: '/reading-list', labelKey: 'appShell.secondPanel.home.bookmarks', icon: Bookmark },
    { path: '/community/discussions?sort=active', labelKey: 'appShell.secondPanel.home.active', icon: Users },
  ],
  articles: [
    { path: '/community/articles', labelKey: 'appShell.secondPanel.articles.feed', icon: List },
    { path: '/community/articles/explore', labelKey: 'appShell.secondPanel.explore', icon: Compass },
    { path: '/community/articles/trending', labelKey: 'appShell.secondPanel.articles.stats', icon: ChartBar },
    { path: '/collections', labelKey: 'appShell.secondPanel.articles.collections', icon: FolderOpen },
  ],
  posts: [
    { path: '/community/posts', labelKey: 'appShell.secondPanel.posts.feed', icon: List },
  ],
  discussions: [
    { path: '/community/discussions', labelKey: 'appShell.secondPanel.discussions.allDiscussions', icon: List },
    { path: '/reading-list', labelKey: 'appShell.secondPanel.discussions.bookmarks', icon: Bookmark },
    { path: '/community/discussions?tab=mine', labelKey: 'appShell.secondPanel.discussions.myTopics', icon: User },
    { path: '/community/discussions/create', labelKey: 'appShell.secondPanel.discussions.suggestTopic', icon: PlusCircle },
  ],
}

/** Resolve current section from pathname for second panel config. */
export function getSectionFromPath(pathname: string): AppShellSectionId {
  const base = pathname.split('?')[0]
  if (base === '/community' || base === '/community/') return 'home'
  if (base.startsWith('/community/articles')) return 'articles'
  if (base.startsWith('/community/posts')) return 'posts'
  if (base.startsWith('/community/discussions')) return 'discussions'
  return 'home'
}
