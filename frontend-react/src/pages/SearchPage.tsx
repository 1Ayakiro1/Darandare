import { useEffect } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { useAppShell } from '@/components/app-shell'
import { SearchSurface } from '@/components/SearchCommandPalette'
import { useLocation } from 'react-router'

export default function SearchPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const { setPageTitle } = useAppShell()

  // Синхронизируем заголовок верхней панели AppShell c экраном поиска.
  useEffect(() => {
    const baseTitle =
      t('bottomBar.explore') // "Поиск" в ru.json
      || t('home.search.placeholderPalette')?.replace(/\.\.\.$/, '')
      || 'Поиск'

    setPageTitle(baseTitle)
    return () => setPageTitle(null)
  }, [location.pathname, setPageTitle, t])

  return (
    <main id="main" className="flex-1 flex flex-col min-h-0 w-full bg-background">
      <div className="flex flex-1 flex-col min-h-0 overflow-hidden pb-[env(safe-area-inset-bottom)]">
        <SearchSurface open={true} autoFocus variant="page" />
      </div>
    </main>
  )
}
