import { Monitor, Moon, Sun, Lock } from '@phosphor-icons/react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { useThemeStore } from '@/stores/themeStore'
import { useSubscription } from '@/hooks/useSubscription'
import { useCommunityBasePath } from '@/hooks/useRealm'
import type { ThemeMode } from '@/types/theme'

const THEME_CYCLE: ThemeMode[] = ['light', 'dark', 'system']

export function ThemeToggle() {
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const { isVoyager } = useSubscription()
  const { theme, setTheme } = useThemeStore((state) => ({
    theme: state.theme,
    setTheme: state.setTheme,
  }))

  const currentIndex = THEME_CYCLE.indexOf(theme)
  const nextTheme = THEME_CYCLE[(currentIndex + 1) % THEME_CYCLE.length]

  const handleToggle = () => {
    if (!isVoyager) {
      navigate(`${communityBase}/pricing`)
      return
    }
    setTheme(nextTheme)
  }

  const nextLabel =
    nextTheme === 'light'
      ? 'Switch to light mode'
      : nextTheme === 'dark'
        ? 'Switch to dark mode'
        : 'Use system theme'

  const lockedLabel = 'Unlock theme with Voyager'

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleToggle}
      className="h-8 w-8 sm:h-9 sm:w-9"
      aria-label={isVoyager ? nextLabel : lockedLabel}
      title={isVoyager ? nextLabel : lockedLabel}
    >
      {!isVoyager ? (
        <Lock size={16} />
      ) : theme === 'light' ? (
        <Sun size={16} />
      ) : theme === 'dark' ? (
        <Moon size={16} />
      ) : (
        <Monitor size={16} />
      )}
    </Button>
  )
}

