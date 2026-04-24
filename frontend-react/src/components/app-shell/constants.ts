/**
 * App shell: path and nav config for Community section.
 * Used by AppShellNav, TopBar title mapping, and second panel (contextual sub-nav).
 * Icons: Phosphor (outline by default, fill for active).
 */
import type { Icon } from '@phosphor-icons/react'
import { normalizeCommunityPathname, getProfilePath, isValidRealmSlug } from '@/lib/realms'
import {
  House,
  Newspaper,
  MegaphoneSimple,
  ChatsTeardrop,
  List,
  ChartBar,
  FolderOpen,
  Users,
  SquaresFour,
  User,
  Palette,
  Translate,
  Keyboard,
  SlidersHorizontal,
  Bell,
  Monitor,
  CreditCard,
  DotsThreeCircle,
  ChatCircle,
  Scales,
  Question,
  Headset,
  Shield,
  ShareNetwork,
  Layout,
  FileText,
  Warning,
  CurrencyDollar,
  Scroll,
  Gear,
  ListChecks,
  ClipboardText,
  Image,
  Tag,
  Heart,
  UserPlus,
  MagnifyingGlass,
  EnvelopeSimple,
  ArrowUUpRight,
  ChatCenteredText,
  Megaphone,
} from '@phosphor-icons/react'

export const COMMUNITY_BASE = '/community'

export type AppShellSectionId = 'home' | 'articles' | 'posts' | 'discussions' | 'settings' | 'notifications' | 'more' | 'admin'

export interface AppShellNavItem {
  path: string
  labelKey: string
  icon: Icon
  disabled?: boolean
  disabledForNonAdmins?: boolean
}

export interface SecondPanelItem {
  path: string
  labelKey: string
  icon: Icon
  disabledForNonAdmins?: boolean
}

export type AdminPanelLevel = 'owner' | 'admin' | 'moderator'
export type AdminPanelBadgeKey = 'moderation' | 'reports' | 'ads'

export interface AdminSecondPanelItem {
  path: string
  labelKey: string
  icon: Icon
  level: AdminPanelLevel
  badgeKey?: AdminPanelBadgeKey
}

export interface AdminSecondPanelGroup {
  groupLabelKey: string
  level: AdminPanelLevel
  items: AdminSecondPanelItem[]
}

/** Admin second panel: groups and items with role level and optional badge key. */
export const ADMIN_SECOND_PANEL_GROUPS: AdminSecondPanelGroup[] = [
  {
    groupLabelKey: 'admin.nav.overview',
    level: 'moderator',
    items: [
      { path: '/admin/dashboard', labelKey: 'admin.nav.dashboard', icon: Layout, level: 'moderator' },
    ],
  },
  {
    groupLabelKey: 'admin.nav.management',
    level: 'moderator',
    items: [
      { path: '/admin/users', labelKey: 'admin.nav.users', icon: Users, level: 'moderator' },
      { path: '/admin/subscriptions', labelKey: 'admin.nav.subscriptions', icon: CreditCard, level: 'admin' },
      { path: '/admin/moderation', labelKey: 'admin.nav.moderation', icon: ClipboardText, level: 'moderator', badgeKey: 'moderation' },
      { path: '/admin/ads', labelKey: 'admin.nav.ads', icon: Megaphone, level: 'moderator', badgeKey: 'ads' },
      { path: '/admin/content', labelKey: 'admin.nav.content', icon: FileText, level: 'moderator' },
      { path: '/admin/reports', labelKey: 'admin.nav.reports', icon: Warning, level: 'moderator', badgeKey: 'reports' },
    ],
  },
  {
    groupLabelKey: 'admin.nav.analytics',
    level: 'moderator',
    items: [
      { path: '/admin/finance', labelKey: 'admin.nav.finance', icon: CurrencyDollar, level: 'owner' },
      { path: '/admin/audit', labelKey: 'admin.nav.audit', icon: Scroll, level: 'admin' },
    ],
  },
  {
    groupLabelKey: 'admin.nav.communication',
    level: 'moderator',
    items: [
      { path: '/admin/news', labelKey: 'admin.nav.news', icon: Newspaper, level: 'admin' },
      { path: '/admin/notifications', labelKey: 'admin.nav.notifications', icon: Bell, level: 'admin' },
    ],
  },
  {
    groupLabelKey: 'admin.nav.system',
    level: 'moderator',
    items: [
      { path: '/admin/settings', labelKey: 'admin.nav.settings', icon: Gear, level: 'owner' },
      { path: '/admin/tasks', labelKey: 'admin.nav.tasks', icon: ListChecks, level: 'moderator' },
    ],
  },
]

/** Main nav: Home, Articles, Posts, Discussions, More (Ещё). */
export const APP_SHELL_NAV_ITEMS: AppShellNavItem[] = [
  { path: '/for-you', labelKey: 'appShell.nav.overview', icon: SquaresFour },
  { path: '/community/articles', labelKey: 'home.sections.articles', icon: Newspaper },
  { path: '/community/posts', labelKey: 'home.sections.posts', icon: MegaphoneSimple, disabledForNonAdmins: true },
  { path: '/community/discussions', labelKey: 'home.sections.discussions', icon: ChatsTeardrop },
  { path: '/community/more', labelKey: 'appShell.nav.more', icon: DotsThreeCircle },
]

/** Pathname -> i18n key for TopBar page title */
export const PATH_TO_TITLE_KEY: Record<string, string> = {
  '/for-you': 'forYou.title',
  '/community': 'appShell.nav.home',
  '/community/articles': 'appShell.secondPanel.articles.feed',
  '/community/articles/trending': 'appShell.secondPanel.articles.stats',
  '/community/posts': 'appShell.secondPanel.posts.feed',
  '/community/posts/catalog': 'appShell.secondPanel.posts.catalog',
  '/community/discussions': 'appShell.secondPanel.discussions.allDiscussions',
  '/community/feed-settings': 'appShell.secondPanel.configureFeed',
  '/community/collections': 'appShell.secondPanel.articles.collections',
  '/community/bookmarks': 'bookmarks.title',
  '/community/drafts': 'drafts.pageTitle',
  '/community/notifications': 'notifications.title',
  '/community/settings': 'settings.title',
  '/community/more': 'appShell.nav.more',
  '/community/articles/create': 'appShell.title.createArticle',
  '/community/articles/:id/edit': 'common.edit',
  '/community/discussions/create': 'appShell.title.createDiscussion',
  '/community/posts/create': 'createPost.title',
  '/community/blogs/create': 'createBlog.title',
  '/news': 'header.news',
  '/rules': 'header.rules',
  '/faq': 'header.faq',
  '/help': 'accountSheet.helpCenter',
  '/changes': 'header.changes',
  '/admin': 'admin.title',
  '/social': 'header.socialNetworks',
  '/auth': 'auth.pageTitle',
  '/achievements': 'achievements.pageTitle',
  '/pricing': 'header.pricing',
  '/legal/privacy': 'legal.privacyPolicy.title',
  '/legal/terms': 'legal.termsOfService.title',
}

/** Admin path segment -> i18n label key (for breadcrumbs). */
export const ADMIN_SEGMENT_TO_LABEL: Record<string, string> = {
  dashboard: 'admin.nav.dashboard',
  users: 'admin.nav.users',
  subscriptions: 'admin.nav.subscriptions',
  moderation: 'admin.nav.moderation',
  content: 'admin.nav.content',
  reports: 'admin.nav.reports',
  finance: 'admin.nav.finance',
  audit: 'admin.nav.audit',
  news: 'admin.nav.news',
  notifications: 'admin.nav.notifications',
  settings: 'admin.nav.settings',
  tasks: 'admin.nav.tasks',
}

export interface AdminBreadcrumbItem {
  path: string
  labelKey: string
}

/** Build breadcrumb items for admin routes (for TopBar). */
export function getAdminBreadcrumbs(pathname: string): AdminBreadcrumbItem[] {
  if (!pathname.startsWith('/admin')) return []
  const segments = pathname.slice('/admin'.length).split('/').filter(Boolean)
  const crumbs: AdminBreadcrumbItem[] = [{ path: '/admin', labelKey: 'admin.title' }]
  let acc = '/admin'
  for (const seg of segments) {
    acc += `/${seg}`
    const labelKey = ADMIN_SEGMENT_TO_LABEL[seg]
    if (labelKey) crumbs.push({ path: acc, labelKey })
  }
  return crumbs
}

export interface SettingsBreadcrumbItem {
  path: string
  labelKey: string
}

/** Build breadcrumb items for settings routes (for TopBar): "Настройки" > current tab. */
export function getSettingsBreadcrumbs(pathname: string): SettingsBreadcrumbItem[] {
  const base = normalizeCommunityPathname(pathname).split('?')[0]
  if (!base.startsWith('/community/settings')) return []
  if (base === '/community/settings' || base === '/community/settings/') {
    return [{ path: '/community/settings', labelKey: 'settings.title' }]
  }
  const item = SECOND_PANEL_CONFIG.settings.find((i) => i.path === base)
  if (!item) return [{ path: '/community/settings', labelKey: 'settings.title' }]
  return [
    { path: '/community/settings', labelKey: 'settings.title' },
    { path: item.path, labelKey: item.labelKey },
  ]
}

export function getTitleKeyForPath(pathname: string): string | undefined {
  if (pathname === '/for-you') return 'forYou.title'
  const normal = normalizeCommunityPathname(pathname)
  if (PATH_TO_TITLE_KEY[normal]) return PATH_TO_TITLE_KEY[normal]
  if (normal.startsWith('/community/articles/') && normal.includes('/edit')) return 'common.edit'
  if (normal.match(/^\/community\/articles\/[^/]+$/)) return 'appShell.title.article'
  if (normal.match(/^\/community\/posts\/[^/]+$/)) return 'appShell.title.post'
  if (normal.match(/^\/community\/blogs\/[^/]+$/)) return 'appShell.title.blog'
  if (normal.match(/^\/community\/collections\/[^/]+$/)) return 'collections.title'
  if (normal.match(/^\/community\/discussions\/[^/]+$/)) return 'appShell.title.discussion'
  if (pathname.match(/^\/profile\/[^/]+$/)) return 'profile.pageTitle'
  if (normal.startsWith('/community/settings')) return 'settings.title'
  if (pathname.startsWith('/admin')) return 'admin.title'
  return undefined
}

/** Create article wizard steps for second panel when on /community/articles/create */
export const CREATE_ARTICLE_STEPS: SecondPanelItem[] = [
  { path: '/community/articles/create?step=0', labelKey: 'createArticle.steps.content', icon: FileText },
  { path: '/community/articles/create?step=1', labelKey: 'createArticle.steps.previewAndDescription', icon: Image },
  { path: '/community/articles/create?step=2', labelKey: 'createArticle.steps.tagsAndRules', icon: Tag },
]

/** Second panel: items per section (contextual sub-nav). "Обзор" only in Articles. */
export const SECOND_PANEL_CONFIG: Record<AppShellSectionId, SecondPanelItem[]> = {
  home: [
    { path: '/for-you', labelKey: 'forYou.title', icon: Heart },
    { path: '/community', labelKey: 'appShell.secondPanel.home.dashboard', icon: SquaresFour, disabledForNonAdmins: true },
    { path: '/community/discussions?sort=active', labelKey: 'appShell.secondPanel.home.active', icon: Users },
  ],
  articles: [
    { path: '/community/articles', labelKey: 'appShell.secondPanel.articles.feed', icon: List },
    { path: '/community/feed-settings', labelKey: 'appShell.secondPanel.configureFeed', icon: SlidersHorizontal },
    { path: '/community/articles/trending', labelKey: 'appShell.secondPanel.articles.stats', icon: ChartBar },
    { path: '/community/collections', labelKey: 'appShell.secondPanel.articles.collections', icon: FolderOpen },
  ],
  posts: [
    { path: '/community/posts', labelKey: 'appShell.secondPanel.posts.feed', icon: List },
    { path: '/community/posts/catalog', labelKey: 'appShell.secondPanel.posts.catalog', icon: FolderOpen },
  ],
  discussions: [
    { path: '/community/discussions', labelKey: 'appShell.secondPanel.discussions.allDiscussions', icon: List },
    { path: '/community/discussions?tab=mine', labelKey: 'appShell.secondPanel.discussions.myTopics', icon: User },
  ],
  notifications: [
    { path: '/community/notifications', labelKey: 'notifications.filterAll', icon: Bell },
    { path: '/community/notifications?filter=unread', labelKey: 'notifications.filterUnread', icon: EnvelopeSimple },
    { path: '/community/notifications?type=comment', labelKey: 'notifications.types.comment', icon: ChatCircle },
    { path: '/community/notifications?type=comment_reply', labelKey: 'notifications.types.commentReply', icon: ArrowUUpRight },
    { path: '/community/notifications?type=follow', labelKey: 'notifications.types.follow', icon: UserPlus },
    { path: '/community/notifications?type=article_like', labelKey: 'notifications.types.articleLike', icon: Heart },
    { path: '/community/notifications?type=discussion_reply', labelKey: 'notifications.types.discussionReply', icon: ChatCenteredText },
    { path: '/community/notifications?type=system_announcement', labelKey: 'notifications.types.systemAnnouncement', icon: Megaphone },
    { path: '/community/settings/notifications', labelKey: 'settings.notifications.title', icon: Gear },
  ],
  settings: [
    { path: '/community/settings/profile', labelKey: 'settings.profile.title', icon: User },
    { path: '/community/settings/appearance', labelKey: 'settings.appearance.title', icon: Palette },
    { path: '/community/settings/language', labelKey: 'settings.language.title', icon: Translate },
    { path: '/community/settings/hotkeys', labelKey: 'settings.hotkeys.title', icon: Keyboard },
    { path: '/community/settings/editor', labelKey: 'settings.editor.title', icon: SlidersHorizontal },
    { path: '/community/settings/notifications', labelKey: 'settings.notifications.title', icon: Bell },
    { path: '/community/settings/sessions', labelKey: 'settings.sessions.title', icon: Monitor },
    { path: '/community/settings/billing', labelKey: 'settings.billing.title', icon: CreditCard },
    { path: '/community/settings/advertising', labelKey: 'settings.advertising.title', icon: Megaphone },
  ],
  more: [
    { path: '/news', labelKey: 'header.news', icon: Newspaper, disabledForNonAdmins: true },
    { path: '/rules', labelKey: 'header.rules', icon: Scales },
    { path: '/faq', labelKey: 'header.faq', icon: Question, disabledForNonAdmins: true },
    { path: '/help', labelKey: 'accountSheet.helpCenter', icon: Headset, disabledForNonAdmins: true },
    { path: '/legal/privacy', labelKey: 'header.privacyPolicy', icon: Shield },
    { path: '/social', labelKey: 'header.socialNetworks', icon: ShareNetwork },
  ],
  admin: [],
}

const MORE_PATHS = ['/news', '/rules', '/faq', '/help', '/social'] as const

/**
 * Parent path for Up-navigation (one level up in route hierarchy).
 * Accepts realm-prefixed pathnames (e.g. /it/community/settings) and returns
 * realm-prefixed parent (e.g. /it/community). Root of hierarchy is /community.
 * Query and hash are ignored; trailing slash is normalized.
 */
export function getParentPath(pathname: string): string | null {
  const realmPrefixMatch = pathname.match(/^(\/[^/]+)\/community/)
  const realmPrefix = realmPrefixMatch ? realmPrefixMatch[1] : ''
  const logicalPath = normalizeCommunityPathname(pathname)
  const base = logicalPath.split('?')[0].replace(/\/$/, '') || '/'

  if (base === '/community' || base === '') return null

  const withRealm = (p: string) => (realmPrefix && p.startsWith('/community') ? realmPrefix + p : p)

  if (base.startsWith('/community/settings')) {
    const crumbs = getSettingsBreadcrumbs(pathname)
    if (crumbs.length >= 2) return withRealm(crumbs[crumbs.length - 2].path)
    return withRealm('/community')
  }

  if (base.startsWith('/admin')) {
    const segs = base.split('/').filter(Boolean)
    if (segs.length <= 1) return null
    return '/' + segs.slice(0, -1).join('/')
  }

  if (MORE_PATHS.includes(base as (typeof MORE_PATHS)[number])) return withRealm('/community/more')

  if (base.startsWith('/community/')) {
    if (base === '/community/articles/trending' || base === '/community/feed-settings') return withRealm('/community/articles')
    if (base === '/community/articles/create') return withRealm('/community/articles')
    const articlesEditMatch = base.match(/^\/community\/articles\/([^/]+)\/edit$/)
    if (articlesEditMatch) return withRealm(`/community/articles/${articlesEditMatch[1]}`)
    if (base.match(/^\/community\/articles\/[^/]+$/)) return withRealm('/community/articles')

    if (base === '/community/posts/catalog') return withRealm('/community/posts')
    if (base.match(/^\/community\/posts\/[^/]+$/)) return withRealm('/community/posts')

    if (base === '/community/blogs/create' || base.match(/^\/community\/blogs\/[^/]+$/)) return withRealm('/community/blogs')
    if (base === '/community/blogs') return withRealm('/community/posts')

    if (base === '/community/discussions/create') return withRealm('/community/discussions')
    if (base.match(/^\/community\/discussions\/[^/]+$/)) return withRealm('/community/discussions')

    if (base === '/community/collections') return withRealm('/community/articles')
    if (base.match(/^\/community\/collections\/[^/]+$/)) return withRealm('/community/collections')
    if (base === '/community/bookmarks') return withRealm('/community')
    if (base === '/community/drafts') return withRealm('/community/articles')

    const sectionRoots = [
      '/community/collections',
      '/community/bookmarks',
      '/community/drafts',
      '/community/articles',
      '/community/posts',
      '/community/discussions',
      '/community/notifications',
      '/community/more',
    ]
    if (sectionRoots.includes(base)) return withRealm('/community')
  }

  if (base.match(/^\/profile\/[^/]+$/)) return withRealm('/community')

  if (base === '/auth' || base.startsWith('/legal/')) return withRealm('/community')

  if (base.startsWith('/community/')) {
    const segments = base.split('/').filter(Boolean)
    const parent = '/' + segments.slice(0, -1).join('/')
    return withRealm(parent || '/community')
  }

  return null
}

/** Whether pathname belongs to the "More" section (for nav active state). */
export function isMoreSectionPath(pathname: string): boolean {
  const base = normalizeCommunityPathname(pathname).split('?')[0]
  if (base === '/community/more' || base.startsWith('/community/more/')) return true
  if (MORE_PATHS.includes(base as (typeof MORE_PATHS)[number])) return true
  return false
}

/** Resolve current section from pathname for second panel config. */
export function getSectionFromPath(pathname: string): AppShellSectionId {
  const base = normalizeCommunityPathname(pathname).split('?')[0]
  if (base.startsWith('/admin')) return 'admin'
  if (base.startsWith('/profile/')) return 'home'
  if (base === '/for-you') return 'home'
  if (base === '/community' || base === '/community/') return 'home'
  if (base === '/community/feed-settings') return 'articles'
  if (base === '/community/bookmarks') return 'home'
  if (base === '/community/drafts') return 'articles'
  if (base.startsWith('/community/articles')) return 'articles'
  if (base.startsWith('/community/collections')) return 'articles'
  if (base.startsWith('/community/posts')) return 'posts'
  if (base.startsWith('/community/blogs')) return 'posts'
  if (base.startsWith('/community/discussions')) return 'discussions'
  if (base.startsWith('/community/settings')) return 'settings'
  if (base === '/community/notifications') return 'notifications'
  if (base === '/community/more' || base.startsWith('/community/more/') || MORE_PATHS.includes(base as (typeof MORE_PATHS)[number])) return 'more'
  return 'home'
}

/** Default (first) path for a section; used e.g. for rail double-click to open section default page. */
export function getDefaultPathForSection(section: AppShellSectionId): string {
  const items = SECOND_PANEL_CONFIG[section]
  if (items && items.length > 0) {
    // Находим первый доступный элемент (не заблокированный для не-админов)
    const accessibleItem = items.find(item => !item.disabledForNonAdmins)
    if (accessibleItem) return accessibleItem.path
    // Если все элементы заблокированы, возвращаем первый (он покажет "В разработке")
    return items[0].path
  }
  if (section === 'admin') return '/admin'
  if (section === 'home') return '/for-you'
  return '/community'
}

/** User shape for bottom bar profile path resolution */
export type BottomBarUser = { id: string } | null

/** Single source of truth for mobile bottom bar (4 items + FAB). */
export interface BottomBarNavItem {
  path: string
  labelKey: string
  icon: Icon
  /** Resolve path for profile (user-dependent); omit for static paths. Receives optional context with realmSlug for realm-scoped paths. */
  getPath?: (user: BottomBarUser, context?: { realmSlug: string | null }) => string
  /** Whether this item is active for the given pathname and resolved path */
  isActive: (pathname: string, resolvedPath: string) => boolean
  /** When set, item opens AccountSheet instead of navigating (e.g. profile slot) */
  action?: 'openAccountSheet' | 'openMobileNav'
}

export const BOTTOM_BAR_NAV_ITEMS: BottomBarNavItem[] = [
  {
    path: '/community',
    labelKey: 'bottomBar.home',
    icon: House,
    isActive: (pathname) =>
      pathname === '/community' ||
      pathname === '/community/' ||
      pathname.startsWith('/community/articles') ||
      pathname.startsWith('/community/posts') ||
      pathname.startsWith('/community/discussions'),
    action: 'openMobileNav',
  },
  {
    path: '/community/search',
    labelKey: 'bottomBar.explore',
    icon: MagnifyingGlass,
    isActive: (pathname) =>
      pathname === '/community/search' || pathname.startsWith('/community/search/'),
  },
  {
    path: '/community/notifications',
    labelKey: 'bottomBar.notifications',
    icon: Bell,
    isActive: (pathname) =>
      pathname === '/community/notifications' || pathname.startsWith('/community/notifications/'),
  },
  {
    path: '/profile',
    labelKey: 'bottomBar.profile',
    icon: List,
    getPath: (user, ctx) => {
      if (!user) return '/auth'
      const raw = ctx?.realmSlug ?? null
      const realmSlug = raw !== null && isValidRealmSlug(raw) ? raw : null
      return getProfilePath(realmSlug, user.id)
    },
    isActive: (pathname) =>
      pathname.startsWith('/profile/') ||
      /^\/[^/]+\/profile\//.test(pathname) ||
      pathname.startsWith('/community/settings'),
    action: 'openAccountSheet',
  },
]

/** FAB create menu: article, post, discussion. */
export const BOTTOM_BAR_CREATE_ITEMS: { path: string; labelKey: string; icon: Icon }[] = [
  { path: '/community/articles/create', labelKey: 'bottomBar.createArticle', icon: FileText },
  { path: '/community/posts/create', labelKey: 'bottomBar.createPost', icon: List },
  { path: '/community/discussions/create', labelKey: 'bottomBar.createDiscussion', icon: ChatsTeardrop },
]

export function isBottomBarItemActive(
  item: BottomBarNavItem,
  pathname: string,
  resolvedPath: string
): boolean {
  return item.isActive(normalizeCommunityPathname(pathname), resolvedPath)
}
