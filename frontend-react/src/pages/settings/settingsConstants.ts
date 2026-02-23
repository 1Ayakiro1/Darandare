import { Sun, Moon, Monitor } from 'lucide-react'
import type { ThemeMode } from '@/stores/themeStore'

/** Re-export from app-shell: single source of truth for settings nav (id, path, labelKey, icon, inDevelopment). */
export { SETTINGS_NAV_ITEMS as settingsNavItems } from '@/components/app-shell/constants'

export const themeModeOptions: Array<{
  value: ThemeMode
  label: string
  description: string
  icon: typeof Sun
}> = [
  {
    value: 'light',
    label: 'Light',
    description: 'Bright surfaces with crisp contrast.',
    icon: Sun,
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Low-light friendly palette.',
    icon: Moon,
  },
  {
    value: 'system',
    label: 'System',
    description: 'Follow your device preference automatically.',
    icon: Monitor,
  },
]
