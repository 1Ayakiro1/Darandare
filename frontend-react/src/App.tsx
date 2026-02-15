import { lazy, Suspense, useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { setupCachePersistence } from '@/lib/queryCache'
import { Toaster } from '@/components/ui/toaster'
import { ReloadPrompt } from '@/components/ReloadPrompt'
import { useSessionGuard } from '@/hooks/useSessionGuard'
import { useNotificationRealtime } from '@/hooks/useNotificationRealtime'
import { SiteFooter } from '@/components/SiteFooter'
import { BottomBar } from '@/components/BottomBar'
import { Skeleton } from '@/components/ui/skeleton'
import InDevelopmentPage from '@/pages/InDevelopmentPage'
import AuthCallbackPage from '@/pages/AuthCallbackPage'
import DesktopCallbackPage from '@/pages/DesktopCallbackPage'

const HomePage = lazy(() => import('@/pages/HomePage'))
const ArticlePage = lazy(() => import('@/pages/ArticlePage'))
const ProfilePage = lazy(() => import('@/pages/ProfilePage'))
const AuthPage = lazy(() => import('@/pages/AuthPage'))
const BannedPage = lazy(() => import('@/pages/BannedPage'))
const ReadingListPage = lazy(() => import('@/pages/ReadingListPage'))
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'))
const DraftsPage = lazy(() => import('@/pages/DraftsPage'))
const TrendingPage = lazy(() => import('@/pages/TrendingPage'))
const ForumLandingPage = lazy(() => import('@/pages/ForumLandingPage'))
const PricingPage = lazy(() => import('@/pages/PricingPage'))
const CollectionsPage = lazy(() => import('@/pages/CollectionsPage'))
const CollectionDetailPage = lazy(() => import('@/pages/CollectionDetailPage'))
const EditCollectionPage = lazy(() => import('@/pages/EditCollectionPage'))
const CollectionJoinPage = lazy(() => import('@/pages/CollectionJoinPage'))

const CommunityHubPage = lazy(() => import('@/pages/CommunityHubPage'))
const PostsPage = lazy(() => import('@/pages/PostsPage'))
const DiscussionsPage = lazy(() => import('@/pages/DiscussionsPage'))
const PostDetailPage = lazy(() => import('@/pages/PostDetailPage'))
const DiscussionDetailPage = lazy(() => import('@/pages/DiscussionDetailPage'))
const CreateDiscussionPage = lazy(() => import('@/pages/CreateDiscussionPage'))
const CreateArticlePage = lazy(() => import('@/pages/CreateArticlePage'))
const EditArticlePage = lazy(() => import('@/pages/EditArticlePage'))

const SettingsPage = lazy(() => import('@/pages/SettingsPage'))
const DashboardPage = lazy(() => import('@/pages/DashboardPage'))
const OnboardingPage = lazy(() => import('@/pages/OnboardingPage'))
const FeedbackPage = lazy(() => import('@/pages/FeedbackPage'))
const AchievementsPage = lazy(() => import('@/pages/AchievementsPage'))
const FAQPage = lazy(() => import('@/pages/FAQPage'))
const TermsOfServicePage = lazy(() => import('@/pages/TermsOfServicePage'))
const PrivacyPolicyPage = lazy(() => import('@/pages/PrivacyPolicyPage'))
const NewsPage = lazy(() => import('@/pages/NewsPage'))
const ChangesPage = lazy(() => import('@/pages/ChangesPage'))
const RulesPage = lazy(() => import('@/pages/RulesPage'))
const AdminSubscriptionsPage = lazy(() => import('@/pages/admin/AdminSubscriptionsPage'))
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'))
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsersPage'))
const AdminUserDetailPage = lazy(() => import('@/pages/admin/AdminUserDetailPage'))
const AdminModerationQueuePage = lazy(() => import('@/pages/admin/AdminModerationQueuePage'))
const AdminContentPage = lazy(() => import('@/pages/admin/AdminContentPage'))
const AdminReportsPage = lazy(() => import('@/pages/admin/AdminReportsPage'))
const AdminFinancePage = lazy(() => import('@/pages/admin/AdminFinancePage'))
const AdminAuditPage = lazy(() => import('@/pages/admin/AdminAuditPage'))
const AdminNewsPage = lazy(() => import('@/pages/admin/AdminNewsPage'))
const AdminNotificationsPage = lazy(() => import('@/pages/admin/AdminNotificationsPage'))
const AdminFeedbackPage = lazy(() => import('@/pages/admin/AdminFeedbackPage'))
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettingsPage'))
const AdminTasksPage = lazy(() => import('@/pages/admin/AdminTasksPage'))
import { useAuthStore } from '@/stores/authStore'
import { useTauriDeepLink } from '@/hooks/useTauriDeepLink'
// getCurrentUser import removed — visibility-change logic moved to useSessionGuard
import { useThemeStore } from '@/stores/themeStore'
import { useI18nStore } from '@/stores/i18nStore'
import { GamificationActivityTracker } from '@/components/GamificationActivityTracker'
import { HotkeysListener } from '@/components/HotkeysListener'
import { SkipLink } from '@/components/SkipLink'
import { PreloaderDismiss } from '@/components/PreloaderDismiss'
import { PwaPrefetch } from '@/components/PwaPrefetch'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { AdminProtectedRoute } from '@/components/AdminProtectedRoute'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { ErrorBoundary } from '@/components/ErrorBoundary'

/**
 * QueryClient с оптимизированными настройками для высокой нагрузки
 * - Кэширование для снижения нагрузки на сервер
 * - Retry логика для отказоустойчивости
 * - Stale time для баланса между актуальностью и производительностью
 * - Персистентное кэширование в localStorage
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Не рефетчить при фокусе окна (снижает нагрузку)
      refetchOnWindowFocus: false,
      // Не рефетчить при переподключении (опционально, можно включить для критичных данных)
      refetchOnReconnect: false,
      // Не рефетчить заново при быстрых переходах (используем кеш)
      refetchOnMount: false,
      // Retry логика: 3 попытки с экспоненциальной задержкой
      retry: (failureCount, error: any) => {
        // Не ретраить на 4xx ошибки (клиентские ошибки)
        if (error?.response?.status >= 400 && error?.response?.status < 500) {
          return false
        }
        // Максимум 3 попытки для сетевых/серверных ошибок
        return failureCount < 3
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      // Время, в течение которого данные считаются свежими (5 минут)
      staleTime: 5 * 60 * 1000,
      // Время хранения в кэше (30 минут)
      gcTime: 30 * 60 * 1000, // ранее cacheTime
      // Таймаут запроса (30 секунд)
      networkMode: 'online',
    },
    mutations: {
      // Retry для мутаций только на сетевые ошибки
      retry: (failureCount, error: any) => {
        if (error?.response?.status >= 400 && error?.response?.status < 500) {
          return false
        }
        return failureCount < 2
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
    },
  },
})

// Настраиваем персистентное кэширование
if (typeof window !== 'undefined') {
  setupCachePersistence(queryClient)
}

/** Hides footer and bottom bar on admin pages */
function ConditionalFooter() {
  const location = useLocation()
  if (location.pathname.startsWith('/admin')) return null
  return (
    <>
      <SiteFooter />
      <BottomBar />
    </>
  )
}

/** Renders inside QueryClientProvider so useQueryClient is available */
function NotificationRealtimeProvider() {
  useNotificationRealtime()
  return null
}

/** Listens for Tauri deep links (e.g. OAuth) and navigates to /auth/callback. Must run inside BrowserRouter. */
function TauriDeepLinkHandler() {
  useTauriDeepLink()
  return null
}

function App() {
  const initializeAuth = useAuthStore((state) => state.initialize)
  const initializeTheme = useThemeStore((state) => state.initialize)
  const initializeI18n = useI18nStore((state) => state.initialize)
  useSessionGuard()

  useEffect(() => {
    initializeTheme()
  }, [initializeTheme])

  useEffect(() => {
    initializeI18n()
  }, [initializeI18n])

  useEffect(() => {
    void initializeAuth()
  }, [initializeAuth])

  // Visibility-change session validation is now handled by useSessionGuard()
  // which calls refreshSession() and forces sign-out if the session was revoked.

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <div className="flex min-h-screen flex-col">
          <PreloaderDismiss />
          <TauriDeepLinkHandler />
          <NotificationRealtimeProvider />
          <PwaPrefetch />
          <SkipLink />
          <HotkeysListener />
          <main className="flex min-h-0 flex-1 flex-col">
            <Suspense
              fallback={
                <div className="flex min-h-[60vh] w-full flex-1 items-center justify-center">
                  <div className="flex flex-col items-center gap-4">
                    <Skeleton className="h-10 w-48" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                </div>
              }
            >
              <ErrorBoundary>
                <Routes>
                <Route path="/" element={<ForumLandingPage />} />
                <Route path="/pricing" element={<PricingPage />} />
                {/* Community section */}
                <Route path="/community" element={<CommunityHubPage />} />
                <Route path="/community/articles" element={<HomePage />} />
                <Route path="/community/articles/create" element={<ProtectedRoute><CreateArticlePage /></ProtectedRoute>} />
                <Route path="/community/articles/:id/edit" element={<ProtectedRoute><EditArticlePage /></ProtectedRoute>} />
                <Route path="/community/articles/:id" element={<ArticlePage />} />
                <Route path="/community/posts" element={<PostsPage />} />
                <Route path="/community/posts/:id" element={<PostDetailPage />} />
                <Route path="/community/discussions" element={<DiscussionsPage />} />
                <Route path="/community/discussions/create" element={<ProtectedRoute><CreateDiscussionPage /></ProtectedRoute>} />
                <Route path="/community/discussions/:id" element={<DiscussionDetailPage />} />

                {/* Old route redirects (static paths) */}
                <Route path="/forum" element={<Navigate to="/community/articles" replace />} />
                <Route path="/create" element={<Navigate to="/community/articles/create" replace />} />
                <Route path="/create/discussion" element={<Navigate to="/community/discussions/create" replace />} />
                {/* Old route redirects (with params — keep original components as fallback) */}
                <Route path="/article/:id" element={<ArticlePage />} />
                <Route path="/edit/:id" element={<ProtectedRoute><EditArticlePage /></ProtectedRoute>} />
                <Route path="/post/:id" element={<PostDetailPage />} />
                <Route path="/discussion/:id" element={<DiscussionDetailPage />} />

                {/* Other sections */}
                <Route path="/explore" element={<InDevelopmentPage />} />
                <Route path="/explore/events/:id" element={<InDevelopmentPage />} />
                <Route path="/explore/achievements" element={<InDevelopmentPage />} />
                <Route path="/networking" element={<InDevelopmentPage />} />
                <Route path="/courses" element={<InDevelopmentPage />} />
                <Route path="/courses/:slug" element={<InDevelopmentPage />} />
                <Route path="/developers" element={<InDevelopmentPage />} />
                <Route path="/trending" element={<TrendingPage />} />
                <Route path="/profile/:id" element={<ProfilePage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/banned" element={<BannedPage />} />
                <Route path="/register" element={<AuthPage />} />
                <Route path="/auth/callback" element={<AuthCallbackPage />} />
                <Route path="/auth/desktop-callback" element={<DesktopCallbackPage />} />
                <Route path="/onboarding" element={<OnboardingPage />} />
                <Route path="/settings/*" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
                <Route path="/reading-list" element={<ProtectedRoute><ReadingListPage /></ProtectedRoute>} />
                <Route path="/collections" element={<CollectionsPage />} />
                <Route path="/collections/create" element={<ProtectedRoute><Navigate to="/collections" state={{ openCreateModal: true }} replace /></ProtectedRoute>} />
                <Route path="/collections/join/:token" element={<CollectionJoinPage />} />
                <Route path="/collections/:id/edit" element={<ProtectedRoute><EditCollectionPage /></ProtectedRoute>} />
                <Route path="/collections/:id" element={<CollectionDetailPage />} />
                <Route path="/help" element={<InDevelopmentPage />} />
                <Route path="/drafts" element={<ProtectedRoute><DraftsPage /></ProtectedRoute>} />
                <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
                <Route path="/achievements" element={<ProtectedRoute><AchievementsPage /></ProtectedRoute>} />
                <Route path="/friends" element={<InDevelopmentPage />} />
                <Route path="/friends/*" element={<InDevelopmentPage />} />
                <Route path="/feedback" element={<FeedbackPage />} />
                <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
                <Route path="/legal/terms" element={<TermsOfServicePage />} />
                <Route path="/legal/privacy" element={<PrivacyPolicyPage />} />
                <Route path="/news" element={<NewsPage />} />
                <Route path="/changes" element={<ChangesPage />} />
                <Route path="/rules" element={<RulesPage />} />
                <Route path="/faq" element={<FAQPage />} />
                {/* Admin routes — nested layout with sidebar */}
                <Route path="/admin" element={<AdminProtectedRoute><AdminLayout /></AdminProtectedRoute>}>
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="dashboard" element={<AdminDashboardPage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                  <Route path="users/:id" element={<AdminUserDetailPage />} />
                  <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
                  <Route path="moderation" element={<AdminModerationQueuePage />} />
                  <Route path="content" element={<AdminContentPage />} />
                  <Route path="reports" element={<AdminReportsPage />} />
                  <Route path="finance" element={<AdminFinancePage />} />
                  <Route path="audit" element={<AdminAuditPage />} />
                  <Route path="news" element={<AdminNewsPage />} />
                  <Route path="notifications" element={<AdminNotificationsPage />} />
                  <Route path="feedback" element={<AdminFeedbackPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                  <Route path="tasks" element={<AdminTasksPage />} />
                </Route>
                </Routes>
              </ErrorBoundary>
            </Suspense>
          </main>
          <GamificationActivityTracker />
          <ConditionalFooter />
          <Toaster />
          <ReloadPrompt />
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
