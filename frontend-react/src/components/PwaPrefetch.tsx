/**
 * PWA prefetch: loads lazy route chunks on first visit (online)
 * so all pages are cached and work offline.
 * Runs in background with low priority.
 */
import { useEffect } from 'react'

const LAZY_ROUTE_IMPORTS = [
  () => import('@/pages/CreateArticlePage'),
  () => import('@/pages/EditArticlePage'),
  () => import('@/pages/SettingsPage'),
  () => import('@/pages/DashboardPage'),
  () => import('@/pages/OnboardingPage'),
  () => import('@/pages/FeedbackPage'),
  () => import('@/pages/AchievementsPage'),
  () => import('@/pages/FAQPage'),
  () => import('@/pages/TermsOfServicePage'),
  () => import('@/pages/PrivacyPolicyPage'),
  () => import('@/pages/NewsPage'),
  () => import('@/pages/ChangesPage'),
  () => import('@/pages/RulesPage'),
]

const PREFETCH_DELAY_MS = 3000
const PREFETCH_INTERVAL_MS = 200

export function PwaPrefetch() {
  useEffect(() => {
    if (!import.meta.env.PROD || !navigator.onLine) return

    const id = setTimeout(() => {
      LAZY_ROUTE_IMPORTS.forEach((importFn, i) => {
        setTimeout(() => {
          if (!navigator.onLine) return
          void importFn().catch(() => {})
        }, i * PREFETCH_INTERVAL_MS)
      })
    }, PREFETCH_DELAY_MS)

    return () => clearTimeout(id)
  }, [])

  return null
}
