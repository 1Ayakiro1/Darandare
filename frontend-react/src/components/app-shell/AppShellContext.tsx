/**
 * Context for pages rendered inside AppShell (Community section).
 * - insideAppShell: pages render only content (no SiteHeader / CommunityLayout).
 * - pageTitle / setPageTitle: optional title for TopBar (overrides path-based title).
 * - sidebarBlocks / setSidebarBlocks: content for DiscoverSheet (e.g. trending, tags).
 * - rightActions / setRightActions: optional right-side actions in TopBar (icon buttons).
 */
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { useMobileNavStore } from '@/stores/mobileNavStore'
import type { AppShellSectionId } from './constants'

export interface AppShellContextValue {
  insideAppShell: boolean
  pageTitle: string | null
  setPageTitle: (title: string | null) => void
  /** When set, TopBar renders this instead of pageTitle/path title (e.g. channel name + subscribers). */
  customTitle: ReactNode
  setCustomTitle: (node: ReactNode) => void
  leftActions: ReactNode
  setLeftActions: (node: ReactNode) => void
  sidebarBlocks: ReactNode
  setSidebarBlocks: (blocks: ReactNode) => void
  discoverOpen: boolean
  setDiscoverOpen: (open: boolean) => void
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
}

const defaultValue: AppShellContextValue = {
  insideAppShell: false,
  pageTitle: null,
  setPageTitle: () => {},
  customTitle: null,
  setCustomTitle: () => {},
  leftActions: null,
  setLeftActions: () => {},
  sidebarBlocks: null,
  setSidebarBlocks: () => {},
  discoverOpen: false,
  setDiscoverOpen: () => {},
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
}

const AppShellContext = createContext<AppShellContextValue>(defaultValue)

export function AppShellProvider({ children }: { children: ReactNode }) {
  const [pageTitle, setPageTitleState] = useState<string | null>(null)
  const [customTitle, setCustomTitleState] = useState<ReactNode>(null)
  const [leftActions, setLeftActionsState] = useState<ReactNode>(null)
  const [sidebarBlocks, setSidebarBlocksState] = useState<ReactNode>(null)
  const [discoverOpen, setDiscoverOpen] = useState(false)
  const [rightActions, setRightActionsState] = useState<ReactNode>(null)
  const [rightPanelOpen, setRightPanelOpenState] = useState(false)
  const [rightPanelContent, setRightPanelContentState] = useState<ReactNode>(null)
  const mobileNavOpen = useMobileNavStore((s) => s.mobileNavOpen)
  const setMobileNavOpenState = useMobileNavStore((s) => s.setMobileNavOpen)
  const [mobileSelectedSection, setMobileSelectedSectionState] = useState<AppShellSectionId | null>(null)

  const setPageTitle = useCallback((title: string | null) => {
    setPageTitleState(title)
  }, [])

  const setCustomTitle = useCallback((node: ReactNode) => {
    setCustomTitleState(node)
  }, [])

  const setLeftActions = useCallback((node: ReactNode) => {
    setLeftActionsState(node)
  }, [])

  const setSidebarBlocks = useCallback((blocks: ReactNode) => {
    setSidebarBlocksState(blocks)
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

  const value: AppShellContextValue = {
    insideAppShell: true,
    pageTitle,
    setPageTitle,
    customTitle,
    setCustomTitle,
    leftActions,
    setLeftActions,
    sidebarBlocks,
    setSidebarBlocks,
    discoverOpen,
    setDiscoverOpen,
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
  }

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
