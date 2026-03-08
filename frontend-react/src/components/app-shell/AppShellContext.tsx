/**
 * Context for pages rendered inside AppShell (Community section).
 * - insideAppShell: pages render only content (no separate header/layout).
 * - pageTitle / setPageTitle: optional title for TopBar (overrides path-based title).
 * - rightPanelContent / setRightPanelContent: content for the right panel (Discover blocks: trending, tags, etc.); layout renders column or Sheet.
 * - rightActions / setRightActions: optional right-side actions in TopBar (icon buttons).
 * - Layout phase and panel widths: viewport-based phase, overrides, and computed effective widths for left/right panels (desktop only).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useMobileNavStore } from '@/stores/mobileNavStore'
import type { AppShellSectionId } from './constants'
import { getLayoutPhase, LayoutPhase, isRightPanelInFlow } from './layoutPhaseConfig'
import { computePanelLayout } from './computePanelLayout'
import {
  getLeftPanelOverrides,
  getRightPanelOverrides,
  setLeftPanelOverride as persistLeftOverride,
  setRightPanelOverride as persistRightOverride,
  type PanelOverridesMap,
} from './panelOverridesStorage'
import { RIGHT_PANEL_MIN, RIGHT_PANEL_MAX } from './rightPanelConstants'

export type { LayoutPhase }

const SIDEBAR_PANEL_MIN = 200
const SIDEBAR_PANEL_MAX = 420

export interface AppShellContextValue {
  insideAppShell: boolean
  pageTitle: string | null
  setPageTitle: (title: string | null) => void
  /** When set, TopBar renders this instead of pageTitle/path title (e.g. channel name + subscribers). */
  customTitle: ReactNode
  setCustomTitle: (node: ReactNode) => void
  leftActions: ReactNode
  setLeftActions: (node: ReactNode) => void
  rightActions: ReactNode
  setRightActions: (node: ReactNode) => void
  /** Right panel (Telegram-style): open state and content. Content is set by pages (Channel, Home, etc.); layout renders column/overlay/Sheet. */
  rightPanelOpen: boolean
  setRightPanelOpen: (open: boolean) => void
  rightPanelContent: ReactNode
  setRightPanelContent: (node: ReactNode) => void
  /** On mobile: true = show rail + second panel (Discord-style), false = show content + TopBar with Back */
  mobileNavOpen: boolean
  setMobileNavOpen: (open: boolean) => void
  /** On mobile: section selected from rail (show its second-panel items); null = use pathname. Cleared on second-panel link click or nav close. */
  mobileSelectedSection: AppShellSectionId | null
  setMobileSelectedSection: (section: AppShellSectionId | null) => void
  /** Desktop layout (viewport ≥ 1024): current phase and computed panel widths. */
  viewportWidth: number
  layoutPhase: LayoutPhase
  effectiveLeftPanelWidth: number
  effectiveRightPanelWidth: number
  setLeftPanelOverride: (phase: LayoutPhase, width: number) => void
  setRightPanelOverride: (phase: LayoutPhase, width: number) => void
}

const defaultValue: AppShellContextValue = {
  insideAppShell: false,
  pageTitle: null,
  setPageTitle: () => {},
  customTitle: null,
  setCustomTitle: () => {},
  leftActions: null,
  setLeftActions: () => {},
  rightActions: null,
  setRightActions: () => {},
  rightPanelOpen: false,
  setRightPanelOpen: () => {},
  rightPanelContent: null,
  setRightPanelContent: () => {},
  mobileNavOpen: false,
  setMobileNavOpen: () => {},
  mobileSelectedSection: null,
  setMobileSelectedSection: () => {},
  viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 0,
  layoutPhase: LayoutPhase.desktopSm,
  effectiveLeftPanelWidth: 256,
  effectiveRightPanelWidth: 280,
  setLeftPanelOverride: () => {},
  setRightPanelOverride: () => {},
}

const AppShellContext = createContext<AppShellContextValue>(defaultValue)

export function AppShellProvider({ children }: { children: ReactNode }) {
  const [pageTitle, setPageTitleState] = useState<string | null>(null)
  const [customTitle, setCustomTitleState] = useState<ReactNode>(null)
  const [leftActions, setLeftActionsState] = useState<ReactNode>(null)
  const [rightActions, setRightActionsState] = useState<ReactNode>(null)
  const [rightPanelOpen, setRightPanelOpenState] = useState(false)
  const [rightPanelContent, setRightPanelContentState] = useState<ReactNode>(null)
  const mobileNavOpen = useMobileNavStore((s) => s.mobileNavOpen)
  const setMobileNavOpenState = useMobileNavStore((s) => s.setMobileNavOpen)
  const [mobileSelectedSection, setMobileSelectedSectionState] = useState<AppShellSectionId | null>(null)

  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 0
  )
  const [leftPanelOverrides, setLeftPanelOverridesState] = useState<PanelOverridesMap>(() =>
    typeof window !== 'undefined' ? getLeftPanelOverrides() : {}
  )
  const [rightPanelOverrides, setRightPanelOverridesState] = useState<PanelOverridesMap>(() =>
    typeof window !== 'undefined' ? getRightPanelOverrides() : {}
  )

  useEffect(() => {
    if (typeof window === 'undefined') return
    const onResize = () => setViewportWidth(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const layoutPhase = useMemo(() => getLayoutPhase(viewportWidth), [viewportWidth])
  const hasRightPanelContent = rightPanelContent != null
  const rightPanelInFlow = isRightPanelInFlow(layoutPhase, hasRightPanelContent, rightPanelOpen)
  const layoutResult = useMemo(() => {
    return computePanelLayout({
      viewportWidth,
      phase: layoutPhase,
      userLeftPanelWidthOverride: leftPanelOverrides[layoutPhase],
      userRightPanelWidthOverride: rightPanelOverrides[layoutPhase],
      leftPanelMin: SIDEBAR_PANEL_MIN,
      leftPanelMax: SIDEBAR_PANEL_MAX,
      rightPanelMin: RIGHT_PANEL_MIN,
      rightPanelMax: RIGHT_PANEL_MAX,
      rightPanelInFlow,
    })
  }, [viewportWidth, layoutPhase, leftPanelOverrides, rightPanelOverrides, rightPanelInFlow])

  const setLeftPanelOverride = useCallback((phase: LayoutPhase, width: number) => {
    persistLeftOverride(phase, width)
    setLeftPanelOverridesState((prev) => ({ ...prev, [phase]: width }))
  }, [])
  const setRightPanelOverride = useCallback((phase: LayoutPhase, width: number) => {
    persistRightOverride(phase, width)
    setRightPanelOverridesState((prev) => ({ ...prev, [phase]: width }))
  }, [])

  const setPageTitle = useCallback((title: string | null) => {
    setPageTitleState(title)
  }, [])

  const setCustomTitle = useCallback((node: ReactNode) => {
    setCustomTitleState(node)
  }, [])

  const setLeftActions = useCallback((node: ReactNode) => {
    setLeftActionsState(node)
  }, [])

  const setRightActions = useCallback((node: ReactNode) => {
    setRightActionsState(node)
  }, [])

  const setRightPanelOpen = useCallback((open: boolean) => {
    setRightPanelOpenState(open)
  }, [])

  const setRightPanelContent = useCallback((node: ReactNode) => {
    setRightPanelContentState(node)
  }, [])

  const setMobileNavOpen = useCallback((open: boolean) => {
    setMobileNavOpenState(open)
  }, [setMobileNavOpenState])

  const setMobileSelectedSection = useCallback((section: AppShellSectionId | null) => {
    setMobileSelectedSectionState(section)
  }, [])

  const value = useMemo<AppShellContextValue>(
    () => ({
      insideAppShell: true,
      pageTitle,
      setPageTitle,
      customTitle,
      setCustomTitle,
      leftActions,
      setLeftActions,
      rightActions,
      setRightActions,
      rightPanelOpen,
      setRightPanelOpen,
      rightPanelContent,
      setRightPanelContent,
      mobileNavOpen,
      setMobileNavOpen,
      mobileSelectedSection,
      setMobileSelectedSection,
      viewportWidth,
      layoutPhase,
      effectiveLeftPanelWidth: layoutResult.effectiveLeftPanelWidth,
      effectiveRightPanelWidth: layoutResult.effectiveRightPanelWidth,
      setLeftPanelOverride,
      setRightPanelOverride,
    }),
    [
      pageTitle,
      customTitle,
      leftActions,
      rightActions,
      rightPanelOpen,
      rightPanelContent,
      mobileNavOpen,
      mobileSelectedSection,
      viewportWidth,
      layoutPhase,
      layoutResult.effectiveLeftPanelWidth,
      layoutResult.effectiveRightPanelWidth,
      setPageTitle,
      setCustomTitle,
      setLeftActions,
      setRightActions,
      setRightPanelOpen,
      setRightPanelContent,
      setMobileNavOpen,
      setMobileSelectedSection,
      setLeftPanelOverride,
      setRightPanelOverride,
    ]
  )

  return (
    <AppShellContext.Provider value={value}>
      {children}
    </AppShellContext.Provider>
  )
}

export function useAppShell(): AppShellContextValue {
  const ctx = useContext(AppShellContext)
  return ctx ?? defaultValue
}
