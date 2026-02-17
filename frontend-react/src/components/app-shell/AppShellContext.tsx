/**
 * Context for pages rendered inside AppShell (Community section).
 * - insideAppShell: pages render only content (no SiteHeader / CommunityLayout).
 * - pageTitle / setPageTitle: optional title for TopBar (overrides path-based title).
 * - sidebarBlocks / setSidebarBlocks: content for DiscoverSheet (e.g. trending, tags).
 */
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

export interface AppShellContextValue {
  insideAppShell: boolean
  pageTitle: string | null
  setPageTitle: (title: string | null) => void
  sidebarBlocks: ReactNode
  setSidebarBlocks: (blocks: ReactNode) => void
  discoverOpen: boolean
  setDiscoverOpen: (open: boolean) => void
}

const defaultValue: AppShellContextValue = {
  insideAppShell: false,
  pageTitle: null,
  setPageTitle: () => {},
  sidebarBlocks: null,
  setSidebarBlocks: () => {},
  discoverOpen: false,
  setDiscoverOpen: () => {},
}

const AppShellContext = createContext<AppShellContextValue>(defaultValue)

export function AppShellProvider({ children }: { children: ReactNode }) {
  const [pageTitle, setPageTitleState] = useState<string | null>(null)
  const [sidebarBlocks, setSidebarBlocksState] = useState<ReactNode>(null)
  const [discoverOpen, setDiscoverOpen] = useState(false)

  const setPageTitle = useCallback((title: string | null) => {
    setPageTitleState(title)
  }, [])

  const setSidebarBlocks = useCallback((blocks: ReactNode) => {
    setSidebarBlocksState(blocks)
  }, [])

  const value: AppShellContextValue = {
    insideAppShell: true,
    pageTitle,
    setPageTitle,
    sidebarBlocks,
    setSidebarBlocks,
    discoverOpen,
    setDiscoverOpen,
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
