/**
 * Hook for components that render theme-aware color swatches (e.g. accent picker in Theme Builder).
 * Uses useSyncExternalStore to subscribe to both the theme store and the document's classList,
 * ensuring swatches always reflect the theme actually applied on the page.
 *
 * Best practice: DOM is source of truth for what the user sees; store triggers re-renders.
 */
import { useSyncExternalStore } from 'react'
import { useThemeStore, getResolvedThemeFromDOM } from '@/stores/themeStore'
import type { ResolvedTheme } from '@/types/theme'

function getSnapshot(): ResolvedTheme {
  return getResolvedThemeFromDOM()
}

function getServerSnapshot(): ResolvedTheme {
  return 'light'
}

function subscribe(callback: () => void): () => void {
  const unsubStore = useThemeStore.subscribe(callback)
  if (typeof document === 'undefined') return unsubStore

  const observer = new MutationObserver(callback)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  })

  return () => {
    unsubStore()
    observer.disconnect()
  }
}

export function useResolvedThemeForSwatches(): ResolvedTheme {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
