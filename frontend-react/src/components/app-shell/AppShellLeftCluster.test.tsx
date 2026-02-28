import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, fireEvent } from '@testing-library/react'
import { render } from '@/test/test-utils'
import { AppShellLeftCluster } from './AppShellLeftCluster'
import { LayoutPhase } from './layoutPhaseConfig'
import type { ShellRouteProps } from './shellRouteProps'

const mockNavigate = vi.fn()

vi.mock('motion/react', () => {
  const React = require('react')
  const MockMotionDiv = (props: { children?: React.ReactNode; [k: string]: unknown }) =>
    React.createElement('div', props, props.children)
  return {
    motion: { div: MockMotionDiv },
    useReducedMotion: () => false,
  }
})

const mockPlayGearAt = vi.fn()
vi.mock('@/stores/gearAnimationStore', () => ({
  useGearAnimationStore: (selector: (s: { playAt: (r: unknown) => void }) => unknown) =>
    selector({ playAt: mockPlayGearAt }),
}))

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
    mockPlayGearAt.mockClear()
  })

  it('shows Settings button with aria-current="page" when isSettingsPage is true', () => {
    render(<AppShellLeftCluster {...getSettingsShellRouteProps()} />)
    const settingsBtn = screen.getByRole('button', { name: 'accountSheet.settings' })
    expect(settingsBtn).toHaveAttribute('aria-current', 'page')
  })

  it('navigates to settings and triggers gear animation on Settings button click', () => {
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
    expect(mockNavigate).toHaveBeenCalledTimes(1)
    expect(mockNavigate).toHaveBeenCalledWith('/it/community/settings')
    expect(mockPlayGearAt).toHaveBeenCalledWith(
      expect.objectContaining({
        top: expect.any(Number),
        left: expect.any(Number),
        width: expect.any(Number),
        height: expect.any(Number),
      })
    )
  })
})
