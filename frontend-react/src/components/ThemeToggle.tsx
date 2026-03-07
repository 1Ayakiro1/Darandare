import { Monitor, Moon, Sun } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useThemeStore } from '@/stores/themeStore'
import type { ThemeMode } from '@/types/theme'

const THEME_CYCLE: ThemeMode[] = ['light', 'dark', 'system']

export function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useThemeStore((state) => ({
    theme: state.theme,
    resolvedTheme: state.resolvedTheme,
    setTheme: state.setTheme,
  }))

  const currentIndex = THEME_CYCLE.indexOf(theme)
  const nextTheme = THEME_CYCLE[(currentIndex + 1) % THEME_CYCLE.length]

  const handleToggle = () => {
    setTheme(nextTheme)
  }

  const nextLabel =
    nextTheme === 'light'
      ? 'Switch to light mode'
      : nextTheme === 'dark'
        ? 'Switch to dark mode'
        : 'Use system theme'

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleToggle}
      className="h-8 w-8 sm:h-9 sm:w-9"
      aria-label={nextLabel}
      title={nextLabel}
    >
      {theme === 'light' ? (
        <Sun size={16} />
      ) : theme === 'dark' ? (
        <Moon size={16} />
      ) : (
        <Monitor size={16} />
      )}
    </Button>
  )
}

