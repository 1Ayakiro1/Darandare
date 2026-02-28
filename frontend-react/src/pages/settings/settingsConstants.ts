import {
  User,
  Palette,
  Languages,
  Keyboard,
  Sliders,
  Bell,
  Monitor,
  CreditCard,
  Sun,
  Moon,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ThemeMode } from '@/stores/themeStore'

export const settingsNavItems: Array<{
  id: string
  icon: LucideIcon
  inDevelopment?: boolean
}> = [
  { id: 'profile', icon: User },
  { id: 'appearance', icon: Palette },
  { id: 'language', icon: Languages },
  { id: 'hotkeys', icon: Keyboard },
  { id: 'editor', icon: Sliders },
  { id: 'notifications', icon: Bell },
  { id: 'sessions', icon: Monitor },
  { id: 'billing', icon: CreditCard },
]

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
