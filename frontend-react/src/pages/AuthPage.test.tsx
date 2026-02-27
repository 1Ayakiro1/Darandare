import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import { render as renderApp } from '@/test/test-utils'
import AuthPage from './AuthPage'

vi.mock('@/api/auth', () => ({
  signInWithOAuth: vi.fn().mockResolvedValue({ success: true, openedExternally: false }),
}))

vi.mock('@/lib/turnstile', () => ({
  isTurnstileEnabled: vi.fn().mockReturnValue(false),
}))

vi.mock('@/hooks/useMediaQuery', () => ({
  useMediaQuery: vi.fn().mockReturnValue(false),
}))

vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({ t: (k: string) => k, language: 'en' }),
}))

vi.mock('@/stores/authStore', () => ({
  useAuthStore: (fn: (s: { isAuthenticated: boolean; user: null }) => unknown) =>
    fn({ isAuthenticated: false, user: null }),
}))

vi.mock('sonner', () => ({ toast: vi.fn() }))

vi.mock('@/components/TurnstileWidget', () => ({
  TurnstileWidget: () => null,
}))

describe('AuthPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders auth form with title and provider buttons', () => {
    renderApp(<AuthPage />)
    const headings = screen.getAllByRole('heading', { level: 2 })
    expect(headings.length).toBeGreaterThan(0)
    // Title is either auth.minimalTitle (2xl) or auth.welcomeVariants.N.title depending on breakpoint
    const titleMatch = headings.some(
      (h) =>
        h.textContent === 'auth.minimalTitle' ||
        /auth\.welcomeVariants\.\d+\.title/.test(h.textContent ?? '')
    )
    expect(titleMatch).toBe(true)
    const buttons = screen.getAllByRole('button')
    expect(buttons.length).toBeGreaterThan(0)
  })

  it('auth provider buttons have aria-label for a11y', () => {
    renderApp(<AuthPage />)
    const withLabel = screen.getByRole('button', { name: 'auth.continueWithGoogle' })
    expect(withLabel).toBeInTheDocument()
  })
})
