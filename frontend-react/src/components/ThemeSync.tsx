/**
 * Ensures theme (--primary, --background, etc.) is applied to document whenever
 * theme or resolvedTheme changes. Subscribes to store and re-applies on change.
 * Safety net for cases where setTheme/applyTheme might not run (e.g. HMR, race).
 */
import { useEffect } from 'react'
import { useThemeStore } from '@/stores/themeStore'
import { applyThemePreferences } from '@/theme/themeStoreUtils'

export function ThemeSync() {
  const theme = useThemeStore((s) => s.theme)
  const resolvedTheme = useThemeStore((s) => s.resolvedTheme)

  useEffect(() => {
    const state = useThemeStore.getState()
    applyThemePreferences(state)
  }, [theme, resolvedTheme])

  return null
}
