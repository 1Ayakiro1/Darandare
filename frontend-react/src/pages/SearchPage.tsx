import { useEffect } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { getSectionFromPath } from '@/components/app-shell/constants'
import { useAppShell } from '@/components/app-shell'
import { SearchSurface } from '@/components/SearchCommandPalette'
import { useLocation } from 'react-router'

export default function SearchPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const { setPageTitle } = useAppShell()

  // Синхронизируем заголовок верхней панели AppShell c текущим разделом поиска.
  useEffect(() => {
    const section = getSectionFromPath(location.pathname)
    const baseTitle = t('home.search.placeholderPalette') || 'Поиск'
    const sectionLabel =
      section === 'posts'
        ? t('home.sections.posts')
        : section === 'discussions'
          ? t('home.sections.discussions')
          : t('home.sections.articles')

    setPageTitle(`${baseTitle} · ${sectionLabel}`)
    return () => setPageTitle(null)
  }, [location.pathname, setPageTitle, t])

  return (
    <main id="main" className="flex-1 flex flex-col min-h-0 w-full bg-background lg:bg-popover lg:text-popover-foreground">
      <div className="flex flex-1 flex-col min-h-0 overflow-hidden pb-[env(safe-area-inset-bottom)] bg-popover text-popover-foreground rounded-none border-0">
        <SearchSurface open={true} autoFocus />
      </div>
    </main>
  )
}
