/**
 * Compact realm switcher (IT | Science | Life) for app shell.
 * Renders in second panel; current realm highlighted; click navigates to /:slug/community.
 */
import { useNavigate, useParams } from 'react-router'
import { useTranslation } from '@/hooks/useTranslation'
import { REALMS, setLastRealmSlug, isValidRealmSlug, type RealmSlug } from '@/lib/realms'
import { cn } from '@/lib/utils'

export function RealmSwitcher() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { realm } = useParams<{ realm: string }>()
  const currentSlug: RealmSlug | null =
    realm && isValidRealmSlug(realm) ? realm : null

  const handleSelect = (slug: RealmSlug) => {
    if (slug === currentSlug) return
    setLastRealmSlug(slug)
    navigate(`/${slug}/community`)
  }

  return (
    <div
      className="flex items-center gap-0.5 p-1.5 rounded-[var(--radius-md)] bg-muted/40"
      role="tablist"
      aria-label={t('realmPicker.title')}
    >
      {REALMS.map((r) => {
        const isActive = r.slug === currentSlug
        return (
          <button
            key={r.slug}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => handleSelect(r.slug)}
            className={cn(
              'flex-1 min-w-0 py-1.5 px-2 rounded-[var(--radius-sm)] text-xs font-medium transition-colors',
              'hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              isActive
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {t(`realms.${r.slug}`)}
          </button>
        )
      })}
    </div>
  )
}
