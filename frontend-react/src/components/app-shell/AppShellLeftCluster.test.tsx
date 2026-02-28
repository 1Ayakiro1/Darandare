import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, fireEvent, act } from '@testing-library/react'
import { render } from '@/test/test-utils'
import { AppShellLeftCluster } from './AppShellLeftCluster'
import { LayoutPhase } from './layoutPhaseConfig'
import type { ShellRouteProps } from './shellRouteProps'

const mockNavigate = vi.fn()

// Motion div that runs onAnimationComplete after 500ms when animate is set (so fake timers can trigger it)
vi.mock('motion/react', () => {
  const React = require('react')
  const MockMotionDiv = ({
    onAnimationComplete,
    animate,
    children,
    ...rest
  }: {
    onAnimationComplete?: () => void
    animate?: object
    children?: React.ReactNode
    [k: string]: unknown
  }) => {
    React.useEffect(() => {
      if (animate && Object.keys(animate).length > 0 && onAnimationComplete) {
        const id = setTimeout(onAnimationComplete, 500)
        return () => clearTimeout(id)
      }
    }, [animate, onAnimationComplete])
    return React.createElement('div', rest, children)
  }
  return { motion: { div: MockMotionDiv } }
})

vi.mock('react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router')>()
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

const mockUser = { id: '1', nickname: 'Test', tag: 'test' }
vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector: (s: { user: typeof mockUser | null }) => unknown) =>
    selector({ user: mockUser }),
}))

vi.mock('@/hooks/useRealm', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/hooks/useRealm')>()
  return {
    ...actual,
    useCommunityBasePath: () => '/it/community',
  }
})

vi.mock('@/hooks/useMediaQuery', () => ({
  useMediaQuery: () => false,
}))

vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({ t: (k: string) => k, language: 'en' }),
}))

vi.mock('@/hooks/useScrollOnlyWhenOverflow', () => ({
  useScrollOnlyWhenOverflow: () => ({}),
}))

vi.mock('./AppShellContext', () => ({
  useAppShell: () => ({
    mobileNavOpen: false,
    setMobileNavOpen: vi.fn(),
    setMobileSelectedSection: vi.fn(),
    effectiveLeftPanelWidth: 256,
    layoutPhase: LayoutPhase.desktopSm,
    setLeftPanelOverride: vi.fn(),
  }),
}))

vi.mock('@/components/AccountSheet', () => ({ AccountSheet: () => null }))
vi.mock('@/components/NotificationPopover', () => ({ NotificationPopover: () => null }))
vi.mock('./AppShellNav', () => ({ AppShellNav: () => null }))
vi.mock('./AppShellSecondPanel', () => ({ AppShellSecondPanel: () => null }))

function getSettingsShellRouteProps(overrides: Partial<ShellRouteProps> = {}): ShellRouteProps {
  return {
    pathname: '/it/community/settings',
    pathnameNormalized: '/community/settings',
    search: '',
    section: 'settings',
    isSettingsPage: true,
    isAdmin: false,
    ...overrides,
  }
}

describe('AppShellLeftCluster', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows Settings button with aria-current="page" when isSettingsPage is true', () => {
    render(<AppShellLeftCluster {...getSettingsShellRouteProps()} />)
    const settingsBtn = screen.getByRole('button', { name: 'accountSheet.settings' })
    expect(settingsBtn).toHaveAttribute('aria-current', 'page')
  })

  it('calls navigate only after animation completes when clicking Settings', () => {
    vi.useFakeTimers()
    render(
      <AppShellLeftCluster
        {...getSettingsShellRouteProps({
          pathname: '/it/community',
          pathnameNormalized: '/community',
          section: 'home',
          isSettingsPage: false,
        })}
      />
    )
    const settingsBtn = screen.getByRole('button', { name: 'accountSheet.settings' })
    fireEvent.click(settingsBtn)
    expect(mockNavigate).not.toHaveBeenCalled()
    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(mockNavigate).toHaveBeenCalledWith('/it/community/settings')
    vi.useRealTimers()
  })
})
