/**
 * Context for pages rendered inside AppShell (Community section).
 * - insideAppShell: pages render only content (no SiteHeader / CommunityLayout).
 * - pageTitle / setPageTitle: optional title for TopBar (overrides path-based title).
 * - sidebarBlocks / setSidebarBlocks: content for DiscoverSheet (e.g. trending, tags).
 * - rightActions / setRightActions: optional right-side actions in TopBar (icon buttons).
 */
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

export interface AppShellContextValue {
  insideAppShell: boolean
  pageTitle: string | null
  setPageTitle: (title: string | null) => void
  leftActions: ReactNode
  setLeftActions: (node: ReactNode) => void
  sidebarBlocks: ReactNode
  setSidebarBlocks: (blocks: ReactNode) => void
  discoverOpen: boolean
  setDiscoverOpen: (open: boolean) => void
  rightActions: ReactNode
  setRightActions: (node: ReactNode) => void
}

const defaultValue: AppShellContextValue = {
  insideAppShell: false,
  pageTitle: null,
  setPageTitle: () => {},
  leftActions: null,
  setLeftActions: () => {},
  sidebarBlocks: null,
  setSidebarBlocks: () => {},
  discoverOpen: false,
  setDiscoverOpen: () => {},
  rightActions: null,
  setRightActions: () => {},
}

const AppShellContext = createContext<AppShellContextValue>(defaultValue)

export function AppShellProvider({ children }: { children: ReactNode }) {
  const [pageTitle, setPageTitleState] = useState<string | null>(null)
  const [leftActions, setLeftActionsState] = useState<ReactNode>(null)
  const [sidebarBlocks, setSidebarBlocksState] = useState<ReactNode>(null)
  const [discoverOpen, setDiscoverOpen] = useState(false)
  const [rightActions, setRightActionsState] = useState<ReactNode>(null)

  const setPageTitle = useCallback((title: string | null) => {
    setPageTitleState(title)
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

  const value: AppShellContextValue = {
    insideAppShell: true,
    pageTitle,
    setPageTitle,
    leftActions,
    setLeftActions,
    sidebarBlocks,
    setSidebarBlocks,
    discoverOpen,
    setDiscoverOpen,
    rightActions,
    setRightActions,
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
